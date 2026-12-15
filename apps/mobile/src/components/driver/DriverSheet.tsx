import type { ReactNode } from "react";
import { Modal, Pressable, ScrollView, Text, TouchableOpacity, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DrawerIcon } from "../DrawerIcons";
import { useAppTheme } from "../../contexts/ThemeContext";
import { MOBILITY, POPPINS, UBER_RADIUS } from "../../constants/theme";

type DriverSheetProps = {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** Queda fijo al fondo de la hoja, aunque el contenido sea largo. */
  footer?: ReactNode;
};

/** Hoja inferior sobre el mapa con título y botón de cierre (estilo Yango). */
export function DriverSheet({ visible, title, onClose, children, footer }: DriverSheetProps) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { colors } = useAppTheme();
  const sheetMaxHeight = Math.round(height * 0.85);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable
        style={{ flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(15, 23, 42, 0.35)" }}
        onPress={onClose}
      >
        <View style={{ alignItems: "flex-end", paddingHorizontal: 16, marginBottom: 12 }}>
          <TouchableOpacity
            onPress={onClose}
            accessibilityLabel="Cerrar"
            style={{
              width: 52,
              height: 52,
              borderRadius: 26,
              backgroundColor: "#FFFFFF",
              alignItems: "center",
              justifyContent: "center",
              borderWidth: 1,
              borderColor: "rgba(15, 23, 42, 0.12)",
              shadowColor: "#0F172A",
              shadowOpacity: 0.28,
              shadowRadius: 10,
              shadowOffset: { width: 0, height: 4 },
              elevation: 6,
            }}
          >
            <DrawerIcon name="close" color="#111827" size={22} />
          </TouchableOpacity>
        </View>
        <Pressable
          onPress={(event) => event.stopPropagation()}
          style={{
            backgroundColor: colors.surface,
            borderTopLeftRadius: UBER_RADIUS.sheet,
            borderTopRightRadius: UBER_RADIUS.sheet,
            paddingTop: 24,
            paddingHorizontal: 20,
            paddingBottom: insets.bottom + 16,
            maxHeight: sheetMaxHeight,
          }}
        >
          <Text
            style={{
              fontFamily: POPPINS.bold,
              fontSize: 24,
              lineHeight: 30,
              color: colors.textStrong,
              marginBottom: 12,
            }}
          >
            {title}
          </Text>
          {footer !== undefined ? (
            <>
              <ScrollView
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                style={{ flexGrow: 0, maxHeight: sheetMaxHeight - 220 }}
              >
                {children}
              </ScrollView>
              <View style={{ marginTop: 16 }}>{footer}</View>
            </>
          ) : (
            children
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/** Fila de menú: icono, título, subtítulo y chevron. */
export function DriverSheetRow({
  icon,
  iconColor,
  title,
  subtitle,
  onPress,
  disabled = false,
}: {
  icon: Parameters<typeof DrawerIcon>[0]["name"];
  iconColor?: string;
  title: string;
  subtitle?: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const { colors } = useAppTheme();
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.7}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 16,
        paddingVertical: 14,
        opacity: disabled ? 0.45 : 1,
      }}
    >
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: MOBILITY.radius.well,
          backgroundColor: MOBILITY.well,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <DrawerIcon name={icon} color={iconColor ?? MOBILITY.ink} size={20} />
      </View>
      <View style={{ flex: 1 }}>
        <Text
          style={{
            fontFamily: POPPINS.medium,
            fontSize: 17,
            color: colors.textStrong,
          }}
        >
          {title}
        </Text>
        {subtitle !== undefined && (
          <Text
            style={{
              marginTop: 2,
              fontFamily: POPPINS.regular,
              fontSize: 14,
              color: colors.steel,
            }}
          >
            {subtitle}
          </Text>
        )}
      </View>
      <DrawerIcon name="chevron" color={colors.textStrong} />
    </TouchableOpacity>
  );
}
