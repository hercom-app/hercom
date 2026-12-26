import { useState } from "react";
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AccountScreenShell } from "../components/AccountScreenShell";
import { HERCOM_WEB_BASE_URL } from "../constants/hercomWeb";
import { HERCOM_COLORS, MOBILITY, POPPINS } from "../constants/theme";

const PREMIUM_WEB_URL = `${HERCOM_WEB_BASE_URL}/viajes-corporativos`;

type FaqItem = {
  id: string;
  question: string;
  answer: string;
  webAction?: { label: string; url: string };
};

const FAQ_ITEMS: FaqItem[] = [
  {
    id: "sin-pasajero",
    question: "¿Qué pasa si quiero que Hercom transporte un vehículo sin pasajero?",
    answer:
      "En la app el servicio es un chofer para remplazo: alguien viaja en el vehículo. Si necesitas que un chofer mueva el auto y no viaje nadie, solicita un servicio premium en la web de Hercom.",
    webAction: {
      label: "Solicitar en la web",
      url: PREMIUM_WEB_URL,
    },
  },
  {
    id: "que-es",
    question: "¿Qué es un chofer para remplazo?",
    answer:
      "Hercom te envía un chofer que maneja tu vehículo. Tú, u otra persona, viajas con él hasta el destino que indiques.",
  },
  {
    id: "como-pido",
    question: "¿Cómo pido un servicio?",
    answer:
      "En Pedir un servicio indica el recojo, el destino, la hora de inicio, el tiempo contratado y para quién es. Envías la solicitud, revisas las ofertas de los choferes y eliges uno.",
  },
  {
    id: "anticipacion",
    question: "¿Con cuánta anticipación debo pedir?",
    answer:
      "La hora de inicio tiene que ser al menos una hora después de ahora, para que el chofer pueda llegar al recojo.",
  },
  {
    id: "tarifa",
    question: "¿Cuánto dura y cuánto cuesta?",
    answer:
      "El mínimo es 2 horas. De día la tarifa de lista es S/40 por hora (S/80 las 2 horas). Si el servicio empieza entre las 23:00 y las 05:00, es S/50 por hora (S/100 las 2 horas). Los choferes envían ofertas y tú eliges.",
  },
  {
    id: "pago",
    question: "¿Cómo pago?",
    answer:
      "Cuando eliges chofer, le pagas un anticipo del 25% con Yape, Plin o a su cuenta. El chofer confirma el anticipo y sale a recogerte desde 3 horas antes del servicio. Al terminar el viaje pagas el saldo al chofer. El chofer confirma cómo le pagaste.",
  },
  {
    id: "codigo",
    question: "¿Para qué sirve el código de seguridad?",
    answer:
      "Cuando el chofer llega al punto de recojo, le muestras el código. Con ese código inicia el viaje.",
  },
  {
    id: "otra-persona",
    question: "¿Puedo pedir el servicio para otra persona?",
    answer:
      "Sí. Elige «Otra persona» e indica su nombre y teléfono. El chofer ve esos datos para el recojo.",
  },
  {
    id: "chat",
    question: "¿Hasta cuándo puedo hablar con el chofer?",
    answer:
      "El chat y la llamada por internet están disponibles desde que eliges chofer hasta que inicia el viaje. Durante el viaje ya no hay chat ni llamada con el chofer.",
  },
  {
    id: "cobertura",
    question: "¿Dónde opera Hercom?",
    answer: "En Lima y el Callao.",
  },
  {
    id: "cancelar",
    question: "¿Puedo cancelar un viaje?",
    answer:
      "Sí, desde la tarjeta del servicio, mientras el viaje no haya terminado.",
  },
  {
    id: "ubicacion",
    question: "¿Por qué Hercom pide mi ubicación?",
    answer:
      "Para completar el punto de recojo y que el chofer llegue a la puerta.",
  },
];

type ClientFaqScreenProps = {
  onOpenMenu?: () => void;
  onBack?: () => void;
  onOpenSupport: () => void;
};

function FaqWebButton({
  action,
}: {
  action: { label: string; url: string };
}) {
  return (
    <Pressable
      onPress={() => {
        void Linking.openURL(action.url);
      }}
      accessibilityRole="link"
      accessibilityLabel={action.label}
      style={styles.webButton}
    >
      <Text style={styles.webButtonLabel}>{action.label}</Text>
      <Ionicons name="open-outline" size={16} color={HERCOM_COLORS.white} />
    </Pressable>
  );
}

