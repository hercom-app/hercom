import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useAction } from "convex/react";
import type { Id } from "@proyecto/backend/dataModel";
import { api } from "@proyecto/backend";
import * as WebBrowser from "expo-web-browser";
import {
  formatPenAmount,
  parseTopUpAmountPen,
  validateTopUpAmountPen,
  WALLET_TOP_UP_MAX_PEN,
  WALLET_TOP_UP_MIN_PEN,
} from "../../lib/walletTopUpFees";
import { convexErrorMessage } from "../../lib/convexErrorMessage";
import {
  setWalletCheckoutReturnHandler,
} from "../../lib/walletCheckoutReturn";
import { TABULAR, TYPE } from "../../constants/theme";
import { MercadoPagoMark } from "./MercadoPagoMark";
import { YangoWalletHeader } from "./YangoWalletHeader";
import { WALLET_FONT, WALLET_TYPE, useWalletTheme } from "./walletUiTheme";

type DriverWalletTopUpViewProps = {
  onBack: () => void;
  onTopUpComplete?: () => void;
};

type FulfillTopUpActionResult = {
  credited: boolean;
  alreadyPaid?: boolean;
  balance?: number;
  paymentStatus?: "approved" | "pending" | "not_found";
};

export function DriverWalletTopUpView({
  onBack,
  onTopUpComplete,
}: DriverWalletTopUpViewProps) {
  const wallet = useWalletTheme();
  const beginTopUp = useAction(api.walletTopUps.beginTopUp);
  const fulfillTopUp = useAction(api.walletTopUps.fulfillTopUp);
  const [amountText, setAmountText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [pendingOrderId, setPendingOrderId] = useState<Id<"walletTopUpOrders"> | null>(
    null,
  );
  const [lastChargedPen, setLastChargedPen] = useState<number | null>(null);
  const syncInFlightRef = useRef(false);
  const pendingOrderIdRef = useRef<Id<"walletTopUpOrders"> | null>(null);

  const amountPen = useMemo(() => parseTopUpAmountPen(amountText), [amountText]);
  const validationError = useMemo(
    () => validateTopUpAmountPen(amountPen),
    [amountPen],
  );
  const canPay = validationError === null && amountPen !== null;

  useEffect(() => {
    pendingOrderIdRef.current = pendingOrderId;
  }, [pendingOrderId]);

  const processFulfillResult = useCallback(
    (result: FulfillTopUpActionResult, chargedPen: number) => {
      if (result.credited) {
        setPendingOrderId(null);
        Alert.alert(
          "Recarga acreditada",
          result.alreadyPaid === true
            ? `Tu saldo es S/ ${result.balance?.toFixed(2) ?? "—"}.`
            : `Se sumaron S/ ${chargedPen.toFixed(2)}. Saldo S/ ${result.balance?.toFixed(2) ?? "—"}.`,
        );
        onTopUpComplete?.();
        return;
      }

      if (result.paymentStatus === "pending") {
        Alert.alert(
          "Pago en proceso",
          "Mercado Pago registró tu pago (Yape, transferencia u otro medio offline). El saldo se acreditará cuando MP lo apruebe. Puedes pulsar «Confirmar pago» en unos segundos.",
        );
        return;
      }

      Alert.alert(
        "Confirma tu pago",
        "Aún no vemos un pago aprobado. Si ya pagaste con tarjeta o dinero disponible, espera unos segundos y pulsa «Confirmar pago».",
        [{ text: "Entendido", style: "default" }],
      );
    },
    [onTopUpComplete],
  );

  const syncPendingTopUp = useCallback(async () => {
    const orderDocId = pendingOrderIdRef.current;
    if (orderDocId === null || syncInFlightRef.current) {
      return;
    }
    syncInFlightRef.current = true;
    setSubmitting(true);
    const chargedPen = lastChargedPen ?? amountPen ?? 0;
    try {
      const result = (await fulfillTopUp({ orderDocId })) as FulfillTopUpActionResult;
      processFulfillResult(result, chargedPen);
    } catch (error) {
      Alert.alert(
        "No pudimos confirmar",
        convexErrorMessage(
          error,
          "Revisa tu conexión e inténtalo de nuevo en unos segundos.",
        ),
      );
    } finally {
      syncInFlightRef.current = false;
      setSubmitting(false);
    }
  }, [amountPen, fulfillTopUp, lastChargedPen, processFulfillResult]);

  useEffect(() => {
    setWalletCheckoutReturnHandler(() => {
      void syncPendingTopUp();
    });
    return () => setWalletCheckoutReturnHandler(null);
  }, [syncPendingTopUp]);

  async function handleConfirmPayment() {
    await syncPendingTopUp();
  }

  async function handleRecargar() {
    if (!canPay || amountPen === null) {
      Alert.alert("Monto inválido", validationError ?? "Revisa el monto.");
      return;
    }
    setSubmitting(true);
    const chargedPen = amountPen;
    try {
      const session = await beginTopUp({ amountPen: chargedPen });
      setLastChargedPen(chargedPen);
      setPendingOrderId(session.orderDocId);
      pendingOrderIdRef.current = session.orderDocId;

      await WebBrowser.openBrowserAsync(session.checkoutUrl, {
        presentationStyle: WebBrowser.WebBrowserPresentationStyle.FULL_SCREEN,
      });

      if (pendingOrderIdRef.current === session.orderDocId) {
        const result = (await fulfillTopUp({
          orderDocId: session.orderDocId,
        })) as FulfillTopUpActionResult;
        processFulfillResult(result, chargedPen);
      }
    } catch (error) {
      Alert.alert(
        "No se pudo abrir Mercado Pago",
        convexErrorMessage(
          error,
          "Revisa que Convex tenga MERCADOPAGO_ACCESS_TOKEN configurado.",
        ),
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: wallet.bg }}>
      <YangoWalletHeader title="Recargar saldo" onBack={onBack} />

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Text
          style={{
            marginTop: 8,
            fontFamily: WALLET_FONT.regular,
            fontSize: WALLET_TYPE.caption,
            color: wallet.textDim,
          }}
        >
          {`Indica el monto (S/ ${WALLET_TOP_UP_MIN_PEN} – S/ ${WALLET_TOP_UP_MAX_PEN}). Tras pagar en Mercado Pago, confirmamos y sumamos el saldo a tu billetera.`}
        </Text>

        <View
          style={{
            marginTop: 12,
            paddingHorizontal: 12,
            paddingVertical: 10,
            borderRadius: 12,
            backgroundColor: wallet.surface,
            borderWidth: 1,
            borderColor: wallet.border,
          }}
        >
          <Text
            style={{
              fontFamily: WALLET_FONT.semibold,
              fontSize: WALLET_TYPE.caption,
              color: wallet.text,
            }}
          >
            Prueba con gerencia
          </Text>
          <Text
            style={{
              marginTop: 4,
              fontFamily: WALLET_FONT.regular,
              fontSize: WALLET_TYPE.caption,
              color: wallet.textDim,
              lineHeight: 18,
            }}
          >
            Tarjeta: elige «Dinero disponible» o tarjeta de prueba (titular APRO) para ver el saldo al instante. Yape/BCP: es normal que quede «en proceso»; el saldo sube cuando Mercado Pago aprueba.
          </Text>
        </View>

        <View
          style={{
            marginTop: 20,
            backgroundColor: wallet.surface,
            borderRadius: 16,
            paddingHorizontal: 16,
            paddingVertical: 12,
            borderWidth: 1,
            borderColor: validationError !== null && amountText.trim() !== "" ? "#E53935" : wallet.border,
          }}
        >
          <Text
            style={{
              fontFamily: WALLET_FONT.regular,
              fontSize: WALLET_TYPE.caption,
              color: wallet.textDim,
            }}
          >
            Monto a recargar
          </Text>
          <View style={{ flexDirection: "row", alignItems: "center", marginTop: 4 }}>
            <Text
              style={{
                fontFamily: WALLET_FONT.bold,
                fontSize: WALLET_TYPE.amountInput,
                color: wallet.textDim,
                marginRight: 6,
              }}
            >
              S/
            </Text>
            <TextInput
              value={amountText}
              onChangeText={setAmountText}
              placeholder="0.00"
              placeholderTextColor={wallet.textDim}
              keyboardType="decimal-pad"
              accessibilityLabel="Monto de recarga en soles"
              style={{
                flex: 1,
                fontFamily: WALLET_FONT.bold,
                fontSize: WALLET_TYPE.amountInput,
                color: wallet.text,
                paddingVertical: 8,
                ...TABULAR,
              }}
            />
          </View>
          {validationError !== null && amountText.trim() !== "" ? (
            <Text
              style={{
                marginTop: 6,
                fontFamily: WALLET_FONT.regular,
                fontSize: WALLET_TYPE.caption,
                color: "#E53935",
              }}
            >
              {validationError}
            </Text>
          ) : null}
        </View>

        <View
          style={{
            marginTop: 12,
            backgroundColor: wallet.surface,
            borderRadius: 16,
            padding: 16,
            flexDirection: "row",
            alignItems: "center",
            gap: 14,
          }}
        >
          <MercadoPagoMark />
          <View style={{ flex: 1 }}>
            <Text
              style={{
                fontFamily: WALLET_FONT.semibold,
                fontSize: WALLET_TYPE.body,
                color: wallet.text,
              }}
            >
              Mercado Pago
            </Text>
            <Text
              style={{
                marginTop: 4,
                fontFamily: WALLET_FONT.regular,
                fontSize: WALLET_TYPE.caption,
                color: wallet.textDim,
              }}
            >
              Yape, tarjeta y otros medios en Perú
            </Text>
          </View>
        </View>

        <View
          style={{
            marginTop: 12,
            backgroundColor: wallet.surface,
            borderRadius: 16,
            paddingHorizontal: 16,
            paddingVertical: 4,
            opacity: canPay ? 1 : 0.55,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              paddingVertical: 14,
            }}
          >
            <Text
              style={{
                fontFamily: WALLET_FONT.regular,
                fontSize: WALLET_TYPE.body,
                color: wallet.text,
              }}
            >
              Se acredita en billetera
            </Text>
            <Text
              style={{
                fontFamily: WALLET_FONT.semibold,
                fontSize: WALLET_TYPE.body,
                color: wallet.text,
                ...TABULAR,
              }}
            >
              {canPay ? formatPenAmount(amountPen) : "—"}
            </Text>
          </View>
        </View>
      </ScrollView>

      <View style={{ paddingHorizontal: 16, paddingBottom: 24, gap: 10 }}>
        {pendingOrderId !== null && (
          <TouchableOpacity
            onPress={() => void handleConfirmPayment()}
            disabled={submitting}
            activeOpacity={0.9}
            accessibilityRole="button"
            accessibilityLabel="Confirmar pago Mercado Pago"
            style={{
              height: 48,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: wallet.border,
              alignItems: "center",
              justifyContent: "center",
              opacity: submitting ? 0.85 : 1,
            }}
          >
            <Text
              style={{
                fontFamily: WALLET_FONT.semibold,
                fontSize: TYPE.button,
                color: wallet.text,
              }}
            >
              Confirmar pago
            </Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          onPress={() => void handleRecargar()}
          disabled={submitting || !canPay}
          activeOpacity={0.9}
          accessibilityRole="button"
          accessibilityLabel="Recargar con Mercado Pago"
          style={{
            height: 56,
            borderRadius: 14,
            backgroundColor: wallet.ctaBg,
            alignItems: "center",
            justifyContent: "center",
            opacity: submitting || !canPay ? 0.55 : 1,
          }}
        >
          {submitting ? (
            <ActivityIndicator color={wallet.ctaText} />
          ) : (
            <Text
              style={{
                fontFamily: WALLET_FONT.bold,
                fontSize: TYPE.button,
                color: wallet.ctaText,
              }}
            >
              {canPay
                ? `Pagar con Mercado Pago · S/ ${amountPen.toFixed(2)}`
                : "Pagar con Mercado Pago"}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}