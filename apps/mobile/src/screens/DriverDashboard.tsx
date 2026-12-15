import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  Modal,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useMutation, useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import type { Id } from "@proyecto/backend/dataModel";
import { useAppMode } from "../contexts/AppModeContext";
import { useAndroidBackHandler } from "../hooks/useAndroidBackHandler";
import { useDriverLiveTracking } from "../hooks/useDriverLiveTracking";
import { useDriverOfferLocation } from "../hooks/useDriverOfferLocation";
import { isActiveServiceStatus } from "../lib/serviceStatus";
import { ChecklistRecojoScreen } from "./ChecklistRecojoScreen";
import { LiveTripMapModal } from "../components/LiveTripMapModal";
import { DriverTabBar, type DriverTab } from "../components/driver/DriverTabBar";
import { DriverServiceHome } from "../components/driver/DriverServiceHome";
import { DriverRequestsTab } from "../components/driver/DriverRequestsTab";
import { DriverIncomeTab, type WalletFlow } from "../components/driver/DriverIncomeTab";
import { DriverChatsTab, type ChatsSection } from "../components/driver/DriverChatsTab";
import { DriverProfileTab } from "../components/driver/DriverProfileTab";
import { DriverRadiusSheet } from "../components/driver/DriverRadiusSheet";
import { DriverSafetyCenterSheet } from "../components/driver/DriverSafetyCenterSheet";
import { RateServiceStars } from "../components/RateServiceStars";
import { TripSummaryModal } from "../components/TripSummaryModal";
import { useAppTheme } from "../contexts/ThemeContext";
import { hasDriverOrdersReady } from "../lib/driverPayoutReady";
import { DriverOrdersSheet } from "../components/driver/DriverOrdersSheet";
import { DriverOrdersUnavailableBar } from "../components/driver/DriverOrdersUnavailableBar";
import { DriverSafeTopProvider } from "../components/driver/DriverShellInset";
import { HERCOM_COLORS, MOBILITY, POPPINS } from "../constants/theme";
import { MobilityCtaButton } from "../components/MobilityCtaButton";
import { shouldOpenDriverRatingPrompt } from "../lib/driverRatingPrompt";
import {
  TRIP_PAYMENT_OPTIONS,
  type TripPaymentMethod,
} from "../lib/tripPaymentMethods";

