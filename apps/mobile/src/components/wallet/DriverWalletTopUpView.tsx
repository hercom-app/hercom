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
  parseTopUpAmountPen,
  validateTopUpAmountPen,
  WALLET_TOP_UP_MAX_PEN,
  WALLET_TOP_UP_MIN_PEN,
} from "../../lib/walletTopUpFees";
import { convexErrorMessage } from "../../lib/convexErrorMessage";
import { beginExternalAppHandoff } from "../../lib/suppressResumeBrandSplash";
import { setWalletCheckoutReturnHandler } from "../../lib/walletCheckoutReturn";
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

  const rangeHint = `Desde ${WALLET_TOP_UP_MIN_PEN} hasta ${WALLET_TOP_UP_MAX_PEN} PEN`;

  useEffect(() => {
    pendingOrderIdRef.current = pendingOrderId;
  }, [pendingOrderId]);

  const processFulfillResult = useCallback(
    (result: FulfillTopUpActionResult, chargedPen: number) => {
      if (result.credited) {
        setPendingOrderId(null);
        Alert.alert(
          "Listo",
          `Saldo S/ ${result.balance?.toFixed(2) ?? "—"}.`,
        );
        onTopUpComplete?.();
        return;
      }

      if (result.paymentStatus === "pending") {
        Alert.alert(
          "Pago en proceso",
          "Cuando Mercado Pago confirme, el saldo se actualizará.",
        );
        return;
      }

      Alert.alert(
        "Sin confirmación",
        "Si ya pagaste, espera unos segundos y toca «Confirmar».",
        [{ text: "OK", style: "default" }],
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
        "Error",
        convexErrorMessage(error, "Revisa tu conexión e inténtalo de nuevo."),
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

      beginExternalAppHandoff();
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
        "No se abrió el pago",
        convexErrorMessage(error, "Inténtalo de nuevo en unos segundos."),
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: wallet.bg }}>
      <YangoWalletHeader title="Recargar el saldo" onBack={onBack} />

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View
          style={{
            marginTop: 8,
            paddingBottom: 12,
            borderBottomWidth: 1,
            borderBottomColor: wallet.border,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <TextInput
              value={amountText}
              onChangeText={setAmountText}
              placeholder="0"
              placeholderTextColor={wallet.textDim}
              keyboardType="decimal-pad"
              accessibilityLabel="Monto en soles"
              style={{
                flex: 1,
                fontFamily: WALLET_FONT.bold,
                fontSize: WALLET_TYPE.amountInput,
                color: wallet.text,
                paddingVertical: 4,
                minWidth: 0,
                ...TABULAR,
              }}
            />
            <Text
              style={{
                fontFamily: WALLET_FONT.semibold,
                fontSize: WALLET_TYPE.body,
                color: wallet.textDim,
                marginLeft: 8,
              }}
            >
              PEN
            </Text>
            {amountText.trim() !== "" ? (
              <TouchableOpacity
                onPress={() => setAmountText("")}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityRole="button"
                accessibilityLabel="Borrar monto"
                style={{ marginLeft: 12, padding: 4 }}
              >
                <Text
                  style={{
                    fontFamily: WALLET_FONT.regular,
                    fontSize: 22,
                    color: wallet.textDim,
                    lineHeight: 24,
                  }}
                >
                  ×
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
          <Text
            style={{
              marginTop: 6,
              fontFamily: WALLET_FONT.regular,
              fontSize: WALLET_TYPE.caption,
              color: wallet.textDim,
            }}
          >
            {rangeHint}
          </Text>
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
            marginTop: 16,
            backgroundColor: wallet.surface,
            borderRadius: 16,
            paddingHorizontal: 16,
            paddingVertical: 14,
            flexDirection: "row",
            alignItems: "center",
            gap: 12,
            borderWidth: 1,
            borderColor: wallet.border,
          }}
        >
          <MercadoPagoMark height={32} />
          <Text
            style={{
              flex: 1,
              fontFamily: WALLET_FONT.semibold,
              fontSize: WALLET_TYPE.body,
              color: wallet.text,
            }}
          >
            Mercado Pago
          </Text>
        </View>
      </ScrollView>

      <View style={{ paddingHorizontal: 20, paddingBottom: 24, gap: 8 }}>
        {pendingOrderId !== null && (
          <TouchableOpacity
            onPress={() => void handleConfirmPayment()}
            disabled={submitting}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Confirmar pago"
            style={{
              height: 44,
              borderRadius: 14,
              borderWidth: 1.5,
              borderColor: wallet.ctaBg,
              backgroundColor: "#FFFFFF",
              alignItems: "center",
              justifyContent: "center",
              opacity: submitting ? 0.85 : 1,
            }}
          >
            <Text
              style={{
                fontFamily: WALLET_FONT.semibold,
                fontSize: WALLET_TYPE.caption,
                color: wallet.ctaBg,
              }}
            >
              Confirmar
            </Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          onPress={() => void handleRecargar()}
          disabled={submitting || !canPay}
          activeOpacity={0.9}
          accessibilityRole="button"
          accessibilityLabel="Recargar"
          style={{
            height: 52,
            borderRadius: 14,
            backgroundColor: wallet.ctaBg,
            alignItems: "center",
            justifyContent: "center",
            opacity: submitting || !canPay ? 0.5 : 1,
          }}
        >
          {submitting ? (
            <ActivityIndicator color={wallet.ctaText} />
          ) : (
            <Text
              style={{
                fontFamily: WALLET_FONT.semibold,
                fontSize: TYPE.button,
                color: wallet.ctaText,
              }}
            >
              Recargar
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}