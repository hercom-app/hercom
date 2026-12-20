import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { HERCOM_COLORS, MOBILITY, POPPINS } from "../constants/theme";

const REMINDER_MS = 5 * 60 * 1000;
const TIMEOUT_MS = 10 * 60 * 1000;

function formatRemaining(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

type AdvanceDeadlineNoticeProps = {
  assignedAt: number | undefined;
};

/** Cuenta regresiva del anticipo: aviso a los 5 min y tope de 10 min. */
export function AdvanceDeadlineNotice({ assignedAt }: AdvanceDeadlineNoticeProps) {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  if (assignedAt === undefined) {
    return null;
  }

  const elapsed = now - assignedAt;
  const remaining = TIMEOUT_MS - elapsed;
  const remind = elapsed >= REMINDER_MS;

  return (
    <View
      style={{
        marginTop: 12,
        backgroundColor: remind ? HERCOM_COLORS.warningSoft : HERCOM_COLORS.primarySoft,
        borderRadius: MOBILITY.radius.well,
        paddingHorizontal: 12,
        paddingVertical: 10,
      }}
    >
      <Text
        style={{
          fontFamily: POPPINS.semibold,
          fontSize: 14,
          lineHeight: 20,
          color: remind ? HERCOM_COLORS.warning : HERCOM_COLORS.primaryDark,
        }}
      >
        {remind
          ? "Te quedan menos de 5 minutos para pagar el anticipo."
          : "Tienes 10 minutos para pagar el anticipo."}
      </Text>
      <Text
        style={{
          marginTop: 2,
          fontFamily: POPPINS.regular,
          fontSize: 13,
          lineHeight: 18,
          color: MOBILITY.muted,
        }}
      >
        {remaining > 0
          ? `Si no se realiza, la reserva se cancela. Quedan ${formatRemaining(remaining)}.`
          : "Si no se realiza, la reserva se cancela."}
      </Text>
    </View>
  );
}
