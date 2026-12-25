import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Alert, Modal } from "react-native";
import { useMutation, useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import type { Id } from "@proyecto/backend/dataModel";
import { convexErrorMessage } from "../lib/convexErrorMessage";
import { ensureMicrophonePermission } from "../lib/microphonePermission";
import {
  startTripCallRtc,
  type TripCallSignal,
} from "../lib/tripCallRtc";
import {
  prepareTripCallAudio,
  resetTripCallAudio,
  setTripCallSpeaker,
} from "../lib/tripCallSpeaker";
import { MicrophoneDisclosure } from "./MicrophoneDisclosure";
import { TripCallScreen } from "./TripCallScreen";

type TripCallContextValue = {
  startCall: (serviceId: Id<"services">) => Promise<void>;
};

const TripCallContext = createContext<TripCallContextValue | null>(null);

export function useTripCall(): TripCallContextValue {
  const value = useContext(TripCallContext);
  if (value === null) {
    throw new Error("useTripCall necesita TripCallProvider.");
  }
  return value;
}

export function TripCallProvider({ children }: { children: ReactNode }) {
  const me = useQuery(api.users.getMe);
  const active = useQuery(api.tripCalls.getMineActive);
  const iceServers = useQuery(
    api.tripCalls.getIceServers,
    active?.status === "active" ? {} : "skip",
  );
  const signals = useQuery(
    api.tripCalls.listSignals,
    active?.status === "active" ? { callId: active.callId } : "skip",
  );
  const start = useMutation(api.tripCalls.start);
  const accept = useMutation(api.tripCalls.accept);
  const reject = useMutation(api.tripCalls.reject);
  const hangup = useMutation(api.tripCalls.hangup);
  const sendSignal = useMutation(api.tripCalls.sendSignal);

  const [disclosureOpen, setDisclosureOpen] = useState(false);
  const [speakerOn, setSpeakerOn] = useState(false);
  const pendingAction = useRef<(() => Promise<void>) | null>(null);
  const sessionRef = useRef<Awaited<ReturnType<typeof startTripCallRtc>> | null>(
    null,
  );
  const startingRtc = useRef(false);

  const closeRtc = useCallback(() => {
    sessionRef.current?.close();
    sessionRef.current = null;
    startingRtc.current = false;
    setSpeakerOn(false);
    void resetTripCallAudio();
  }, []);

  const callId = active?.callId;
  const callStatus = active?.status;
  const callRole = active?.role;

  const withMicrophone = useCallback(async (action: () => Promise<void>) => {
    pendingAction.current = action;
    setDisclosureOpen(true);
  }, []);

  const startCall = useCallback(
    async (serviceId: Id<"services">) => {
      await withMicrophone(async () => {
        try {
          await start({ serviceId });
        } catch (error) {
          Alert.alert(
            "Llamada",
            convexErrorMessage(error, "No se pudo iniciar la llamada."),
          );
        }
      });
    },
    [start, withMicrophone],
  );

  const answerCall = useCallback(async () => {
    if (active === null || active === undefined) {
      return;
    }
    await withMicrophone(async () => {
      try {
        await accept({ callId: active.callId });
      } catch (error) {
        Alert.alert(
          "Llamada",
          convexErrorMessage(error, "No se pudo contestar la llamada."),
        );
      }
    });
  }, [accept, active, withMicrophone]);

  useEffect(() => {
    if (callId === undefined || callStatus !== "active") {
      closeRtc();
      return;
    }
    if (
      iceServers === undefined ||
      me === undefined ||
      me === null ||
      startingRtc.current ||
      sessionRef.current !== null
    ) {
      return;
    }
    startingRtc.current = true;
    let cancelled = false;
    void (async () => {
      try {
        const session = await startTripCallRtc({
          isCaller: callRole === "caller",
          iceServers,
          sendSignal: async (kind, payload) => {
            await sendSignal({ callId, kind, payload });
          },
        });
        if (cancelled) {
          session.close();
          startingRtc.current = false;
          return;
        }
        sessionRef.current = session;
        await prepareTripCallAudio();
      } catch (error) {
        startingRtc.current = false;
        Alert.alert(
          "Llamada",
          convexErrorMessage(
            error,
            "No se pudo conectar el audio. Revisa el micrófono e inténtalo de nuevo.",
          ),
        );
        try {
          await hangup({ callId });
        } catch {
          /* La llamada ya pudo cerrarse. */
        }
      }
    })();
    return () => {
      cancelled = true;
      if (sessionRef.current === null) {
        startingRtc.current = false;
      }
    };
  }, [callId, callRole, callStatus, closeRtc, hangup, iceServers, me, sendSignal]);

  useEffect(() => {
    if (
      sessionRef.current === null ||
      signals === undefined ||
      me === undefined ||
      me === null
    ) {
      return;
    }
    void sessionRef.current
      .handleSignals(signals as TripCallSignal[], me._id)
      .catch(() => {
        /* Un aviso de conexión dañado no debe tumbar la llamada. */
      });
  }, [me, signals]);

  useEffect(() => {
    return () => {
      closeRtc();
    };
  }, [closeRtc]);

  const value = useMemo(() => ({ startCall }), [startCall]);
  const visible = active !== undefined && active !== null && !disclosureOpen;
  const ringingIn = active?.status === "ringing" && active.role === "callee";
  const ringingOut = active?.status === "ringing" && active.role === "caller";
  const inCall = active?.status === "active";

  const dismissCall = useCallback(() => {
    if (active === null || active === undefined) {
      return;
    }
    if (active.status === "ringing" && active.role === "callee") {
      void reject({ callId: active.callId });
      return;
    }
    void hangup({ callId: active.callId });
  }, [active, hangup, reject]);

  const callPhase = ringingIn
    ? ("ringing_in" as const)
    : ringingOut
      ? ("ringing_out" as const)
      : ("active" as const);

  return (
    <TripCallContext.Provider value={value}>
      {children}
      <MicrophoneDisclosure
        visible={disclosureOpen}
        onAccept={() => {
          setDisclosureOpen(false);
          const action = pendingAction.current;
          pendingAction.current = null;
          void (async () => {
            const granted = await ensureMicrophonePermission();
            if (!granted) {
              Alert.alert(
                "Micrófono",
                "Sin el micrófono no se puede hacer la llamada por internet.",
              );
              return;
            }
            if (action !== null) {
              await action();
            }
          })();
        }}
        onDecline={() => {
          setDisclosureOpen(false);
          pendingAction.current = null;
        }}
      />
      <Modal visible={visible} animationType="slide" onRequestClose={dismissCall}>
        <TripCallScreen
          peerName={active?.peerName ?? "Hercom"}
          peerPhotoUrl={active?.peerPhotoUrl ?? null}
          phase={callPhase}
          timerAnchorMs={
            inCall ? (active?.answeredAt ?? active?.createdAt ?? null) : null
          }
          speakerOn={speakerOn}
          onSpeakerToggle={() => {
            const next = !speakerOn;
            setSpeakerOn(next);
            void setTripCallSpeaker(next);
          }}
          onHangUp={dismissCall}
          onAnswer={ringingIn ? () => void answerCall() : undefined}
          onBack={dismissCall}
        />
      </Modal>
    </TripCallContext.Provider>
  );
}
