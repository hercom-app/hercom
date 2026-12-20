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
import { Alert, Modal, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useMutation, useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import type { Id } from "@proyecto/backend/dataModel";
import { convexErrorMessage } from "../lib/convexErrorMessage";
import { ensureMicrophonePermission } from "../lib/microphonePermission";
import {
  startTripCallRtc,
  type TripCallSignal,
} from "../lib/tripCallRtc";
import { HERCOM_COLORS, MOBILITY, POPPINS } from "../constants/theme";
import { MicrophoneDisclosure } from "./MicrophoneDisclosure";
import { DrawerIcon } from "./DrawerIcons";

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
  const insets = useSafeAreaInsets();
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
  const pendingAction = useRef<(() => Promise<void>) | null>(null);
  const sessionRef = useRef<Awaited<ReturnType<typeof startTripCallRtc>> | null>(
    null,
  );
  const startingRtc = useRef(false);

  const closeRtc = useCallback(() => {
    sessionRef.current?.close();
    sessionRef.current = null;
    startingRtc.current = false;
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
      <Modal visible={visible} animationType="slide" onRequestClose={() => {
        if (active === null || active === undefined) {
          return;
        }
        if (active.status === "ringing" && active.role === "callee") {
          void reject({ callId: active.callId });
          return;
        }
        void hangup({ callId: active.callId });
      }}>
        <View
          style={{
            flex: 1,
            backgroundColor: HERCOM_COLORS.canvas,
            paddingTop: Math.max(insets.top, 24),
            paddingBottom: Math.max(insets.bottom, 24),
            paddingHorizontal: 24,
            justifyContent: "space-between",
          }}
        >
          <View style={{ alignItems: "center", marginTop: 48 }}>
            <View
              style={{
                width: 88,
                height: 88,
                borderRadius: 44,
                backgroundColor: HERCOM_COLORS.primarySoft,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <DrawerIcon name="phone" color={HERCOM_COLORS.primary} size={36} />
            </View>
            <Text
              style={{
                marginTop: 20,
                fontFamily: POPPINS.bold,
                fontSize: 26,
                color: HERCOM_COLORS.text,
                textAlign: "center",
              }}
            >
              {active?.peerName ?? "Hercom"}
            </Text>
            <Text
              style={{
                marginTop: 8,
                fontFamily: POPPINS.regular,
                fontSize: 16,
                color: HERCOM_COLORS.textMuted,
                textAlign: "center",
              }}
            >
              {ringingIn
                ? "Llamada por internet"
                : ringingOut
                  ? "Llamando…"
                  : inCall
                    ? "Llamada en curso"
                    : ""}
            </Text>
          </View>
          <View style={{ gap: 12 }}>
            {ringingIn ? (
              <Pressable
                onPress={() => void answerCall()}
                accessibilityRole="button"
                accessibilityLabel="Contestar"
                style={{
                  height: 52,
                  borderRadius: MOBILITY.radius.control,
                  backgroundColor: HERCOM_COLORS.primary,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text
                  style={{
                    fontFamily: POPPINS.bold,
                    fontSize: 17,
                    color: HERCOM_COLORS.white,
                  }}
                >
                  Contestar
                </Text>
              </Pressable>
            ) : null}
            <Pressable
              onPress={() => {
                if (active === null || active === undefined) {
                  return;
                }
                if (ringingIn) {
                  void reject({ callId: active.callId });
                  return;
                }
                void hangup({ callId: active.callId });
              }}
              accessibilityRole="button"
              accessibilityLabel={ringingIn ? "Rechazar" : "Colgar"}
              style={{
                height: 52,
                borderRadius: MOBILITY.radius.control,
                backgroundColor: HERCOM_COLORS.danger,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text
                style={{
                  fontFamily: POPPINS.bold,
                  fontSize: 17,
                  color: HERCOM_COLORS.white,
                }}
              >
                {ringingIn ? "Rechazar" : "Colgar"}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </TripCallContext.Provider>
  );
}
