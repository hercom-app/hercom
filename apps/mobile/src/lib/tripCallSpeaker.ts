import { Platform } from "react-native";
import { requireOptionalNativeModule } from "expo-modules-core";

type CallAudioModule = {
  prepareCallAudio?: () => Promise<void>;
  setSpeakerphoneOn?: (enabled: boolean) => Promise<void>;
  resetCallAudio?: () => Promise<void>;
};

const native = requireOptionalNativeModule<CallAudioModule>("HercomSystemChecks");

function iosSpeaker(on: boolean): void {
  if (Platform.OS !== "ios") {
    return;
  }
  try {
    const webrtc = require("react-native-webrtc") as {
      RTCAudioSession?: {
        sharedInstance?: {
          useSpeaker: () => void;
          useEarpiece: () => void;
        };
      };
    };
    const session = webrtc.RTCAudioSession?.sharedInstance;
    if (session === undefined) {
      return;
    }
    if (on) {
      session.useSpeaker();
    } else {
      session.useEarpiece();
    }
  } catch {
    /* Sin módulo nativo de audio en esta build. */
  }
}

export async function prepareTripCallAudio(): Promise<void> {
  if (native?.prepareCallAudio !== undefined) {
    await native.prepareCallAudio();
    return;
  }
  iosSpeaker(false);
}

export async function setTripCallSpeaker(on: boolean): Promise<void> {
  if (native?.setSpeakerphoneOn !== undefined) {
    await native.setSpeakerphoneOn(on);
    return;
  }
  iosSpeaker(on);
}

export async function resetTripCallAudio(): Promise<void> {
  if (native?.resetCallAudio !== undefined) {
    await native.resetCallAudio();
    return;
  }
  iosSpeaker(false);
}