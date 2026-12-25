import { useEffect, useState, type ReactNode } from "react";
import { Image, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Phone, PhoneOff, Volume2 } from "lucide-react-native";
import { Ionicons } from "@expo/vector-icons";
import { ELEVATION, HERCOM_COLORS, MOBILITY, POPPINS } from "../constants/theme";
import { AppIcon } from "./icons/AppIcon";

const CONTROL = 64;
const CONTROL_RADIUS = 22;
const PHOTO = 280;

function formatCallTimer(startedAt: number, now: number): string {
  const total = Math.max(0, Math.floor((now - startedAt) / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function peerInitial(name: string): string {
  const ch = name.trim().charAt(0);
  return ch !== "" ? ch.toUpperCase() : "H";
}

type TripCallScreenProps = {
  peerName: string;
  peerPhotoUrl: string | null;
  phase: "ringing_in" | "ringing_out" | "active";
  timerAnchorMs: number | null;
  speakerOn: boolean;
  onSpeakerToggle: () => void;
  onHangUp: () => void;
  onAnswer?: () => void;
  onBack: () => void;
};

function SquircleButton({
  onPress,
  label,
  disabled = false,
  tone,
  active = false,
  children,
}: {
  onPress: () => void;
  label: string;
  disabled?: boolean;
  tone: "light" | "danger" | "success";
  active?: boolean;
  children: ReactNode;
}) {
  const bg =
    tone === "danger"
      ? HERCOM_COLORS.danger
      : tone === "success"
        ? HERCOM_COLORS.success
        : active
          ? HERCOM_COLORS.primarySoft
          : HERCOM_COLORS.white;
  const border =
    tone === "light"
      ? active
        ? HERCOM_COLORS.primary
        : HERCOM_COLORS.border
      : "transparent";
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={{
        width: CONTROL,
        height: CONTROL,
        borderRadius: CONTROL_RADIUS,
        backgroundColor: bg,
        borderWidth: tone === "light" ? 1 : 0,
        borderColor: border,
        alignItems: "center",
        justifyContent: "center",
        opacity: disabled ? 0.35 : 1,
        ...ELEVATION.control,
      }}
    >
      {children}
    </Pressable>
  );
}

export function TripCallScreen({
  peerName,
  peerPhotoUrl,
  phase,
  timerAnchorMs,
  speakerOn,
  onSpeakerToggle,
  onHangUp,
  onAnswer,
  onBack,
}: TripCallScreenProps) {
  const insets = useSafeAreaInsets();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (phase !== "active" || timerAnchorMs === null) {
      return;
    }
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [phase, timerAnchorMs]);

  const subtitle =
    phase === "ringing_in"
      ? "Llamada entrante"
      : phase === "ringing_out"
        ? "Llamando…"
        : timerAnchorMs !== null
          ? formatCallTimer(timerAnchorMs, now)
          : "Conectando…";

  const photoUrl = peerPhotoUrl?.trim() ?? "";
  const speakerEnabled = phase === "active";

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: HERCOM_COLORS.canvas,
        paddingTop: Math.max(insets.top, 12),
        paddingBottom: Math.max(insets.bottom, 20),
        paddingHorizontal: 20,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", minHeight: 52 }}>
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel="Volver"
          style={{
            width: 44,
            height: 44,
            borderRadius: 14,
            backgroundColor: HERCOM_COLORS.white,
            borderWidth: 1,
            borderColor: HERCOM_COLORS.border,
            alignItems: "center",
            justifyContent: "center",
            ...ELEVATION.control,
          }}
        >
          <Ionicons name="chevron-back" size={26} color={HERCOM_COLORS.text} />
        </Pressable>
        <View style={{ flex: 1, alignItems: "center", paddingHorizontal: 8 }}>
          <Text
            numberOfLines={1}
            style={{
              fontFamily: POPPINS.bold,
              fontSize: 18,
              lineHeight: 24,
              color: HERCOM_COLORS.text,
            }}
          >
            {peerName}
          </Text>
          <Text
            style={{
              marginTop: 2,
              fontFamily: POPPINS.regular,
              fontSize: 14,
              lineHeight: 18,
              color: HERCOM_COLORS.textMuted,
              fontVariant: ["tabular-nums"],
            }}
          >
            {subtitle}
          </Text>
        </View>
        <View style={{ width: 44 }} />
      </View>

      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <View
          style={{
            width: PHOTO,
            height: PHOTO,
            borderRadius: MOBILITY.radius.card + 12,
            backgroundColor: HERCOM_COLORS.white,
            borderWidth: 1,
            borderColor: HERCOM_COLORS.border,
            overflow: "hidden",
            alignItems: "center",
            justifyContent: "center",
            ...ELEVATION.card,
          }}
        >
          {photoUrl !== "" ? (
            <Image
              source={{ uri: photoUrl }}
              resizeMode="cover"
              style={{ width: PHOTO, height: PHOTO }}
              accessibilityLabel={`Foto de ${peerName}`}
            />
          ) : (
            <Text
              style={{
                fontFamily: POPPINS.bold,
                fontSize: 88,
                color: HERCOM_COLORS.primary,
              }}
            >
              {peerInitial(peerName)}
            </Text>
          )}
        </View>
        {phase !== "active" ? (
          <Text
            style={{
              marginTop: 20,
              fontFamily: POPPINS.medium,
              fontSize: 16,
              color: HERCOM_COLORS.textMuted,
              textAlign: "center",
            }}
          >
            Llamada por internet con Hercom
          </Text>
        ) : null}
      </View>

      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: phase === "ringing_in" ? 28 : 36,
          paddingBottom: 8,
        }}
      >
        {phase === "ringing_in" ? (
          <SquircleButton
            onPress={() => onAnswer?.()}
            label="Contestar"
            tone="success"
          >
            <AppIcon icon={Phone} size={28} color={HERCOM_COLORS.white} />
          </SquircleButton>
        ) : (
          <SquircleButton
            onPress={onSpeakerToggle}
            label={speakerOn ? "Desactivar altavoz" : "Activar altavoz"}
            tone="light"
            active={speakerOn}
            disabled={!speakerEnabled}
          >
            <AppIcon
              icon={Volume2}
              size={28}
              color={speakerOn ? HERCOM_COLORS.primary : HERCOM_COLORS.text}
            />
          </SquircleButton>
        )}
        <SquircleButton onPress={onHangUp} label={phase === "ringing_in" ? "Rechazar" : "Colgar"} tone="danger">
          <AppIcon icon={PhoneOff} size={28} color={HERCOM_COLORS.white} />
        </SquircleButton>
      </View>
    </View>
  );
}