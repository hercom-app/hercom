import { useCallback, useEffect, useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  BatteryWarning,
  Bell,
  LocateFixed,
  MapPin,
  Moon,
  Volume2,
} from "lucide-react-native";
import { MobilityCtaButton } from "./MobilityCtaButton";
import { useAndroidBackHandler } from "../hooks/useAndroidBackHandler";
import { useSystemRequirements } from "../hooks/useSystemRequirements";
import { HERCOM_COLORS, MOBILITY, POPPINS } from "../constants/theme";
import type {
  SystemRequirement,
  SystemRequirementId,
} from "../lib/systemRequirements";

type AppMode = "client" | "driver";

const ICONS: Record<SystemRequirementId, typeof MapPin> = {
  location: MapPin,
  gps: LocateFixed,
  notifications: Bell,
  sound: Volume2,
  dnd: Moon,
  battery: BatteryWarning,
};

function badge(status: SystemRequirement["status"]): {
  label: string;
  color: string;
  background: string;
} {
  if (status === "ok") {
    return {
      label: "Listo",
      color: MOBILITY.success,
      background: MOBILITY.successSoft,
    };
  }
  if (status === "unavailable") {
    return {
      label: "No aplica",
      color: MOBILITY.muted,
      background: MOBILITY.canvas,
    };
  }
  return {
    label: "Pendiente",
    color: HERCOM_COLORS.warning,
    background: HERCOM_COLORS.warningSoft,
  };
}

function RequirementRow({
  item,
  last,
  onPress,
}: {
  item: SystemRequirement;
  last: boolean;
  onPress: () => void;
}) {
  const Icon = ICONS[item.id];
  const chip = badge(item.status);
  return (
    <View
      style={{
        paddingVertical: 14,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: MOBILITY.border,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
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
          <Icon size={20} color={MOBILITY.ink} />
        </View>
        <View style={{ flex: 1 }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
            }}
          >
            <Text
              style={{
                flex: 1,
                fontFamily: POPPINS.semibold,
                fontSize: 16,
                lineHeight: 22,
                color: MOBILITY.ink,
              }}
            >
              {item.title}
            </Text>
            <View
              style={{
                borderRadius: 999,
                paddingHorizontal: 8,
                paddingVertical: 3,
                backgroundColor: chip.background,
              }}
            >
              <Text
                style={{
                  fontFamily: POPPINS.semibold,
                  fontSize: 12,
                  lineHeight: 16,
                  color: chip.color,
                }}
              >
                {chip.label}
              </Text>
            </View>
          </View>
          <Text
            style={{
              marginTop: 4,
              fontFamily: POPPINS.regular,
              fontSize: 14,
              lineHeight: 20,
              color: MOBILITY.muted,
            }}
          >
            {item.description}
          </Text>
          {item.actionLabel !== null ? (
            <Pressable
              onPress={onPress}
              accessibilityRole="button"
              accessibilityLabel={`${item.actionLabel} ${item.title}`}
              style={{ alignSelf: "flex-start", marginTop: 8, paddingVertical: 4 }}
            >
              <Text
                style={{
                  fontFamily: POPPINS.semibold,
                  fontSize: 15,
                  color: MOBILITY.accent,
                }}
              >
                {item.actionLabel}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );
}

function GateScreen({
  mode,
  items,
  allRequiredOk,
  isChecking,
  onContinue,
  onOpen,
}: {
  mode: AppMode;
  items: SystemRequirement[];
  allRequiredOk: boolean;
  isChecking: boolean;
  onContinue: () => void;
  onOpen: (id: SystemRequirementId) => void;
}) {
  const insets = useSafeAreaInsets();
  const blockBack = useCallback(() => true, []);
  useAndroidBackHandler(blockBack);

  const driver = mode === "driver";

  return (
    <View style={{ flex: 1, backgroundColor: MOBILITY.canvas }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingTop: insets.top + 20,
          paddingHorizontal: 20,
          paddingBottom: 16,
        }}
      >
        <Text
          style={{
            textAlign: "center",
            fontFamily: POPPINS.semibold,
            fontSize: 28,
            lineHeight: 34,
            color: MOBILITY.ink,
          }}
        >
          {driver ? "Para empezar a operar" : "Para pedir un viaje"}
        </Text>
        <Text
          style={{
            marginTop: 8,
            textAlign: "center",
            fontFamily: POPPINS.regular,
            fontSize: 15,
            lineHeight: 22,
            color: MOBILITY.muted,
          }}
        >
          {driver
            ? "Revisa estos puntos del teléfono. Sin ellos no puedes recibir viajes."
            : "Hercom necesita la ubicación del teléfono para encontrar tu recojo."}
        </Text>
        <View
          style={{
            marginTop: 20,
            backgroundColor: MOBILITY.surface,
            borderRadius: MOBILITY.radius.card,
            borderWidth: 1,
            borderColor: MOBILITY.border,
            paddingHorizontal: 14,
          }}
        >
          {items.length === 0 && isChecking ? (
            <View style={{ paddingVertical: 28, alignItems: "center" }}>
              <ActivityIndicator color={MOBILITY.accent} />
            </View>
          ) : (
            items.map((item, index) => (
              <RequirementRow
                key={item.id}
                item={item}
                last={index === items.length - 1}
                onPress={() => onOpen(item.id)}
              />
            ))
          )}
        </View>
      </ScrollView>
      <View
        style={{
          paddingHorizontal: 20,
          paddingTop: 12,
          paddingBottom: Math.max(insets.bottom, 16),
          backgroundColor: MOBILITY.canvas,
        }}
      >
        <MobilityCtaButton
          label={driver ? "Empezar a operar" : "Continuar"}
          onPress={onContinue}
          disabled={!allRequiredOk || isChecking}
          loading={isChecking && items.length === 0}
        />
      </View>
    </View>
  );
}

/**
 * Checklist obligatorio antes del mapa.
 * No se puede cerrar ni saltar con el atrás de Android.
 */
export function SystemRequirementsGate({
  mode,
  children,
}: {
  mode: AppMode;
  children: ReactNode;
}) {
  const { items, allRequiredOk, isChecking, openSettingFor } =
    useSystemRequirements(mode);
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    if (!allRequiredOk) {
      setConfirmed(false);
    }
  }, [allRequiredOk]);

  if (confirmed && allRequiredOk) {
    return children;
  }

  return (
    <GateScreen
      mode={mode}
      items={items}
      allRequiredOk={allRequiredOk}
      isChecking={isChecking}
      onContinue={() => {
        if (allRequiredOk) {
          setConfirmed(true);
        }
      }}
      onOpen={(id) => {
        void openSettingFor(id);
      }}
    />
  );
}
