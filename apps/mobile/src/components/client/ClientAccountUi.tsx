import type { ReactNode } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { ELEVATION, HERCOM_COLORS, POPPINS, RADIUS } from "../../constants/theme";

export const CLIENT_ACCOUNT_CANVAS = "#F5F5F7";

function GlassCardBackground() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="accountGlassBg" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#FFFFFF" />
            <Stop offset="100%" stopColor="#F8F8FC" />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#accountGlassBg)" />
      </Svg>
    </View>
  );
}

export function AccountScrollBody({
  children,
  bottomInset,
}: {
  children: ReactNode;
  bottomInset?: number;
}) {
  return (
    <View
      style={{
        paddingHorizontal: 16,
        paddingTop: 8,
        paddingBottom: (bottomInset ?? 0) + 28,
        gap: 14,
      }}
    >
      {children}
    </View>
  );
}

export function AccountHeroCard({
  displayName,
  email,
  selfieUri,
  verified,
}: {
  displayName: string;
  email?: string;
  selfieUri?: string | null;
  verified?: boolean;
}) {
  const initial = (displayName.trim()[0] ?? "H").toUpperCase();
  return (
    <View style={[styles.card, styles.heroCard]}>
      <View style={styles.heroRow}>
        {selfieUri !== undefined && selfieUri !== null && selfieUri !== "" ? (
          <Image source={{ uri: selfieUri }} style={styles.heroAvatar} />
        ) : (
          <View style={[styles.heroAvatar, styles.heroAvatarPlaceholder]}>
            <Text style={styles.heroInitial}>{initial}</Text>
          </View>
        )}
        <View style={styles.heroTextCol}>
          <Text style={styles.heroName} numberOfLines={2}>
            {displayName.trim() !== "" ? displayName : "Tu perfil Hercom"}
          </Text>
          {email !== undefined && email.trim() !== "" ? (
            <Text style={styles.heroEmail} numberOfLines={1}>
              {email}
            </Text>
          ) : null}
          {verified === true ? (
            <View style={styles.verifiedChip}>
              <Ionicons name="checkmark-circle" size={14} color={HERCOM_COLORS.success} />
              <Text style={styles.verifiedChipText}>Identidad verificada</Text>
            </View>
          ) : (
            <View style={styles.pendingChip}>
              <Text style={styles.pendingChipText}>Completa tu identidad</Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

export function AccountSectionCard({ children }: { children: ReactNode }) {
  return <View style={[styles.card, styles.sectionCard]}>{children}</View>;
}

export function AccountRow({
  label,
  value,
  last = false,
}: {
  label: string;
  value: string;
  last?: boolean;
}) {
  return (
    <View style={[styles.row, last ? null : styles.rowDivider]}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue} numberOfLines={2}>
        {value.trim() !== "" ? value : "—"}
      </Text>
    </View>
  );
}

export function AccountLegalCard({
  items,
  onPressItem,
}: {
  items: { key: string; label: string }[];
  onPressItem: (key: string) => void;
}) {
  return (
    <View style={[styles.card, styles.legalCard, { overflow: "hidden" }]}>
      <GlassCardBackground />
      <View style={styles.legalInner}>
        {items.map((item, index) => (
          <Pressable
            key={item.key}
            onPress={() => onPressItem(item.key)}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.legalRow,
              index < items.length - 1 ? styles.rowDivider : null,
              pressed ? styles.legalRowPressed : null,
            ]}
          >
            <Text style={styles.legalLabel}>{item.label}</Text>
            <Ionicons name="chevron-forward" size={18} color={HERCOM_COLORS.iconMuted} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export function AccountField({
  label,
  error,
  children,
}: {
  label: string;
  error?: string | null;
  children: ReactNode;
}) {
  return (
    <View style={styles.fieldBlock}>
      <Text style={styles.fieldLabel}>{label}</Text>
      {children}
      {error !== undefined && error !== null && error !== "" ? (
        <Text style={styles.fieldError}>{error}</Text>
      ) : null}
    </View>
  );
}

export function AccountTextInput(props: TextInputProps) {
  return (
    <TextInput
      placeholderTextColor={HERCOM_COLORS.iconMuted}
      {...props}
      style={[styles.textInput, props.style]}
    />
  );
}

export function AccountSelfieCapture({
  imageUri,
  onPress,
}: {
  imageUri: string | null;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={imageUri !== null ? "Volver a tomar selfie" : "Tomar selfie"}
      style={styles.selfiePressable}
    >
      {imageUri !== null ? (
        <View style={styles.selfieFrame}>
          <Image source={{ uri: imageUri }} style={styles.selfieImage} />
          <View style={styles.selfieOverlay}>
            <Text style={styles.selfieOverlayText}>Tocar para recapturar</Text>
          </View>
        </View>
      ) : (
        <View style={[styles.selfieFrame, styles.selfieEmpty]}>
          <Ionicons name="camera-outline" size={28} color={HERCOM_COLORS.textMuted} />
          <Text style={styles.selfieEmptyText}>Tomar selfie</Text>
        </View>
      )}
    </Pressable>
  );
}

export function AccountPrimaryButton({
  label,
  onPress,
  loading = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
}) {
  const inactive = loading || disabled;
  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      {({ pressed }) => (
        <View
          style={[
            styles.primaryButton,
            inactive ? styles.primaryButtonDisabled : null,
            pressed && !inactive ? styles.primaryButtonPressed : null,
          ]}
        >
          {loading ? (
            <ActivityIndicator color={HERCOM_COLORS.white} />
          ) : (
            <Text style={styles.primaryButtonText}>{label}</Text>
          )}
        </View>
      )}
    </Pressable>
  );
}

export function AccountSecondaryButton({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
      {({ pressed }) => (
        <View style={[styles.secondaryButton, pressed ? styles.secondaryButtonPressed : null]}>
          <Text style={styles.secondaryButtonText}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function formatClientDisplayName(parts: {
  firstName?: string | null;
  firstLastName?: string | null;
  secondLastName?: string | null;
  fallback?: string;
}): string {
  const name = [parts.firstName, parts.firstLastName, parts.secondLastName]
    .map((part) => part?.trim() ?? "")
    .filter((part) => part !== "")
    .join(" ");
  if (name !== "") {
    return name;
  }
  const fb = parts.fallback?.trim() ?? "";
  return fb !== "" ? fb : "Usuario Hercom";
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.card,
    backgroundColor: HERCOM_COLORS.white,
    borderWidth: 1,
    borderColor: HERCOM_COLORS.border,
    ...ELEVATION.card,
  },
  heroCard: {
    padding: 18,
  },
  heroRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  heroAvatar: {
    width: 88,
    height: 110,
    borderRadius: RADIUS.control,
    backgroundColor: HERCOM_COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: HERCOM_COLORS.borderStrong,
  },
  heroAvatarPlaceholder: {
    alignItems: "center",
    justifyContent: "center",
  },
  heroInitial: {
    fontFamily: POPPINS.bold,
    fontSize: 28,
    color: HERCOM_COLORS.textMuted,
  },
  heroTextCol: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },
  heroName: {
    fontFamily: POPPINS.bold,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.4,
    color: HERCOM_COLORS.text,
  },
  heroEmail: {
    fontFamily: POPPINS.regular,
    fontSize: 14,
    lineHeight: 19,
    color: HERCOM_COLORS.textMuted,
  },
  verifiedChip: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: HERCOM_COLORS.successSoft,
  },
  verifiedChipText: {
    fontFamily: POPPINS.semibold,
    fontSize: 12,
    lineHeight: 16,
    color: HERCOM_COLORS.success,
  },
  pendingChip: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: HERCOM_COLORS.surfaceMuted,
  },
  pendingChipText: {
    fontFamily: POPPINS.medium,
    fontSize: 12,
    lineHeight: 16,
    color: HERCOM_COLORS.textMuted,
  },
  sectionCard: {
    paddingHorizontal: 16,
    paddingVertical: 4,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 14,
  },
  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: HERCOM_COLORS.border,
  },
  rowLabel: {
    fontFamily: POPPINS.medium,
    fontSize: 14,
    lineHeight: 19,
    color: HERCOM_COLORS.textMuted,
    flexShrink: 0,
  },
  rowValue: {
    flex: 1,
    textAlign: "right",
    fontFamily: POPPINS.semibold,
    fontSize: 15,
    lineHeight: 20,
    color: HERCOM_COLORS.text,
  },
  legalCard: {
    borderColor: "rgba(209, 213, 219, 0.9)",
  },
  legalInner: {
    paddingHorizontal: 4,
  },
  legalRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 14,
  },
  legalRowPressed: {
    backgroundColor: "rgba(17, 24, 39, 0.04)",
  },
  legalLabel: {
    fontFamily: POPPINS.medium,
    fontSize: 15,
    lineHeight: 20,
    color: HERCOM_COLORS.text,
  },
  fieldBlock: {
    marginBottom: 14,
  },
  fieldLabel: {
    fontFamily: POPPINS.semibold,
    fontSize: 13,
    lineHeight: 18,
    color: HERCOM_COLORS.textSecondary,
    marginBottom: 8,
  },
  fieldError: {
    marginTop: 6,
    fontFamily: POPPINS.medium,
    fontSize: 12,
    lineHeight: 16,
    color: HERCOM_COLORS.danger,
  },
  textInput: {
    backgroundColor: HERCOM_COLORS.surfaceMuted,
    borderRadius: RADIUS.control,
    borderWidth: 1,
    borderColor: HERCOM_COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: POPPINS.medium,
    fontSize: 16,
    color: HERCOM_COLORS.text,
  },
  selfiePressable: {
    alignSelf: "center",
    marginBottom: 8,
  },
  selfieFrame: {
    width: 168,
    height: 224,
    borderRadius: RADIUS.control,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: HERCOM_COLORS.borderStrong,
    backgroundColor: HERCOM_COLORS.surfaceMuted,
  },
  selfieImage: {
    width: "100%",
    height: "100%",
  },
  selfieOverlay: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: "rgba(17, 24, 39, 0.78)",
  },
  selfieOverlayText: {
    fontFamily: POPPINS.medium,
    fontSize: 12,
    lineHeight: 16,
    color: HERCOM_COLORS.white,
    textAlign: "center",
  },
  selfieEmpty: {
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  selfieEmptyText: {
    fontFamily: POPPINS.medium,
    fontSize: 14,
    color: HERCOM_COLORS.textMuted,
  },
  primaryButton: {
    minHeight: 52,
    borderRadius: RADIUS.control,
    backgroundColor: "#111827",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
  },
  primaryButtonPressed: {
    backgroundColor: "#0B1220",
  },
  primaryButtonDisabled: {
    opacity: 0.5,
  },
  primaryButtonText: {
    fontFamily: POPPINS.semibold,
    fontSize: 15,
    lineHeight: 20,
    color: HERCOM_COLORS.white,
  },
  secondaryButton: {
    minHeight: 52,
    borderRadius: RADIUS.control,
    backgroundColor: HERCOM_COLORS.white,
    borderWidth: 1,
    borderColor: HERCOM_COLORS.borderStrong,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
    ...ELEVATION.card,
  },
  secondaryButtonPressed: {
    backgroundColor: HERCOM_COLORS.surfaceMuted,
  },
  secondaryButtonText: {
    fontFamily: POPPINS.semibold,
    fontSize: 15,
    lineHeight: 20,
    color: HERCOM_COLORS.text,
  },
});