export function DriverDashboard() {
  const { userName } = useAppMode();
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();
  const me = useQuery(api.users.getMe);
  const driver = useQuery(api.drivers.getMyDriverProfile);
  const hasDriver = driver !== undefined && driver !== null;

  const [tab, setTab] = useState<DriverTab>("servicio");
  const [moneyDayKey, setMoneyDayKey] = useState<string | null>(null);
  const [walletFlow, setWalletFlow] = useState<WalletFlow>("balance");
  const [chatsSection, setChatsSection] = useState<ChatsSection>("viajes");
  const [profileSection, setProfileSection] = useState<"menu" | "datos">("menu");
  const [radiusOpen, setRadiusOpen] = useState(false);
  const [ordersPrompt, setOrdersPrompt] = useState(false);
  const [safetyOpen, setSafetyOpen] = useState(false);
  const [checklistServiceId, setChecklistServiceId] =
    useState<Id<"services"> | null>(null);
  const [liveMapServiceId, setLiveMapServiceId] =
    useState<Id<"services"> | null>(null);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [rateClientServiceId, setRateClientServiceId] =
    useState<Id<"services"> | null>(null);
  const [driverRatingSubmitting, setDriverRatingSubmitting] = useState(false);
  const [driverRatingError, setDriverRatingError] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<TripPaymentMethod | null>(null);
  const [clientRatingScore, setClientRatingScore] = useState(0);
  const [clientRatingComment, setClientRatingComment] = useState("");
  const [summaryServiceId, setSummaryServiceId] =
    useState<Id<"services"> | null>(null);

  const rateClientAsDriver = useMutation(api.serviceRatings.rateClientAsDriver);
  const pendingRating = useQuery(
    api.serviceRatings.pendingForMe,
    hasDriver ? {} : "skip",
  );
  const ratedDriverServiceIds = useRef(new Set<string>());

  useEffect(() => {
    const serviceId = pendingRating?.driverServiceId;
    if (
      !shouldOpenDriverRatingPrompt({
        pendingServiceId: serviceId,
        modalOpen: rateClientServiceId !== null,
        summaryOpen: summaryServiceId !== null,
        dismissedIds: ratedDriverServiceIds.current,
      })
    ) {
      return;
    }
    setRateClientServiceId(serviceId ?? null);
  }, [pendingRating?.driverServiceId, rateClientServiceId, summaryServiceId]);

  const dismissDriverRating = () => {
    if (rateClientServiceId !== null) {
      ratedDriverServiceIds.current.add(rateClientServiceId);
    }
    setRateClientServiceId(null);
    setDriverRatingSubmitting(false);
  };

  useEffect(() => {
    if (rateClientServiceId === null) {
      return;
    }
    setPaymentMethod(null);
    setClientRatingScore(0);
    setClientRatingComment("");
    setDriverRatingError(null);
  }, [rateClientServiceId]);

  const wallet = useQuery(api.driverWallets.getMine, hasDriver ? {} : "skip");
  const services = useQuery(api.services.listForDriver, hasDriver ? {} : "skip");
  const radius = useQuery(api.drivers.getMyOfferRadius, hasDriver ? {} : "skip");
  const myPendingOffers = useQuery(
    api.serviceOffers.listMinePending,
    hasDriver ? {} : "skip",
  );
  const notifications = useQuery(
    api.notifications.listMine,
    hasDriver ? { limit: 30 } : "skip",
  );
  const supportUnread = useQuery(api.support.getMyUnreadCount) ?? 0;

  const activeServices = (services ?? []).filter((service) =>
    isActiveServiceStatus(service.status),
  );
  const hasActiveService = activeServices.length > 0;
  const isAvailable = driver?.status === "available";

  const locationEnabled =
    isAvailable && !hasActiveService && (tab === "servicio" || tab === "lista");
  const {
    coords: offerCoords,
    error: offerLocationError,
    loading: offerLocationLoading,
    refresh: refreshOfferLocation,
  } = useDriverOfferLocation(locationEnabled);

  const openOffersPayload = useQuery(
    api.services.listOpenForOffers,
    !hasDriver || !isAvailable || hasActiveService
      ? "skip"
      : offerCoords !== null
        ? { driverLat: offerCoords.lat, driverLng: offerCoords.lng }
        : {},
  );
  const openServices = openOffersPayload?.services ?? [];
  const radiusKm = radius?.radiusKm ?? openOffersPayload?.maxDistanceKm ?? 30;

  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", () => setKeyboardVisible(true));
    const hide = Keyboard.addListener("keyboardDidHide", () => setKeyboardVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const goToTab = useCallback((next: DriverTab) => {
    setTab(next);
    if (next !== "ingresos") {
      setWalletFlow("balance");
      setMoneyDayKey(null);
    }
    if (next !== "perfil") {
      setProfileSection("menu");
    }
  }, []);

  const goToTopUp = useCallback(() => {
    setTab("ingresos");
    setMoneyDayKey(null);
    setWalletFlow("topup");
  }, []);

  const goToPayout = useCallback(() => {
    setTab("perfil");
    setProfileSection("datos");
  }, []);

  const handleAndroidBack = useCallback(() => {
    if (ordersPrompt) {
      setOrdersPrompt(false);
      return true;
    }
    if (liveMapServiceId !== null) {
      setLiveMapServiceId(null);
      return true;
    }
    if (checklistServiceId !== null) {
      setChecklistServiceId(null);
      return true;
    }
    if (tab === "ingresos" && walletFlow === "topup") {
      setWalletFlow("balance");
      return true;
    }
    if (tab === "ingresos" && moneyDayKey !== null) {
      setMoneyDayKey(null);
      return true;
    }
    if (tab === "perfil" && profileSection === "datos") {
      setProfileSection("menu");
      return true;
    }
    if (tab !== "servicio") {
      goToTab("servicio");
      return true;
    }
    return false;
  }, [
    liveMapServiceId,
    checklistServiceId,
    tab,
    walletFlow,
    moneyDayKey,
    ordersPrompt,
    profileSection,
    goToTab,
  ]);

  useAndroidBackHandler(handleAndroidBack);
  useDriverLiveTracking(services);

  if (driver === undefined) {
    return (
      <View
        className="flex-1 items-center justify-center"
        style={{ backgroundColor: colors.base }}
      >
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  if (driver === null) {
    return null;
  }

  if (checklistServiceId !== null) {
    return (
      <ChecklistRecojoScreen
        serviceId={checklistServiceId}
        onBack={() => setChecklistServiceId(null)}
      />
    );
  }

  const payoutReady = hasDriverOrdersReady(driver);
  const walletBalance = wallet?.balance ?? 0;
  const unreadNotifications = (notifications ?? []).filter(
    (notification) => notification.readAt === undefined,
  ).length;
  const myOfferByService: Record<string, number> = Object.fromEntries(
    (myPendingOffers ?? []).map((offer) => [offer.serviceId, offer.offeredPrice]),
  );
  const fallbackCenter =
    activeServices[0] !== undefined
      ? { lat: activeServices[0].origin.lat, lng: activeServices[0].origin.lng }
      : (offerCoords ?? undefined);

  let content;
  switch (tab) {
    case "servicio":
      content = (
        <DriverServiceHome
          status={driver.status}
          walletBalance={walletBalance}
          radiusKm={radiusKm}
          nearbyCount={openOffersPayload === undefined ? null : openServices.length}
          coords={offerCoords}
          activeServices={activeServices}
          onOpenChecklist={setChecklistServiceId}
          onOpenLiveMap={setLiveMapServiceId}
          onTripFinished={(serviceId) => {
            setRateClientServiceId(serviceId);
            setDriverRatingError(null);
            setPaymentMethod(null);
            goToTab("ingresos");
          }}
          onOpenRadius={() => setRadiusOpen(true)}
          onOpenSafety={() => setSafetyOpen(true)}
          onGoToList={() => goToTab("lista")}
          onGoToEarnings={() => goToTab("ingresos")}
          connectBlocked={!payoutReady}
          onConnectBlocked={() => setOrdersPrompt(true)}
        />
      );
      break;
    case "lista":
      content = (
        <DriverRequestsTab
          isAvailable={isAvailable && !hasActiveService}
          openServices={openServices}
          loaded={openOffersPayload !== undefined}
          locationLoading={offerLocationLoading}
          locationError={offerLocationError}
          onRefreshLocation={() => void refreshOfferLocation()}
          myOfferByService={myOfferByService}
          walletBalance={walletBalance}
          onGoToTopUp={goToTopUp}
          onGoToPayout={goToPayout}
          hasPayoutMethod={payoutReady}
          offerCoords={offerCoords}
          onGoToService={() => goToTab("servicio")}
        />
      );
      break;
    case "ingresos":
      content = (
        <DriverIncomeTab
          walletFlow={walletFlow}
          onWalletFlowChange={setWalletFlow}
          dayKey={moneyDayKey}
          onDayChange={setMoneyDayKey}
          onOpenTrip={setSummaryServiceId}
        />
      );
      break;
    case "chats":
      content = (
        <DriverChatsTab
          section={chatsSection}
          onSectionChange={setChatsSection}
          notifications={notifications}
          unreadNotifications={unreadNotifications}
          services={services}
        />
      );
      break;
    case "perfil":
      content = (
        <DriverProfileTab
          driver={driver}
          userName={userName}
          avatarUrl={me?.selfieUrl}
          section={profileSection}
          onSectionChange={setProfileSection}
          onOpenSupport={() => {
            setChatsSection("soporte");
            goToTab("chats");
          }}
          onOpenEmergency={() => setSafetyOpen(true)}
        />
      );
      break;
  }

  return (
    <View className="flex-1" style={{ backgroundColor: colors.base }}>
      {!payoutReady ? (
        <View style={{ paddingTop: insets.top, backgroundColor: "#FFFFFF" }}>
          <DriverOrdersUnavailableBar onPress={goToPayout} />
        </View>
      ) : null}
      <DriverSafeTopProvider notchOwned={!payoutReady}>
        <View className="flex-1" style={{ overflow: "hidden" }}>
          {content}
        </View>
      </DriverSafeTopProvider>

      {!keyboardVisible && (
        <DriverTabBar
          active={tab}
          onChange={goToTab}
          badges={{
            lista: isAvailable && !hasActiveService ? openServices.length : 0,
            chats: unreadNotifications + supportUnread,
          }}
        />
      )}

      <DriverOrdersSheet
        visible={ordersPrompt}
        onClose={() => setOrdersPrompt(false)}
        onComplete={() => {
          setOrdersPrompt(false);
          goToPayout();
        }}
      />
      <DriverRadiusSheet visible={radiusOpen} onClose={() => setRadiusOpen(false)} />
      <DriverSafetyCenterSheet
        visible={safetyOpen}
        onClose={() => setSafetyOpen(false)}
        activeService={activeServices[0]}
        fallbackCenter={fallbackCenter}
        onShareTrip={() => {
          if (activeServices[0] !== undefined) {
            setLiveMapServiceId(activeServices[0]._id);
          }
        }}
        onOpenSupport={() => {
          setChatsSection("soporte");
          goToTab("chats");
        }}
      />
      <LiveTripMapModal
        visible={liveMapServiceId !== null}
        serviceId={liveMapServiceId ?? undefined}
        onClose={() => setLiveMapServiceId(null)}
        title="Compartir viaje"
      />

      <Modal
        visible={rateClientServiceId !== null}
        animationType="slide"
        onRequestClose={dismissDriverRating}
      >
        <SafeAreaView
          style={{ flex: 1, backgroundColor: HERCOM_COLORS.canvas }}
          edges={["top", "bottom", "left", "right"]}
        >
            <View
              style={{
                paddingHorizontal: 20,
                paddingTop: 8,
                flexDirection: "row",
                justifyContent: "flex-end",
              }}
            >
              <TouchableOpacity
                onPress={dismissDriverRating}
                accessibilityRole="button"
                accessibilityLabel="Omitir calificación"
                hitSlop={8}
                style={{ paddingVertical: 8, paddingHorizontal: 4 }}
              >
                <Text
                  style={{
                    fontFamily: POPPINS.semibold,
                    fontSize: 16,
                    color: HERCOM_COLORS.primary,
                  }}
                >
                  Omitir por ahora
                </Text>
              </TouchableOpacity>
            </View>
            <ScrollView
              style={{ flex: 1 }}
              contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: 16 }}
              keyboardShouldPersistTaps="handled"
              automaticallyAdjustKeyboardInsets
              showsVerticalScrollIndicator={false}
            >
              <Text
                style={{
                  fontFamily: POPPINS.bold,
                  fontSize: 28,
                  lineHeight: 34,
                  color: HERCOM_COLORS.text,
                  textAlign: "center",
                  marginBottom: 16,
                }}
              >
                Cierre del viaje
              </Text>

              <View
                style={{
                  backgroundColor: MOBILITY.surface,
                  borderRadius: MOBILITY.radius.card,
                  borderWidth: 1,
                  borderColor: MOBILITY.border,
                  padding: 16,
                  marginBottom: 12,
                }}
              >
                <Text
                  style={{
                    fontFamily: POPPINS.bold,
                    fontSize: 20,
                    lineHeight: 26,
                    color: MOBILITY.ink,
                    textAlign: "center",
                  }}
                >
                  ¿Cómo te pagó el cliente?
                </Text>
                <Text
                  style={{
                    marginTop: 6,
                    fontFamily: POPPINS.regular,
                    fontSize: 15,
                    lineHeight: 21,
                    color: MOBILITY.muted,
                    textAlign: "center",
                  }}
                >
                  Obligatorio para cerrar el servicio.
                </Text>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 14, justifyContent: "center" }}>
                  {TRIP_PAYMENT_OPTIONS.map((option) => {
                    const selected = paymentMethod === option.value;
                    return (
                      <TouchableOpacity
                        key={option.value}
                        onPress={() => setPaymentMethod(option.value)}
                        activeOpacity={0.8}
                        accessibilityRole="radio"
                        accessibilityState={{ selected }}
                        style={{
                          paddingHorizontal: 18,
                          paddingVertical: 10,
                          borderRadius: 999,
                          borderWidth: 1.5,
                          borderColor: selected ? HERCOM_COLORS.primary : MOBILITY.border,
                          backgroundColor: selected ? HERCOM_COLORS.primary : MOBILITY.well,
                        }}
                      >
                        <Text
                          style={{
                            fontFamily: POPPINS.semibold,
                            fontSize: 15,
                            color: selected ? HERCOM_COLORS.white : MOBILITY.ink,
                          }}
                        >
                          {option.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <RateServiceStars
                title="¿Cómo fue el cliente?"
                subtitle="Tu valoración ayuda a la comunidad."
                submitting={driverRatingSubmitting}
                error={null}
                hideSubmitButton
                score={clientRatingScore}
                onScoreChange={setClientRatingScore}
                comment={clientRatingComment}
                onCommentChange={setClientRatingComment}
                onSubmit={() => {}}
              />
            </ScrollView>

            <View
              style={{
                paddingHorizontal: 20,
                paddingTop: 14,
                paddingBottom: Math.max(insets.bottom, 16),
                borderTopWidth: 1,
                borderTopColor: MOBILITY.border,
                backgroundColor: MOBILITY.canvas,
                shadowColor: "#0B0B0C",
                shadowOffset: { width: 0, height: -4 },
                shadowOpacity: 0.08,
                shadowRadius: 12,
                elevation: 8,
              }}
            >
              {driverRatingError !== null ? (
                <Text
                  style={{
                    marginBottom: 8,
                    fontFamily: POPPINS.medium,
                    fontSize: 14,
                    lineHeight: 20,
                    color: HERCOM_COLORS.danger,
                    textAlign: "center",
                  }}
                >
                  {driverRatingError}
                </Text>
              ) : null}
              {paymentMethod === null ? (
                <Text
                  style={{
                    marginBottom: 8,
                    fontFamily: POPPINS.medium,
                    fontSize: 14,
                    lineHeight: 20,
                    color: MOBILITY.muted,
                    textAlign: "center",
                  }}
                >
                  Elige cómo te pagó el cliente.
                </Text>
              ) : clientRatingScore < 1 ? (
                <Text
                  style={{
                    marginBottom: 8,
                    fontFamily: POPPINS.medium,
                    fontSize: 14,
                    lineHeight: 20,
                    color: MOBILITY.muted,
                    textAlign: "center",
                  }}
                >
                  Toca las estrellas para calificar al cliente.
                </Text>
              ) : null}
              <MobilityCtaButton
                label={driverRatingSubmitting ? "Enviando…" : "Enviar y cerrar servicio"}
                onPress={() => {
                  if (rateClientServiceId === null) {
                    return;
                  }
                  if (paymentMethod === null) {
                    setDriverRatingError("Indica cómo te pagó el cliente.");
                    return;
                  }
                  if (clientRatingScore < 1) {
                    setDriverRatingError("Selecciona una calificación con estrellas.");
                    return;
                  }
                  const ratedServiceId = rateClientServiceId;
                  const trimmedComment = clientRatingComment.trim();
                  setDriverRatingSubmitting(true);
                  setDriverRatingError(null);
                  void rateClientAsDriver({
                    serviceId: ratedServiceId,
                    score: clientRatingScore,
                    paymentMethod,
                    ...(trimmedComment !== "" ? { comment: trimmedComment } : {}),
                  })
                    .then(() => {
                      ratedDriverServiceIds.current.add(ratedServiceId);
                      setRateClientServiceId(null);
                      setPaymentMethod(null);
                      setSummaryServiceId(ratedServiceId);
                    })
                    .catch((error) => {
                      setDriverRatingError(
                        error instanceof Error
                          ? error.message
                          : "No se pudo enviar la valoración.",
                      );
                    })
                    .finally(() => setDriverRatingSubmitting(false));
                }}
                loading={driverRatingSubmitting}
                disabled={driverRatingSubmitting}
              />
              <TouchableOpacity
                onPress={dismissDriverRating}
                accessibilityRole="button"
                accessibilityLabel="Cerrar sin calificar"
                style={{ marginTop: 12, paddingVertical: 10, alignItems: "center" }}
              >
                <Text
                  style={{
                    fontFamily: POPPINS.semibold,
                    fontSize: 16,
                    color: HERCOM_COLORS.text,
                  }}
                >
                  Cerrar sin calificar
                </Text>
              </TouchableOpacity>
            </View>
        </SafeAreaView>
      </Modal>

      <TripSummaryModal
        serviceId={summaryServiceId}
        onClose={() => setSummaryServiceId(null)}
      />
    </View>
  );
}
