import { Image, Text, TouchableOpacity, View, type StyleProp, type ViewStyle } from "react-native";
import { Info } from "lucide-react-native";
import { HERCOM_COLORS, MOBILITY, POPPINS, TYPE } from "../../constants/theme";
import { AppIcon } from "../icons/AppIcon";

type DriverInfoCardProps = {
  driverName: string;
  tripsCount?: number;
  rating?: number;
  vehicleLabel?: string;
  plate?: string;
  avatarUrl?: string | null;
  phone?: string | null;
  verified?: boolean;
  onPressAvatar?: () => void;
  style?: StyleProp<ViewStyle>;
  /** Menos aire vertical cuando va dentro de la hoja del viaje. */
  compact?: boolean;
};

/** Tarjeta chofer + vehículo — placa grande, badge verificado. */
export function DriverInfoCard({
  driverName,
  tripsCount = 0,
  rating,
  vehicleLabel,
  plate,
  avatarUrl,
  phone,
  verified = true,
  onPressAvatar,
  compact = false,
  style,
}: DriverInfoCardProps) {
  return (
    <View
      className={compact ? "mb-2 px-0 py-2" : "mx-4 mb-3 px-4 py-4"}
      style={[{ borderTopWidth: 1, borderTopColor: HERCOM_COLORS.border }, style]}
    >
      <View className="flex-row items-start justify-between gap-3">
        <View className="min-w-0 flex-1">
          {plate !== undefined && plate !== "" && (
            <Text
              style={{
                fontFamily: POPPINS.bold,
                fontSize: TYPE.headline,
                color: HERCOM_COLORS.text,
                letterSpacing: 1,
              }}
            >
              {plate}
            </Text>
          )}
          {vehicleLabel !== undefined && vehicleLabel !== "" && (
            <Text
              style={{
                fontFamily: POPPINS.regular,
                fontSize: TYPE.body,
                color: HERCOM_COLORS.textMuted,
                marginTop: 4,
              }}
            >
              {vehicleLabel}
            </Text>
          )}
          <View className={`${compact ? "mt-1" : "mt-3"} flex-row flex-wrap items-center gap-2`}>
            <Text
              style={{
                fontFamily: POPPINS.semibold,
                fontSize: TYPE.bodyLg,
                color: HERCOM_COLORS.text,
              }}
            >
              {driverName}
            </Text>
            {phone !== undefined && phone !== null && phone.trim() !== "" ? (
              <Text
                selectable
                style={{
                  fontFamily: POPPINS.semibold,
                  fontSize: TYPE.body,
                  color: HERCOM_COLORS.text,
                }}
              >
                {phone.trim()}
              </Text>
            ) : null}
            {tripsCount > 0 && (
              <Text
                style={{
                  fontFamily: POPPINS.regular,
                  fontSize: TYPE.caption,
                  color: HERCOM_COLORS.textMuted,
                }}
              >
                +{tripsCount} viajes
              </Text>
            )}
            {rating !== undefined && (
              <Text
                style={{
                  fontFamily: POPPINS.medium,
                  fontSize: TYPE.caption,
                  color: HERCOM_COLORS.textMuted,
                }}
              >
                {rating.toFixed(1)} ★
              </Text>
            )}
          </View>
          {verified && (
            <View
              className="mt-2 self-start px-2.5 py-1"
              style={{
                backgroundColor: HERCOM_COLORS.primarySoft,
                borderRadius: MOBILITY.radius.pill,
              }}
            >
              <Text
                style={{
                  fontFamily: POPPINS.semibold,
                  fontSize: TYPE.caption,
                  color: HERCOM_COLORS.primary,
                }}
              >
                ✓ Chofer verificado
              </Text>
            </View>
          )}
        </View>
        <TouchableOpacity
          onPress={onPressAvatar}
          disabled={onPressAvatar === undefined}
          accessibilityRole="button"
          accessibilityLabel={
            onPressAvatar !== undefined
              ? `Ver datos de ${driverName}`
              : `Foto de ${driverName}`
          }
          accessibilityHint={
            onPressAvatar !== undefined ? "Abre el perfil del chofer" : undefined
          }
          activeOpacity={0.85}
          style={{ width: 56, height: 56 }}
        >
          {avatarUrl !== undefined && avatarUrl !== null && avatarUrl !== "" ? (
            <Image
              source={{ uri: avatarUrl }}
              style={{
                width: 56,
                height: 56,
                borderRadius: 28,
                backgroundColor: HERCOM_COLORS.primarySoft,
              }}
            />
          ) : (
            <View
              style={{
                width: 56,
                height: 56,
                borderRadius: 28,
                backgroundColor: HERCOM_COLORS.primarySoft,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={{ fontFamily: POPPINS.bold, fontSize: 20, color: HERCOM_COLORS.primary }}>
                {driverName.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
          {onPressAvatar !== undefined ? (
            <View
              style={{
                position: "absolute",
                right: -2,
                bottom: -2,
                width: 22,
                height: 22,
                borderRadius: 11,
                backgroundColor: HERCOM_COLORS.white,
                borderWidth: 1,
                borderColor: HERCOM_COLORS.border,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <AppIcon icon={Info} size={13} color={HERCOM_COLORS.primary} />
            </View>
          ) : null}
        </TouchableOpacity>
      </View>
    </View>
  );
}
