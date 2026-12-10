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
import { ELEVATION, HERCOM_COLORS, MOBILITY, POPPINS, RADIUS } from "../../constants/theme";

export const CLIENT_ACCOUNT_CANVAS = MOBILITY.canvas;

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
        paddingHorizontal: 20,
        paddingTop: 4,
        paddingBottom: (bottomInset ?? 0) + 28,
        gap: 8,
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
  const initials = displayName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase();
  return (
    <View style={[styles.card, styles.heroCard]}>
      <View style={styles.heroRow}>
        {selfieUri !== undefined && selfieUri !== null && selfieUri !== "" ? (
          <Image source={{ uri: selfieUri }} style={styles.heroAvatar} />
        ) : (
          <View style={[styles.heroAvatar, styles.heroAvatarPlaceholder]}>
            <Text style={styles.heroInitial}>{initials !== "" ? initials : "H"}</Text>
          </View>
        )}
        <View style={styles.heroTextCol}>
          <Text
            style={styles.heroName}
            numberOfLines={4}
            adjustsFontSizeToFit
            minimumFontScale={0.82}
          >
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
          ) : null}
        </View>
      </View>
    </View>
  );
}

export function AccountSectionLabel({ children }: { children: string }) {
  return <Text style={styles.sectionLabel}>{children}</Text>;
}

export function AccountSectionCard({ children }: { children: ReactNode }) {
  return <View style={[styles.card, styles.sectionCard]}>{children}</View>;
}

export function AccountNavRow({
  icon,
  title,
  subtitle,
  onPress,
  last = false,
  accent = false,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
  onPress?: () => void;
  last?: boolean;
  accent?: boolean;
}) {
  const body = (
    <View style={[styles.navRow, last ? null : styles.rowDivider]}>
      <View style={[styles.iconWell, accent ? styles.iconWellAccent : null]}>
        <Ionicons name={icon} size={19} color={MOBILITY.ink} />
      </View>
      <View style={styles.navText}>
        <Text style={styles.navTitle}>{title}</Text>
        {subtitle !== undefined && subtitle.trim() !== "" ? (
          <Text style={styles.navSubtitle}>{subtitle}</Text>
        ) : null}
      </View>
      {onPress !== undefined ? (
        <Ionicons name="chevron-forward" size={18} color={MOBILITY.muted} />
      ) : null}
    </View>
  );
  if (onPress === undefined) {
    return body;
  }
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={title}>
      {body}
    </Pressable>
  );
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
      <Text
        style={styles.rowValue}
        numberOfLines={4}
        adjustsFontSizeToFit
        minimumFontScale={0.88}
      >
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
    <View style={[styles.card, styles.sectionCard]}>
      <View>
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
    backgroundColor: MOBILITY.surface,
    borderWidth: 1,
    borderColor: MOBILITY.border,
  },
  heroCard: {
    padding: 16,
    marginBottom: 8,
  },
  heroRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  heroAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: MOBILITY.accent,
  },
  heroAvatarPlaceholder: {
    alignItems: "center",
    justifyContent: "center",
  },
  heroInitial: {
    fontFamily: POPPINS.bold,
    fontSize: 21,
    color: MOBILITY.accentInk,
  },
  heroTextCol: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },
  heroName: {
    fontFamily: POPPINS.bold,
    fontSize: 18,
    lineHeight: 23,
    letterSpacing: -0.2,
    color: MOBILITY.ink,
  },
  heroEmail: {
    fontFamily: POPPINS.regular,
    fontSize: 13,
    lineHeight: 17,
    color: MOBILITY.muted,
  },
  verifiedChip: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: MOBILITY.successSoft,
  },
  verifiedChipText: {
    fontFamily: POPPINS.semibold,
    fontSize: 12,
    lineHeight: 16,
    color: MOBILITY.success,
  },
  sectionLabel: {
    marginTop: 12,
    marginBottom: 8,
    paddingHorizontal: 4,
    fontFamily: POPPINS.semibold,
    fontSize: 13,
    lineHeight: 16,
    color: MOBILITY.muted,
  },
  sectionCard: {
    paddingHorizontal: 14,
    paddingVertical: 2,
  },
  navRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
  },
  iconWell: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: MOBILITY.well,
    alignItems: "center",
    justifyContent: "center",
  },
  iconWellAccent: {
    backgroundColor: MOBILITY.accent,
  },
  navText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  navTitle: {
    fontFamily: POPPINS.semibold,
    fontSize: 15,
    lineHeight: 19,
    color: MOBILITY.ink,
  },
  navSubtitle: {
    fontFamily: POPPINS.regular,
    fontSize: 13,
    lineHeight: 17,
    color: MOBILITY.muted,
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
    borderBottomColor: MOBILITY.border,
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
    fontSize: 14,
    lineHeight: 19,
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
    backgroundColor: HERCOM_COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
  },
  primaryButtonPressed: {
    backgroundColor: HERCOM_COLORS.primaryDark,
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