import type { ReactNode } from "react";
import { Text, View } from "react-native";
import { HERCOM_COLORS, MOBILITY, POPPINS } from "../constants/theme";
import { PlinMark, TransferenciaMark, YapeMark } from "./AdvanceMethodMark";

export type DriverPayoutFields = {
  yape?: string;
  plin?: string;
  bankAccount1?: string;
  bankAccount2?: string;
  bankAccount3?: string;
  dni?: string;
};

function PayoutLine({ label, value }: { label: ReactNode; value: string }) {
  const shown = value.trim() === "" ? "Sin registrar" : value.trim();
  return (
    <View
      style={{
        marginTop: 12,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: HERCOM_COLORS.border,
      }}
    >
      <View style={{ minHeight: 20, justifyContent: "center" }}>{label}</View>
      <Text
        selectable
        style={{
          marginTop: 4,
          fontFamily: POPPINS.semibold,
          fontSize: 16,
          lineHeight: 22,
          color: shown === "Sin registrar" ? HERCOM_COLORS.textMuted : HERCOM_COLORS.text,
        }}
      >
        {shown}
      </Text>
    </View>
  );
}

/** Yape, Plin, cuenta y DNI en una sola tarjeta Mobility. */
export function DriverPayoutCard({
  fields,
  title = "Datos de cobro",
}: {
  fields: DriverPayoutFields;
  title?: string;
}) {
  return (
    <View
      style={{
        backgroundColor: HERCOM_COLORS.surface,
        borderRadius: MOBILITY.radius.card,
        borderWidth: 1,
        borderColor: HERCOM_COLORS.border,
        padding: 16,
      }}
    >
      <Text style={{ fontFamily: POPPINS.semibold, fontSize: 16, color: HERCOM_COLORS.text }}>
        {title}
      </Text>
      <Text
        style={{
          marginTop: 4,
          fontFamily: POPPINS.regular,
          fontSize: 14,
          lineHeight: 20,
          color: HERCOM_COLORS.textMuted,
        }}
      >
        Para el anticipo, transfiere a estos medios.
      </Text>
      <PayoutLine label={<YapeMark height={32} />} value={fields.yape ?? ""} />
      <PayoutLine label={<PlinMark height={32} />} value={fields.plin ?? ""} />
      <PayoutLine label={<TransferenciaMark />} value={fields.bankAccount1 ?? ""} />
      {(fields.bankAccount2?.trim() ?? "") !== "" ? (
        <PayoutLine label={<TransferenciaMark />} value={fields.bankAccount2 ?? ""} />
      ) : null}
      {(fields.bankAccount3?.trim() ?? "") !== "" ? (
        <PayoutLine label={<TransferenciaMark />} value={fields.bankAccount3 ?? ""} />
      ) : null}
      <PayoutLine
        label={
          <Text style={{ fontFamily: POPPINS.medium, fontSize: 13, color: HERCOM_COLORS.textMuted }}>
            DNI
          </Text>
        }
        value={fields.dni ?? ""}
      />
    </View>
  );
}