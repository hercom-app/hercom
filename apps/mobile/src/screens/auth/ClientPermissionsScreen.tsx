import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import Constants, { ExecutionEnvironment } from "expo-constants";
import { MobilityCtaButton } from "../../components/MobilityCtaButton";
import { SignInStepScaffold } from "../../components/signIn/SignInStepScaffold";
import { HERCOM_COLORS, MOBILITY, POPPINS } from "../../constants/theme";

type NotificationsModule = typeof import("expo-notifications");

function getNotifications(): NotificationsModule | null {
  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) {
    return null;
  }
  return require("expo-notifications") as NotificationsModule;
}

type ClientPermissionsScreenProps = {
  onLocationDenied: () => void;
  onComplete: () => void;
};

export function ClientPermissionsScreen({
  onLocationDenied,
  onComplete,
}: ClientPermissionsScreenProps) {
  const [loading, setLoading] = useState(false);

  async function handleAllow() {
    setLoading(true);
    try {
      const location = await Location.requestForegroundPermissionsAsync();
      const Notifications = getNotifications();
      if (Notifications !== null) {
        await Notifications.requestPermissionsAsync();
      }
      if (location.granted) {
        onComplete();
        return;
      }
      onLocationDenied();
    } finally {
      setLoading(false);
    }
  }

  return (
    <SignInStepScaffold
      footer={
        <MobilityCtaButton
          label="Permitir y continuar"
          onPress={() => void handleAllow()}
          loading={loading}
        />
      }
    >
      <Text style={styles.title}>Dos permisos rápidos</Text>
      <Text style={styles.subtitle}>Para que el agente virtual pueda encontrarte.</Text>

      <PermissionCard
        icon="location-outline"
        title="Ubicación usando el aplicativo"
        body="Establece tu punto de recogida y muestra a tu conductor en el mapa. Nunca realizamos seguimiento en segundo plano sin un viaje activo."
      />
      <PermissionCard
        icon="notifications-outline"
        title="Notificaciones"
        body="Datos del conductor, avisos de llegada, recordatorios de viajes y cambios en tus reservas."
      />
    </SignInStepScaffold>
  );
}

function PermissionCard({
  icon,
  title,
  body,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  body: string;
}) {
  return (
    <View style={styles.card}>
      <View style={styles.cardIcon}>
        <Ionicons name={icon} size={22} color={HERCOM_COLORS.primary} />
      </View>
      <View style={styles.cardBody}>
        <Text style={styles.cardTitle}>{title}</Text>
        <Text style={styles.cardText}>{body}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  title: {
    fontFamily: POPPINS.bold,
    fontSize: MOBILITY.type.headline,
    lineHeight: 34,
    color: HERCOM_COLORS.text,
  },
  subtitle: {
    marginTop: 12,
    fontFamily: POPPINS.regular,
    fontSize: MOBILITY.type.bodyLg,
    lineHeight: 24,
    color: HERCOM_COLORS.textSecondary,
    marginBottom: 8,
  },
  card: {
    flexDirection: "row",
    gap: 14,
    marginTop: 16,
    padding: 16,
    borderRadius: MOBILITY.radius.card,
    backgroundColor: HERCOM_COLORS.surface,
    borderWidth: 1,
    borderColor: HERCOM_COLORS.border,
  },
  cardIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: HERCOM_COLORS.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  cardBody: { flex: 1 },
  cardTitle: {
    fontFamily: POPPINS.semibold,
    fontSize: MOBILITY.type.bodyLg,
    color: HERCOM_COLORS.text,
    marginBottom: 6,
  },
  cardText: {
    fontFamily: POPPINS.regular,
    fontSize: MOBILITY.type.caption,
    lineHeight: 18,
    color: HERCOM_COLORS.textSecondary,
  },
});