export type IceServer = {
  urls: string;
  username?: string;
  credential?: string;
};

export type TripCallSignal = {
  _id: string;
  fromUserId: string;
  kind: "offer" | "answer" | "ice";
  payload: string;
};

type TripCallRtcSession = {
  close: () => void;
  handleSignals: (signals: TripCallSignal[], myUserId: string) => Promise<void>;
};

type WebRtcModule = typeof import("react-native-webrtc");

let globalsReady = false;
let webRtcModule: WebRtcModule | null | undefined;

function loadWebRtc(): WebRtcModule | null {
  if (webRtcModule !== undefined) {
    return webRtcModule;
  }
  try {
    webRtcModule = require("react-native-webrtc") as WebRtcModule;
    return webRtcModule;
  } catch {
    webRtcModule = null;
    return null;
  }
}

export function ensureWebRtcGlobals(): boolean {
  if (globalsReady) {
    return true;
  }
  const webrtc = loadWebRtc();
  if (webrtc === null) {
    return false;
  }
  try {
    webrtc.registerGlobals();
    globalsReady = true;
    return true;
  } catch {
    return false;
  }
}

export async function startTripCallRtc(args: {
  isCaller: boolean;
  iceServers: IceServer[];
  sendSignal: (kind: "offer" | "answer" | "ice", payload: string) => Promise<void>;
}): Promise<TripCallRtcSession> {
  const webrtc = loadWebRtc();
  if (webrtc === null || !ensureWebRtcGlobals()) {
    throw new Error("La llamada necesita la app instalada.");
  }

  const localStream = (await webrtc.mediaDevices.getUserMedia({
    audio: true,
    video: false,
  })) as InstanceType<WebRtcModule["MediaStream"]>;

  const pc = new webrtc.RTCPeerConnection({ iceServers: args.iceServers });
  for (const track of localStream.getTracks()) {
    pc.addTrack(track, localStream);
  }

  pc.addEventListener("track", (event) => {
    const remoteTrack = event.track;
    if (remoteTrack !== null) {
      remoteTrack.enabled = true;
    }
  });

  let remoteReady = false;
  const pendingIce: InstanceType<WebRtcModule["RTCIceCandidate"]>[] = [];
  const seen = new Set<string>();

  pc.addEventListener("icecandidate", (event) => {
    const candidate = event.candidate;
    if (candidate === null) {
      return;
    }
    void args.sendSignal("ice", JSON.stringify(candidate.toJSON()));
  });

  async function applyRemoteIce(
    candidate: InstanceType<WebRtcModule["RTCIceCandidate"]>,
  ) {
    if (!remoteReady) {
      pendingIce.push(candidate);
      return;
    }
    await pc.addIceCandidate(candidate);
  }

  async function flushIce() {
    remoteReady = true;
    while (pendingIce.length > 0) {
      const next = pendingIce.shift();
      if (next !== undefined) {
        await pc.addIceCandidate(next);
      }
    }
  }

  if (args.isCaller) {
    const offer = await pc.createOffer({ offerToReceiveAudio: true });
    await pc.setLocalDescription(offer);
    await args.sendSignal(
      "offer",
      JSON.stringify({ type: offer.type, sdp: offer.sdp }),
    );
  }

  return {
    close: () => {
      for (const track of localStream.getTracks()) {
        track.stop();
      }
      pc.close();
    },
    handleSignals: async (signals, myUserId) => {
      for (const signal of signals) {
        if (seen.has(signal._id) || signal.fromUserId === myUserId) {
          continue;
        }
        seen.add(signal._id);
        try {
          const payload = JSON.parse(signal.payload) as {
            type?: string;
            sdp?: string;
            candidate?: string;
            sdpMid?: string | null;
            sdpMLineIndex?: number | null;
          };
          if (
            signal.kind === "offer" &&
            !args.isCaller &&
            payload.sdp !== undefined
          ) {
            await pc.setRemoteDescription(
              new webrtc.RTCSessionDescription({
                type: "offer",
                sdp: payload.sdp,
              }),
            );
            await flushIce();
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            await args.sendSignal(
              "answer",
              JSON.stringify({ type: answer.type, sdp: answer.sdp }),
            );
          } else if (
            signal.kind === "answer" &&
            args.isCaller &&
            payload.sdp !== undefined
          ) {
            await pc.setRemoteDescription(
              new webrtc.RTCSessionDescription({
                type: "answer",
                sdp: payload.sdp,
              }),
            );
            await flushIce();
          } else if (signal.kind === "ice" && payload.candidate !== undefined) {
            await applyRemoteIce(
              new webrtc.RTCIceCandidate({
                candidate: payload.candidate,
                sdpMid: payload.sdpMid,
                sdpMLineIndex: payload.sdpMLineIndex,
              }),
            );
          }
        } catch {
          seen.delete(signal._id);
        }
      }
    },
  };
}
