import { Text, View } from "react-native";
import { HERCOM_COLORS, MOBILITY, POPPINS } from "../constants/theme";

export type DriverPayoutFields = {
  yape?: string;
  plin?: string;
  bankAccount1?: string;
  bankAccount2?: string;
  bankAccount3?: string;
  dni?: string;
};

function PayoutLine({ label, value }: { label: string; value: string }) {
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
      <Text style={{ fontFamily: POPPINS.medium, fontSize: 13, color: HERCOM_COLORS.textMuted }}>
        {label}
      </Text>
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
      <PayoutLine label="Yape" value={fields.yape ?? ""} />
      <PayoutLine label="Plin" value={fields.plin ?? ""} />
      <PayoutLine label="Cuenta" value={fields.bankAccount1 ?? ""} />
      {(fields.bankAccount2?.trim() ?? "") !== "" ? (
        <PayoutLine label="Cuenta 2" value={fields.bankAccount2 ?? ""} />
      ) : null}
      {(fields.bankAccount3?.trim() ?? "") !== "" ? (
        <PayoutLine label="Cuenta 3" value={fields.bankAccount3 ?? ""} />
      ) : null}
      <PayoutLine label="DNI" value={fields.dni ?? ""} />
    </View>
  );
}