function FaqRow({
  item,
  open,
  last,
  onToggle,
}: {
  item: FaqItem;
  open: boolean;
  last: boolean;
  onToggle: () => void;
}) {
  return (
    <View style={last ? null : styles.rowDivider}>
      <Pressable
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={item.question}
        style={styles.questionRow}
      >
        <Text style={styles.question}>{item.question}</Text>
        <Ionicons
          name={open ? "chevron-up" : "chevron-down"}
          size={18}
          color={HERCOM_COLORS.iconMuted}
        />
      </Pressable>
      {open ? (
        <View style={styles.answerBlock}>
          <Text style={styles.answer}>{item.answer}</Text>
          {item.webAction !== undefined ? (
            <FaqWebButton action={item.webAction} />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

/** Preguntas frecuentes del cliente. */
export function ClientFaqScreen({
  onOpenMenu,
  onBack,
  onOpenSupport,
}: ClientFaqScreenProps) {
  const insets = useSafeAreaInsets();
  const [openId, setOpenId] = useState<string | null>("sin-pasajero");

  return (
    <AccountScreenShell
      title="Preguntas frecuentes"
      onOpenMenu={onOpenMenu}
      onBack={onBack}
      variant="passenger"
    >
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 24 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.lead}>
          Respuestas cortas sobre cómo pedir, pagar y viajar con un chofer para
          remplazo.
        </Text>

        <View style={styles.card}>
          {FAQ_ITEMS.map((item, index) => (
            <FaqRow
              key={item.id}
              item={item}
              open={openId === item.id}
              last={index === FAQ_ITEMS.length - 1}
              onToggle={() =>
                setOpenId((current) => (current === item.id ? null : item.id))
              }
            />
          ))}
        </View>

        <Pressable
          onPress={onOpenSupport}
          accessibilityRole="button"
          accessibilityLabel="Escribir a Soporte"
          style={styles.supportCard}
        >
          <View style={styles.supportText}>
            <Text style={styles.supportTitle}>¿No está tu pregunta?</Text>
            <Text style={styles.supportHint}>Escríbenos a Soporte</Text>
          </View>
          <Ionicons
            name="chevron-forward"
            size={18}
            color={HERCOM_COLORS.iconMuted}
          />
        </Pressable>
      </ScrollView>
    </AccountScreenShell>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 8,
    gap: 16,
  },
  lead: {
    fontFamily: POPPINS.regular,
    fontSize: 14,
    lineHeight: 20,
    color: HERCOM_COLORS.textMuted,
  },
  card: {
    backgroundColor: MOBILITY.surface,
    borderRadius: MOBILITY.radius.card,
    borderWidth: 1,
    borderColor: MOBILITY.border,
    overflow: "hidden",
  },
  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: MOBILITY.border,
  },
  questionRow: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  question: {
    flex: 1,
    fontFamily: POPPINS.semibold,
    fontSize: 15,
    lineHeight: 21,
    color: HERCOM_COLORS.text,
  },
  answerBlock: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 12,
  },
  answer: {
    fontFamily: POPPINS.regular,
    fontSize: 14,
    lineHeight: 21,
    color: HERCOM_COLORS.textSecondary,
  },
  webButton: {
    minHeight: 48,
    borderRadius: MOBILITY.radius.control,
    backgroundColor: HERCOM_COLORS.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 16,
  },
  webButtonLabel: {
    fontFamily: POPPINS.semibold,
    fontSize: 15,
    color: HERCOM_COLORS.white,
  },
  supportCard: {
    backgroundColor: MOBILITY.surface,
    borderRadius: MOBILITY.radius.card,
    borderWidth: 1,
    borderColor: MOBILITY.border,
    minHeight: 64,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  supportText: {
    flex: 1,
    gap: 2,
  },
  supportTitle: {
    fontFamily: POPPINS.semibold,
    fontSize: 15,
    color: HERCOM_COLORS.text,
  },
  supportHint: {
    fontFamily: POPPINS.regular,
    fontSize: 13,
    color: HERCOM_COLORS.textMuted,
  },
});
