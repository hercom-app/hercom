import { useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Location from "expo-location";
import Constants, { ExecutionEnvironment } from "expo-constants";
import { POPPINS } from "../../constants/theme";
import {
  PermissionsBellIcon,
  PermissionsLocationIcon,
} from "./permisos/PermissionsFigmaIcons";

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

/** Permisos — frame Figma `1:6472`. */
export function ClientPermissionsScreen({
  onLocationDenied,
  onComplete,
}: ClientPermissionsScreenProps) {
  const insets = useSafeAreaInsets();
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
    <View style={styles.root}>
      <View style={{ height: insets.top }} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >
        <Text style={styles.title}>Dos permisos rápidos</Text>
        <Text style={styles.subtitle}>
          Para que el agente virtual pueda encontrarte.
        </Text>

        <View style={styles.cards}>
          <PermissionCard
            icon={<PermissionsLocationIcon />}
            title="Ubicación usando el aplicativo"
            body="Establece tu punto de recogida y muestra a tu conductor en el mapa. Nunca realizamos un seguimiento de tu ubicación en segundo plano."
          />
          <PermissionCard
            icon={<PermissionsBellIcon />}
            title="Notificaciones"
            body="Datos del conductor, avisos de llegada, recordatorios de viajes y cambios en tus reservas."
          />
        </View>
      </ScrollView>

      <View
        style={[
          styles.footer,
          { paddingBottom: Math.max(insets.bottom, 16) + 8 },
        ]}
      >
        <Pressable
          onPress={() => void handleAllow()}
          disabled={loading}
          style={[styles.cta, loading ? styles.ctaDisabled : null]}
          accessibilityRole="button"
          accessibilityLabel="Permitir y continuar"
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.ctaLabel}>Permitir y continuar</Text>
          )}
        </Pressable>
        <Pressable
          onPress={onLocationDenied}
          disabled={loading}
          style={styles.skip}
          accessibilityRole="button"
          accessibilityLabel="No ahora"
        >
          <Text style={styles.skipLabel}>No ahora</Text>
        </Pressable>
      </View>
    </View>
  );
}

function PermissionCard({
  icon,
  title,
  body,
}: {
  icon: ReactNode;
  title: string;
  body: string;
}) {
  return (
    <View style={styles.card}>
      <View style={styles.cardIcon}>{icon}</View>
      <View style={styles.cardBody}>
        <Text style={styles.cardTitle}>{title}</Text>
        <Text style={styles.cardText}>{body}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#F5F5F2",
  },
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 24,
  },
  title: {
    fontFamily: POPPINS.extrabold,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.56,
    color: "#0B0B0C",
  },
  subtitle: {
    marginTop: 8,
    fontFamily: POPPINS.regular,
    fontSize: 15,
    lineHeight: 22,
    color: "#5E6066",
  },
  cards: {
    marginTop: 24,
    gap: 12,
  },
  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14,
    padding: 16,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E6E6E1",
  },
  cardIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: "#EFBF04",
    alignItems: "center",
    justifyContent: "center",
  },
  cardBody: {
    flex: 1,
  },
  cardTitle: {
    fontFamily: POPPINS.extrabold,
    fontSize: 15.5,
    color: "#0B0B0C",
  },
  cardText: {
    marginTop: 4,
    fontFamily: POPPINS.regular,
    fontSize: 13,
    lineHeight: 19,
    color: "#5E6066",
  },
  footer: {
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#E6E6E1",
    paddingHorizontal: 20,
    paddingTop: 14,
    gap: 10,
    shadowColor: "#0B0B0C",
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 8,
  },
  cta: {
    height: 54,
    borderRadius: 16,
    backgroundColor: "#305CDE",
    alignItems: "center",
    justifyContent: "center",
  },
  ctaDisabled: {
    opacity: 0.7,
  },
  ctaLabel: {
    fontFamily: POPPINS.bold,
    fontSize: 15,
    color: "#FFFFFF",
  },
  skip: {
    height: 54,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E6E6E1",
    alignItems: "center",
    justifyContent: "center",
  },
  skipLabel: {
    fontFamily: POPPINS.bold,
    fontSize: 15,
    color: "#0B0B0C",
  },
});
