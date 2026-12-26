import {
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  AppState,
  Dimensions,
  Easing,
  Image,
  Keyboard,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import MapView, {
  Marker,
  PROVIDER_GOOGLE,
  type Region,
} from "react-native-maps";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useMutation, useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import type { Doc, Id } from "@proyecto/backend/dataModel";
import { getAdminServiceStatusLabel } from "@proyecto/backend/serviceClosure";
import { AddressAutocomplete } from "../components/AddressAutocomplete";
import {
  AdvancePayoutModal,
  type DriverProfileDetails,
} from "../components/AdvancePayoutModal";
import { DriverOfferModal, type DriverOfferInfo } from "../components/DriverOfferModal";
import {
  DiscountedPrice,
  DiscountTag,
  discountTitle,
  quoteOffer,
} from "../components/FirstTripsFare";
import { EditTripLocationsModal } from "../components/EditTripLocationsModal";
import { PickupReviewModal } from "../components/PickupReviewModal";
import { TripChatSheet } from "../components/TripChatSheet";
import { TripCallRoundAction } from "../components/TripCallRoundAction";
import { useTripCall } from "../components/TripCallHost";
import { canPlaceTripCall, canUseTripChat } from "../lib/tripCallWindow";
import { ClientDriverArrivedView } from "../components/client/ClientDriverArrivedView";
import { ClientTabBar, type ClientTab } from "../components/client/ClientTabBar";
import { HelpFab } from "../components/HelpFab";
import { AdvanceDeadlineNotice } from "../components/AdvanceDeadlineNotice";
import { RateServiceStars } from "../components/RateServiceStars";
import { ClientFaqScreen } from "./ClientFaqScreen";
import { ClientHelpHubScreen } from "./ClientHelpHubScreen";
import { ClientSecurityScreen } from "./ClientSecurityScreen";
import { ClientSettingsScreen } from "./ClientSettingsScreen";
import { SupportChatScreen } from "./SupportChatScreen";
import { UiButton, UiCard, UiChip, UiEmpty } from "../components/ui";
import {
  ClientActiveTripSheet,
  FloatingCircleButton,
  LocationChip,
  MapScreenLayout,
  TripSecurityPin,
  MobilitySheet,
  MobilityHeader,
} from "../components/mobility";
import {
  TacticalInput,
  TacticalLabel,
  TacticalStatus,
  TacticalText,
} from "../components/tactical";
import { LiveTripMapModal } from "../components/LiveTripMapModal";
import { TripSummaryModal } from "../components/TripSummaryModal";
import { RoundAction } from "../components/driver/driverUi";
import { DrawerIcon } from "../components/DrawerIcons";
import {
  HomeRequestSheet,
  type HomeSavedPlace,
} from "../components/request/HomeRequestSheet";
import { LocationAccessPrompt } from "../components/request/LocationAccessPrompt";
import { PinPickerScreen } from "../components/request/PinPickerScreen";
import { ServiceSchedulePicker } from "../components/request/ServiceSchedulePicker";
import { UserLocationDot } from "../components/request/UserLocationDot";
import { CloseGlyph } from "../components/request/RouteIcons";
import {
  clampScheduledPickupAt,
  formatScheduledPickup,
} from "../lib/scheduledPickup";
import {
  isNightRateAt,
  quoteServiceListPrice,
  type NightRateConfig,
} from "@proyecto/backend/nightRate";
import {
  addressDraftFromText,
  addressDraftFromPinResult,
  destinationDraftHasRegion,
  destinationDraftNeedsRegion,
  originDraftNeedsRegion,
  addressDraftFromPlace,
  createEmptyAddressDraft,
  toServiceLocation,
  type AddressDraft,
} from "../lib/addressDraft";
import {
  clearClientRequestDraft,
  loadClientRequestDraft,
  peekClientRequestDraft,
  saveClientRequestDraft,
} from "../lib/clientRequestDraft";
import { toPeopleAddress } from "../lib/googleGeocoding";
import {
  placeIsInsideOperation,
  type SelectedPlace,
} from "../lib/googlePlaces";
import { OUTSIDE_OPERATION_MESSAGE } from "@proyecto/backend/limaZones";
import {
  applyPickupLocationResult,
  detectPickupLocation,
  ensureLocationAccess,
  getLocationAccessStatus,
  openDeviceLocationSettings,
  readPickupCoordinates,
  resolvePickupAddress,
  reverseGeocodePoint,
  type PickupLocationResult,
} from "../lib/pickupLocation";
import {
  recentDestinationsFromServices,
  splitPlaceLabel,
} from "../lib/recentDestinations";
import { canShareLiveTrip, isActiveServiceStatus } from "../lib/serviceStatus";
import { ExtendTripPanel } from "../components/ExtendTripPanel";
import { ServiceScheduleNotice } from "../components/ServiceScheduleNotice";
import { canClientExtendTrip } from "../lib/tripExtension";
import { formatServiceStopsLabel } from "../lib/wazeNavigation";
import { HERCOM_COLORS, LIGHT_COLORS, MOBILITY, MONO, POPPINS } from "../constants/theme";
import { useAndroidBackHandler } from "../hooks/useAndroidBackHandler";
import { convexErrorMessage } from "../lib/convexErrorMessage";
import { endExclusive, tryBeginExclusive } from "../lib/exclusiveAction";
import { type TripPaymentMethod } from "../lib/tripPaymentMethods";
import { TripPaymentMethodPicker } from "../components/TripPaymentMethodPicker";
import { clientAdvanceAmount, clientBalanceDue } from "../lib/clientServiceMoney";
import * as Location from "expo-location";

const DEFAULT_HOURLY_SERVICE_RATE = 40;
const DEFAULT_MIN_SERVICE_HOURS = 2;
const DEFAULT_COUNTRY_CODE = "PE";
const SERVICE_HOUR_OPTIONS = [2, 3, 4, 5, 6, 8] as const;
const LIMA_REGION = {
  latitude: -12.0464,
  longitude: -77.0428,
  latitudeDelta: 0.045,
  longitudeDelta: 0.045,
};

const HOME_MAP_DELTA = 0.04;

/** Una línea, 16 px. El input táctico por defecto usa 21 px y se ve tosco. */
const confirmFieldStyle = {
  height: 48,
  paddingVertical: 10,
  fontSize: 16,
  lineHeight: 22,
};

function mapRegionForCenter(
  coords: { lat: number; lng: number },
  delta = HOME_MAP_DELTA,
): Region {
  return {
    latitude: coords.lat,
    longitude: coords.lng,
    latitudeDelta: delta,
    longitudeDelta: delta,
  };
}

function draftRouteNeedsConfirm(draft: {
  origin: string;
  originLat: number | null;
  originLng: number | null;
  department: string;
  province: string;
  district: string;
  destination: AddressDraft;
  extraDestinations: AddressDraft[];
}): boolean {
  if (
    originDraftNeedsRegion(draft) ||
    destinationDraftNeedsRegion(draft.destination) ||
    draft.extraDestinations.some((stop) => destinationDraftNeedsRegion(stop))
  ) {
    return true;
  }
  if (
    draft.department.trim() !== "" &&
    draft.province.trim() !== "" &&
    !placeIsInsideOperation({
      department: draft.department,
      province: draft.province,
      district: draft.district,
    })
  ) {
    return true;
  }
  if (
    destinationDraftHasRegion(draft.destination) &&
    !placeIsInsideOperation(draft.destination)
  ) {
    return true;
  }
  return draft.extraDestinations.some(
    (stop) => destinationDraftHasRegion(stop) && !placeIsInsideOperation(stop),
  );
}

function MapPositionLoadingOverlay({ visible }: { visible: boolean }) {
  if (!visible) {
    return null;
  }
  return (
    <View
      className="absolute inset-0 z-[5] items-center justify-center"
      style={{ backgroundColor: HERCOM_COLORS.mapFallback }}
      pointerEvents="none"
    >
      <ActivityIndicator size="large" color={HERCOM_COLORS.primary} />
      <Text
        style={{
          marginTop: 12,
          fontFamily: POPPINS.medium,
          fontSize: 15,
          color: HERCOM_COLORS.text,
        }}
      >
        Estamos cargando
      </Text>
    </View>
  );
}

const STATUS_LABELS: Record<
  Exclude<Doc<"services">["status"], "cancelled" | "unattended">,
  string
> = {
  pending: "Pendiente",
  assigned: "Asignado",
  heading_to_pickup: "Yendo a recoger",
  arrived_pickup: "Chofer en punto de partida",
  in_progress: "En curso",
  arrived_destination: "Llegada al destino",
  en_route: "En camino",
  finished: "Finalizado",
};

function formatClientDateTime(timestamp: number): string {
  return new Intl.DateTimeFormat("es-PE", {
    timeZone: "America/Lima",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(timestamp));
}

function clientServiceStatusLabel(
  service: Doc<"services">,
): string {
  if (service.status === "cancelled" || service.status === "unattended") {
    return getAdminServiceStatusLabel(service);
  }
  return STATUS_LABELS[service.status];
}

const ROUTE_RAIL = 16;

function ClientRoutePoint({
  color,
  label,
  address,
  changed = false,
  connected = false,
}: {
  color: string;
  label: string;
  address: string;
  changed?: boolean;
  /** Dibuja el conector hacia el siguiente punto, en el mismo eje del riel. */
  connected?: boolean;
}) {
  return (
    <View style={{ flexDirection: "row", alignItems: "stretch" }}>
      <View style={{ width: ROUTE_RAIL, alignItems: "center" }}>
        <View
          style={{
            width: 10,
            height: 10,
            borderRadius: 5,
            marginTop: 4,
            backgroundColor: color,
          }}
        />
        {connected ? (
          <View
            style={{
              width: 1,
              flex: 1,
              marginTop: 4,
              backgroundColor: HERCOM_COLORS.border,
            }}
          />
        ) : null}
      </View>
      <View style={{ flex: 1, paddingLeft: 10, paddingBottom: connected ? 12 : 0 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Text style={{ fontFamily: POPPINS.medium, fontSize: 13, color: HERCOM_COLORS.textMuted }}>
            {label}
          </Text>
          {changed && (
            <View
              style={{
                borderRadius: 6,
                backgroundColor: HERCOM_COLORS.warningSoft,
                paddingHorizontal: 6,
                paddingVertical: 2,
              }}
            >
              <Text style={{ fontFamily: POPPINS.bold, fontSize: 11, color: HERCOM_COLORS.warning }}>
                CAMBIADO
              </Text>
            </View>
          )}
        </View>
        <Text
          style={{
            fontFamily: POPPINS.semibold,
            fontSize: 16,
            lineHeight: 22,
            color: HERCOM_COLORS.text,
          }}
        >
          {address}
        </Text>
      </View>
    </View>
  );
}

function ClientRouteTimeline({
  points,
}: {
  points: { label: string; address: string; changed?: boolean }[];
}) {
  return (
    <View>
      {points.map((point, index) => (
        <ClientRoutePoint
          key={`${point.label}-${index}`}
          color={index === 0 ? HERCOM_COLORS.success : HERCOM_COLORS.primary}
          label={point.label}
          address={point.address}
          changed={point.changed === true}
          connected={index < points.length - 1}
        />
      ))}
    </View>
  );
}

function AdvanceStep({
  title,
  connected,
  done,
  children,
}: {
  title: string;
  connected: boolean;
  done: boolean;
  children: ReactNode;
}) {
  return (
    <View style={{ flexDirection: "row", alignItems: "stretch" }}>
      <View style={{ width: ROUTE_RAIL, alignItems: "center" }}>
        <View
          style={{
            width: 10,
            height: 10,
            borderRadius: 5,
            marginTop: 4,
            backgroundColor: done ? HERCOM_COLORS.success : HERCOM_COLORS.primary,
          }}
        />
        {connected ? (
          <View
            style={{
              width: 1,
              flex: 1,
              marginTop: 4,
              backgroundColor: HERCOM_COLORS.border,
            }}
          />
        ) : null}
      </View>
      <View style={{ flex: 1, paddingLeft: 10, paddingBottom: connected ? 16 : 0 }}>
        <Text
          style={{
            fontFamily: POPPINS.medium,
            fontSize: 13,
            lineHeight: 18,
            color: HERCOM_COLORS.textMuted,
          }}
        >
          {title}
        </Text>
        {children}
      </View>
    </View>
  );
}

function formatDriverDistance(km: number | null | undefined): string | null {
  if (km === null || !Number.isFinite(km) || km < 0) {
    return null;
  }
  if (km < 1) {
    return `A ${Math.max(50, Math.round((km * 1000) / 50) * 50)} m de ti`;
  }
  return `A ${km.toFixed(1)} km de ti`;
}

function ClientServiceCard({
  service,
  embedInTripSheet = false,
  userLocation = null,
}: {
  service: Doc<"services"> & {
    driverName?: string;
    driverPhotoUrl?: string | null;
    driverAboutMe?: string;
    driverPhone?: string;
    clientRating?: number;
  };
  /** Oculta bloques ya mostrados en ClientActiveTripSheet. */
  embedInTripSheet?: boolean;
  userLocation?: { lat: number; lng: number } | null;
}) {
  const cancelService = useMutation(api.services.cancelService);
  const confirmAdvanceSent = useMutation(api.services.confirmAdvanceSent);
  const updateAdvanceSent = useMutation(api.services.updateAdvanceSent);
  const acceptOffer = useMutation(api.serviceOffers.acceptOffer);
  const updateTripLocations = useMutation(api.services.updateTripLocations);
  const rateService = useMutation(api.serviceRatings.rateService);
  const offers = useQuery(
    api.serviceOffers.listForServiceAsClient,
    service.status === "pending" ? { serviceId: service._id } : "skip",
  );
  const balancePayment = useQuery(
    api.payments.getForMyService,
    service.status === "finished" ? { serviceId: service._id } : "skip",
  );
  const driverPayout = useQuery(
    api.drivers.getPayoutForClientService,
    service.driverId !== undefined ? { serviceId: service._id } : "skip",
  );
  const [cancelling, setCancelling] = useState(false);
  const [acceptingOfferId, setAcceptingOfferId] = useState<string | null>(null);
  const acceptLockRef = useRef(false);
  const [offerError, setOfferError] = useState<string | null>(null);
  const [selectedOffer, setSelectedOffer] = useState<DriverOfferInfo | null>(null);
  const [payoutOpen, setPayoutOpen] = useState(false);
  const [offerProfile, setOfferProfile] = useState<DriverProfileDetails | null>(null);
  const [editRouteOpen, setEditRouteOpen] = useState(false);
  const [pickupReviewOpen, setPickupReviewOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const markServiceChatRead = useMutation(api.notifications.markServiceChatRead);
  const { startCall } = useTripCall();
  const [savingRoute, setSavingRoute] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [ratingError, setRatingError] = useState<string | null>(null);
  const [ratingSubmitting, setRatingSubmitting] = useState(false);
  const [liveMapOpen, setLiveMapOpen] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [advanceMethod, setAdvanceMethod] = useState<TripPaymentMethod | null>(null);
  const [advanceSending, setAdvanceSending] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [editingAdvance, setEditingAdvance] = useState(false);

  const agreedPrice = service.offeredPrice ?? service.totalPrice;
  const agreedFare =
    service.offeredPrice !== undefined
      ? quoteOffer(service.offeredPrice, service.discountRate)
      : null;
  const advanceAmount = clientAdvanceAmount(service);
  const advanceSent = service.advanceSentAt !== undefined;
  const advanceConfirmed = service.advanceConfirmedAt !== undefined;
  const balanceDue = clientBalanceDue(service);
  const balanceReceived = balancePayment?.driverReceivedAt !== undefined;
  const atDestination = service.status === "arrived_destination";
  const canChat =
    service.driverId !== undefined && canUseTripChat(service.status);
  const canShareTrip = canShareLiveTrip(service.status) && !atDestination;
  const canCall = canChat && canPlaceTripCall(service.status);

  useEffect(() => {
    if (!canChat) {
      setChatOpen(false);
    }
  }, [canChat]);

  useEffect(() => {
    if (!chatOpen) {
      return;
    }
    void markServiceChatRead({ serviceId: service._id });
  }, [chatOpen, markServiceChatRead, service._id]);

  const canCancel =
    (service.status === "pending" && service.driverId === undefined) ||
    (service.status === "assigned" && !advanceSent);
  const canEditRoute = service.status === "assigned" && !advanceSent;

  async function handleCancel() {
    setCancelling(true);
    try {
      await cancelService({ serviceId: service._id });
    } catch (error) {
      Alert.alert(
        "No se pudo cancelar",
        convexErrorMessage(error, "Inténtalo de nuevo."),
      );
    } finally {
      setCancelling(false);
    }
  }

  async function handleAcceptOffer() {
    if (selectedOffer === null) return;
    if (!tryBeginExclusive(acceptLockRef)) {
      return;
    }
    const liveOffer = offers?.find((offer) => offer._id === selectedOffer._id);
    if (liveOffer !== undefined && liveOffer.canAccept === false) {
      setOfferError(
        liveOffer.unavailableReason ?? "El chofer ya no está disponible.",
      );
      setSelectedOffer(null);
      endExclusive(acceptLockRef);
      return;
    }
    setAcceptingOfferId(selectedOffer._id);
    setOfferError(null);
    try {
      await acceptOffer({
        serviceId: service._id,
        offerId: selectedOffer._id,
      });
      setSelectedOffer(null);
    } catch (error) {
      setOfferError(
        convexErrorMessage(error, "No se pudo aceptar la oferta."),
      );
    } finally {
      setAcceptingOfferId(null);
      endExclusive(acceptLockRef);
    }
  }

  const content = (
    <>
      {!embedInTripSheet && (
        <>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
              marginBottom: 12,
            }}
          >
            <View
              style={{
                flex: 1,
                minWidth: 0,
                flexDirection: "row",
                flexWrap: "wrap",
                alignItems: "center",
                gap: 8,
              }}
            >
              <View
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderRadius: 999,
                  backgroundColor: HERCOM_COLORS.surfaceMuted,
                }}
              >
                <Text
                  style={{
                    fontFamily: POPPINS.semibold,
                    fontSize: 13,
                    lineHeight: 18,
                    color: HERCOM_COLORS.text,
                  }}
                >
                  {clientServiceStatusLabel(service)}
                </Text>
              </View>
              {service.serviceType === "premium" ? (
                <View
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: 999,
                    backgroundColor: "#EDE9FE",
                  }}
                >
                  <Text
                    style={{
                      fontFamily: POPPINS.semibold,
                      fontSize: 13,
                      lineHeight: 18,
                      color: "#5B21B6",
                    }}
                  >
                    Premium
                  </Text>
                </View>
              ) : null}
            </View>
            {agreedFare?.discounted === true ? (
              <View style={{ flexShrink: 0, maxWidth: "50%" }}>
                <DiscountedPrice
                  price={agreedFare.clientPays}
                  original={agreedFare.offer}
                  size={16}
                />
              </View>
            ) : service.offeredPrice !== undefined ? (
              <Text
                style={{
                  flexShrink: 0,
                  maxWidth: "46%",
                  textAlign: "right",
                  fontFamily: POPPINS.semibold,
                  fontSize: 15,
                  lineHeight: 20,
                  color: HERCOM_COLORS.text,
                }}
              >
                {`S/${agreedPrice.toFixed(2)}`}
              </Text>
            ) : null}
          </View>
          {(service.discountRate ?? 0) > 0 ? (
            <View className="mb-1">
              <DiscountTag rate={service.discountRate ?? 0} label={discountTitle(service)} />
            </View>
          ) : service.offeredPrice !== undefined ? (
            <TacticalText size={12} className="mb-1">
              {`Tarifa acordada: S/${service.offeredPrice.toFixed(2)}`}
            </TacticalText>
          ) : null}
          {service.driverName !== undefined ? (
            <View className="mb-1 flex-row items-center" style={{ gap: 8 }}>
              <TouchableOpacity
                onPress={() => setPayoutOpen(true)}
                accessibilityRole="button"
                accessibilityLabel={`Foto de ${service.driverName}`}
              >
                {service.driverPhotoUrl !== undefined &&
                service.driverPhotoUrl !== null &&
                service.driverPhotoUrl !== "" ? (
                  <Image
                    source={{ uri: service.driverPhotoUrl }}
                    style={{ width: 36, height: 36, borderRadius: 18 }}
                  />
                ) : (
                  <View
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 18,
                      backgroundColor: HERCOM_COLORS.surfaceMuted,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Text style={{ fontFamily: POPPINS.bold, fontSize: 14, color: HERCOM_COLORS.text }}>
                      {service.driverName.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
              <View style={{ flex: 1 }}>
                <TacticalText size={12} tone="text">
                  {`Chofer: ${service.driverName}`}
                </TacticalText>
                {(driverPayout?.phone ?? service.driverPhone ?? "").trim() !== "" ? (
                  <Text
                    selectable
                    style={{
                      fontFamily: POPPINS.semibold,
                      fontSize: 14,
                      lineHeight: 18,
                      color: HERCOM_COLORS.text,
                    }}
                  >
                    {(driverPayout?.phone ?? service.driverPhone ?? "").trim()}
                  </Text>
                ) : null}
              </View>
            </View>
          ) : null}
        </>
      )}
      {!embedInTripSheet && service.promotionName !== undefined && (
        <TacticalLabel className="mb-1">
          {`Promo: ${service.promotionName}`}
        </TacticalLabel>
      )}
      {!embedInTripSheet && service.scheduledPickupAt !== undefined ? (
        <View
          style={{
            marginTop: 16,
            paddingTop: 16,
            borderTopWidth: 1,
            borderTopColor: HERCOM_COLORS.border,
          }}
        >
          <ServiceScheduleNotice
            audience="client"
            plain
            scheduledPickupAt={service.scheduledPickupAt}
            nightRate={false}
          />
        </View>
      ) : null}
      <View style={{ marginTop: embedInTripSheet ? 8 : 16 }}>
        <ClientRouteTimeline
          points={[
            {
              label: "Recojo",
              address: toPeopleAddress(service.origin.address),
              changed: service.originChangedAt !== undefined,
            },
            {
              label: "Destino",
              address: formatServiceStopsLabel(
                {
                  ...service.destination,
                  address: toPeopleAddress(service.destination.address),
                },
                service.extraDestinations?.map((stop) => ({
                  ...stop,
                  address: toPeopleAddress(stop.address),
                })),
              ),
            },
          ]}
        />
      </View>
      {canEditRoute ? (
        <TouchableOpacity
          onPress={() => {
            setRouteError(null);
            setEditRouteOpen(true);
          }}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="Editar ruta"
          style={{
            marginTop: 10,
            minHeight: 44,
            borderRadius: MOBILITY.radius.control,
            borderWidth: 1.5,
            borderColor: HERCOM_COLORS.primary,
            backgroundColor: HERCOM_COLORS.surface,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text
            style={{
              fontFamily: POPPINS.semibold,
              fontSize: 15,
              color: HERCOM_COLORS.primary,
            }}
          >
            Editar ruta
          </Text>
        </TouchableOpacity>
      ) : null}
      {embedInTripSheet && canChat ? (
        <View style={{ marginTop: 8, gap: 8 }}>
          <TouchableOpacity
            onPress={() => setChatOpen(true)}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Abrir chat del viaje"
            style={{
              minHeight: 44,
              borderRadius: 16,
              borderWidth: 1.5,
              borderColor: HERCOM_COLORS.primary,
              backgroundColor: HERCOM_COLORS.surface,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
            }}
          >
            <DrawerIcon name="chat" color={HERCOM_COLORS.primary} size={18} />
            <Text style={{ fontFamily: POPPINS.semibold, fontSize: 15, color: HERCOM_COLORS.primary }}>
              Chat
            </Text>
          </TouchableOpacity>
          {canCall ? (
            <TouchableOpacity
              onPress={() => void startCall(service._id)}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Llamar por internet"
              style={{
                minHeight: 44,
                borderRadius: 16,
                backgroundColor: HERCOM_COLORS.primary,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
              }}
            >
              <DrawerIcon name="phone" color={HERCOM_COLORS.white} size={18} />
              <Text style={{ fontFamily: POPPINS.semibold, fontSize: 15, color: HERCOM_COLORS.white }}>
                Llamar
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}
      {embedInTripSheet && service.promotionName !== undefined && (
        <TacticalLabel className="mt-3">
          {`Promo: ${service.promotionName}`}
        </TacticalLabel>
      )}
      {embedInTripSheet &&
      (service.scheduledPickupAt !== undefined ||
        service.arrivedPickupAt !== undefined ||
        service.arrivedDestinationAt !== undefined ||
        (service.passengerName !== undefined && service.passengerName.trim() !== "")) ? (
        <View
          style={{
            marginTop: 12,
            backgroundColor: HERCOM_COLORS.surface,
            borderRadius: 20,
            borderWidth: 1,
            borderColor: HERCOM_COLORS.border,
            paddingVertical: 4,
            paddingHorizontal: 12,
          }}
        >
          {service.scheduledPickupAt !== undefined ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 }}>
              <View
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 10,
                  backgroundColor: HERCOM_COLORS.primarySoft,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <DrawerIcon name="clock" color={HERCOM_COLORS.primary} size={16} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: POPPINS.medium, fontSize: 12, lineHeight: 16, color: HERCOM_COLORS.textMuted }}>
                  Inicio solicitado del servicio
                </Text>
                <Text style={{ fontFamily: POPPINS.semibold, fontSize: 15, lineHeight: 20, color: HERCOM_COLORS.text }}>
                  {formatScheduledPickup(service.scheduledPickupAt)}
                </Text>
              </View>
            </View>
          ) : null}
          {service.arrivedPickupAt !== undefined ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 }}>
              <View
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 10,
                  backgroundColor: HERCOM_COLORS.primarySoft,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <DrawerIcon name="clock" color={HERCOM_COLORS.primary} size={16} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: POPPINS.medium, fontSize: 12, lineHeight: 16, color: HERCOM_COLORS.textMuted }}>
                  Llegó el chofer
                </Text>
                <Text style={{ fontFamily: POPPINS.semibold, fontSize: 15, lineHeight: 20, color: HERCOM_COLORS.text }}>
                  {formatClientDateTime(service.arrivedPickupAt)}
                </Text>
              </View>
            </View>
          ) : null}
          {service.arrivedDestinationAt !== undefined ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 }}>
              <View
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 10,
                  backgroundColor: HERCOM_COLORS.primarySoft,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <DrawerIcon name="mapPin" color={HERCOM_COLORS.primary} size={16} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: POPPINS.medium, fontSize: 12, lineHeight: 16, color: HERCOM_COLORS.textMuted }}>
                  Llegada al destino
                </Text>
                <Text style={{ fontFamily: POPPINS.semibold, fontSize: 15, lineHeight: 20, color: HERCOM_COLORS.text }}>
                  {formatClientDateTime(service.arrivedDestinationAt)}
                </Text>
              </View>
            </View>
          ) : null}
          {service.passengerName !== undefined && service.passengerName.trim() !== "" ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 }}>
              <View
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 10,
                  backgroundColor: HERCOM_COLORS.primarySoft,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <DrawerIcon name="user" color={HERCOM_COLORS.primary} size={16} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: POPPINS.medium, fontSize: 12, lineHeight: 16, color: HERCOM_COLORS.textMuted }}>
                  Pasajero
                </Text>
                <Text style={{ fontFamily: POPPINS.semibold, fontSize: 15, lineHeight: 20, color: HERCOM_COLORS.text }}>
                  {service.forSelf === false
                    ? `${service.passengerName}${
                        service.passengerPhone !== undefined ? ` · ${service.passengerPhone}` : ""
                      }`
                    : service.passengerName}
                </Text>
              </View>
            </View>
          ) : null}
        </View>
      ) : null}
      {!embedInTripSheet && service.passengerName !== undefined && service.passengerName.trim() !== "" && (
        <TacticalText size={13} className="mt-2">
          {service.forSelf === false
            ? `Para ${service.passengerName}${
                service.passengerPhone !== undefined ? ` · ${service.passengerPhone}` : ""
              }`
            : `Viaja ${service.passengerName}`}
        </TacticalText>
      )}
      {(canShareTrip || ((canChat || canCall) && !embedInTripSheet)) && (
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            justifyContent: "center",
            gap: 8,
            marginTop: embedInTripSheet ? 12 : 16,
            marginBottom: 4,
          }}
        >
          {canChat && !embedInTripSheet && (
            <RoundAction
              icon="chat"
              label="Chat"
              onPress={() => setChatOpen(true)}
            />
          )}
          {canCall && !embedInTripSheet && (
            <TripCallRoundAction serviceId={service._id} status={service.status} />
          )}
          {canShareTrip && (
            <RoundAction
              icon="share"
              label="Compartir"
              onPress={() => setLiveMapOpen(true)}
            />
          )}
        </View>
      )}
      {atDestination ? (
        <View
          style={{
            marginTop: 16,
            backgroundColor: HERCOM_COLORS.surface,
            borderRadius: MOBILITY.radius.card,
            borderWidth: 1,
            borderColor: HERCOM_COLORS.border,
            paddingHorizontal: 16,
            paddingVertical: 14,
          }}
        >
          <Text style={{ fontFamily: POPPINS.medium, fontSize: 14, lineHeight: 20, color: HERCOM_COLORS.textMuted }}>
            Falta pagar
          </Text>
          <Text
            style={{
              marginTop: 2,
              fontFamily: POPPINS.bold,
              fontSize: 28,
              lineHeight: 34,
              color: HERCOM_COLORS.text,
              fontVariant: ["tabular-nums"],
            }}
          >
            {`S/${balanceDue.toFixed(2)}`}
          </Text>
          <Text style={{ marginTop: 2, fontFamily: POPPINS.regular, fontSize: 14, lineHeight: 20, color: HERCOM_COLORS.textMuted }}>
            El servicio menos el anticipo
          </Text>
        </View>
      ) : null}
      {canClientExtendTrip(service.status) && (
        <View className="mt-3">
          <ExtendTripPanel service={service} />
        </View>
      )}
      {service.status === "assigned" && service.offeredPrice !== undefined && (
        <View style={{ marginTop: 16 }}>
          <AdvanceStep title="Paga el anticipo" connected done={advanceSent}>
            <Text
              style={{
                marginTop: 2,
                fontFamily: POPPINS.regular,
                fontSize: 15,
                lineHeight: 21,
                color: HERCOM_COLORS.text,
              }}
            >
              {`25% de S/${service.totalPrice.toFixed(2)}`}
            </Text>
            <Text
              style={{
                marginTop: 2,
                fontFamily: POPPINS.bold,
                fontSize: 28,
                lineHeight: 34,
                color: HERCOM_COLORS.text,
                fontVariant: ["tabular-nums"],
              }}
            >
              {`S/${advanceAmount.toFixed(2)}`}
            </Text>
            {!advanceSent ? (
              <AdvanceDeadlineNotice assignedAt={service.assignedAt} />
            ) : null}
            <TouchableOpacity
              onPress={() => setPayoutOpen(true)}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Datos del chofer"
              style={{
                marginTop: 10,
                height: 48,
                borderRadius: MOBILITY.radius.control,
                borderWidth: 1.5,
                borderColor: HERCOM_COLORS.primary,
                backgroundColor: HERCOM_COLORS.surface,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                paddingHorizontal: 14,
              }}
            >
              <Text style={{ fontFamily: POPPINS.semibold, fontSize: 15, color: HERCOM_COLORS.primary }}>
                Datos del chofer
              </Text>
              <Ionicons name="chevron-forward" size={18} color={HERCOM_COLORS.primary} />
            </TouchableOpacity>
          </AdvanceStep>
          <AdvanceStep title="Medio" connected done={advanceSent && !editingAdvance}>
            <Text
              style={{
                marginTop: 2,
                marginBottom: 8,
                fontFamily: POPPINS.regular,
                fontSize: 14,
                lineHeight: 20,
                color: HERCOM_COLORS.textMuted,
              }}
            >
              El anticipo es digital. TRANSFERENCIA, Yape o Plin.
            </Text>
            {(!advanceSent || editingAdvance) ? (
              <TripPaymentMethodPicker
                value={
                  advanceMethod ??
                  (editingAdvance ? service.advancePaymentMethod ?? null : null)
                }
                onChange={setAdvanceMethod}
                exclude={["cash"]}
                advance
              />
            ) : service.advancePaymentMethod !== undefined ? (
              <View>
                <TripPaymentMethodPicker
                  value={service.advancePaymentMethod}
                  locked
                  advance
                  exclude={service.advancePaymentMethod === "cash" ? [] : ["cash"]}
                />
                {!advanceConfirmed ? (
                  <TouchableOpacity
                    onPress={() => {
                      setEditingAdvance(true);
                      setAdvanceMethod(service.advancePaymentMethod ?? null);
                    }}
                    style={{ marginTop: 8 }}
                  >
                    <Text style={{ fontFamily: POPPINS.semibold, fontSize: 14, color: HERCOM_COLORS.primary }}>
                      Corregir medio
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            ) : null}
          </AdvanceStep>
          <AdvanceStep title="Confirma" connected={false} done={advanceConfirmed}>
            {advanceConfirmed ? (
              <Text
                style={{
                  marginTop: 2,
                  fontFamily: POPPINS.regular,
                  fontSize: 15,
                  lineHeight: 21,
                  color: HERCOM_COLORS.text,
                }}
              >
                {`El chofer confirmó el anticipo el ${formatClientDateTime(service.advanceConfirmedAt!)}.`}
              </Text>
            ) : advanceSent && !editingAdvance ? (
              <Text
                style={{
                  marginTop: 2,
                  fontFamily: POPPINS.regular,
                  fontSize: 15,
                  lineHeight: 21,
                  color: HERCOM_COLORS.text,
                }}
              >
                {`Registraste el anticipo el ${formatClientDateTime(service.advanceSentAt!)}. El chofer debe confirmar que lo recibió.`}
              </Text>
            ) : (
              <TouchableOpacity
                disabled={advanceMethod === null || advanceSending || advanceMethod === "cash"}
                onPress={() => {
                  if (advanceMethod === null || advanceMethod === "cash") {
                    return;
                  }
                  if (!(editingAdvance && advanceSent)) {
                    setPickupReviewOpen(true);
                    return;
                  }
                  setAdvanceSending(true);
                  setPaymentError(null);
                  void updateAdvanceSent({
                    serviceId: service._id,
                    paymentMethod: advanceMethod,
                  })
                    .then(() => {
                      setEditingAdvance(false);
                    })
                    .catch((error) =>
                      setPaymentError(
                        convexErrorMessage(error, "No se pudo registrar el adelanto."),
                      ),
                    )
                    .finally(() => setAdvanceSending(false));
                }}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel="Confirmo anticipo"
                style={{
                  marginTop: 10,
                  height: 56,
                  borderRadius: MOBILITY.radius.control,
                  backgroundColor: HERCOM_COLORS.primary,
                  alignItems: "center",
                  justifyContent: "center",
                  opacity: advanceMethod === null || advanceSending ? 0.4 : 1,
                }}
              >
                <Text
                  style={{
                    fontFamily: POPPINS.bold,
                    fontSize: 17,
                    lineHeight: 22,
                    color: HERCOM_COLORS.white,
                  }}
                >
                  {advanceSending
                    ? "Guardando…"
                    : editingAdvance
                      ? "Guardar medio"
                      : "Confirmo anticipo"}
                </Text>
              </TouchableOpacity>
            )}
            {paymentError !== null ? (
              <Text
                style={{
                  marginTop: 8,
                  fontFamily: POPPINS.medium,
                  fontSize: 13,
                  lineHeight: 18,
                  color: HERCOM_COLORS.danger,
                }}
              >
                {paymentError}
              </Text>
            ) : null}
          </AdvanceStep>
          {service.status === "assigned" && !advanceSent && canCancel ? (
            <TouchableOpacity
              onPress={() => void handleCancel()}
              disabled={cancelling}
              accessibilityRole="button"
              accessibilityLabel="Cancelar viaje"
              style={{
                marginTop: 8,
                paddingVertical: 12,
                alignItems: "center",
                opacity: cancelling ? 0.6 : 1,
              }}
            >
              <Text
                style={{
                  fontFamily: POPPINS.semibold,
                  fontSize: 16,
                  lineHeight: 22,
                  color: HERCOM_COLORS.danger,
                }}
              >
                {cancelling ? "Cancelando..." : "Cancelar viaje"}
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      )}
      {!embedInTripSheet &&
        service.securityCode !== undefined &&
        service.status !== "finished" &&
        service.status !== "cancelled" &&
        service.status !== "unattended" &&
        service.status !== "arrived_destination" && (
          <TripSecurityPin
            pin={service.securityCode}
            inset={false}
            style={{ marginTop: 12 }}
          />
        )}
      {service.status === "pending" && (
        <View
          style={{
            marginTop: 16,
            paddingTop: 16,
            borderTopWidth: 1,
            borderTopColor: HERCOM_COLORS.border,
          }}
        >
          <Text
            style={{
              fontFamily: POPPINS.semibold,
              fontSize: 15,
              lineHeight: 20,
              color: HERCOM_COLORS.text,
            }}
          >
            Ofertas de choferes
          </Text>
          <Text
            style={{
              marginTop: 4,
              fontFamily: POPPINS.regular,
              fontSize: 13,
              lineHeight: 18,
              color: HERCOM_COLORS.textMuted,
            }}
          >
            Revisa los datos del chofer para poder elegirlo.
          </Text>
          {offers === undefined ? (
            <View style={{ marginTop: 8, flexDirection: "row", alignItems: "center", gap: 8 }}>
              <ActivityIndicator size="small" color={HERCOM_COLORS.textMuted} />
              <Text
                style={{
                  flex: 1,
                  fontFamily: POPPINS.regular,
                  fontSize: 13,
                  lineHeight: 18,
                  color: HERCOM_COLORS.textMuted,
                }}
              >
                Cargando ofertas...
              </Text>
            </View>
          ) : offers.filter((offer) => offer.status === "pending").length === 0 ? (
            <Text
              style={{
                marginTop: 8,
                fontFamily: POPPINS.regular,
                fontSize: 13,
                lineHeight: 18,
                color: HERCOM_COLORS.textMuted,
              }}
            >
              Aún no hay ofertas para este servicio.
            </Text>
          ) : (
            offers
              .filter((offer) => offer.status === "pending")
              .map((offer) => (
                <TouchableOpacity
                  key={offer._id}
                  disabled={offer.canAccept === false}
                  onPress={() => {
                    if (offer.canAccept === false) {
                      setOfferError(
                        offer.unavailableReason ?? "El chofer ya no está disponible.",
                      );
                      return;
                    }
                    setOfferError(null);
                    setSelectedOffer({
                      _id: offer._id,
                      offeredPrice: offer.offeredPrice,
                      driverName: offer.driverName,
                      driverRating: offer.driverRating,
                      driverTrips: offer.driverTrips,
                      driverAboutMe: offer.driverAboutMe,
                      driverPhotoUrl: offer.driverPhotoUrl,
                      driverDni: offer.driverDni,
                      driverYape: offer.driverYape,
                      driverPlin: offer.driverPlin,
                      driverBankAccount1: offer.driverBankAccount1,
                      driverBankAccount2: offer.driverBankAccount2,
                      driverBankAccount3: offer.driverBankAccount3,
                      driverPhone: offer.driverPhone,
                      distanceKm: offer.distanceKm,
                    });
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={
                    offer.canAccept === false
                      ? `${offer.driverName}. ${offer.unavailableReason ?? "El chofer ya no está disponible."}`
                      : `Revisar datos de ${offer.driverName} para elegirlo`
                  }
                  style={{
                    marginTop: 10,
                    padding: 12,
                    borderRadius: MOBILITY.radius.card,
                    borderWidth: 1,
                    borderColor: HERCOM_COLORS.border,
                    backgroundColor: HERCOM_COLORS.surface,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 12,
                    opacity: offer.canAccept === false ? 0.55 : 1,
                  }}
                >
                  {offer.driverPhotoUrl !== null && offer.driverPhotoUrl !== "" ? (
                    <Image
                      source={{ uri: offer.driverPhotoUrl }}
                      style={{
                        width: 52,
                        height: 52,
                        borderRadius: 26,
                        backgroundColor: HERCOM_COLORS.surfaceMuted,
                      }}
                    />
                  ) : (
                    <View
                      style={{
                        width: 52,
                        height: 52,
                        borderRadius: 26,
                        backgroundColor: HERCOM_COLORS.primarySoft,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: POPPINS.bold,
                          fontSize: 18,
                          color: HERCOM_COLORS.primary,
                        }}
                      >
                        {offer.driverName.charAt(0).toUpperCase()}
                      </Text>
                    </View>
                  )}
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text
                      numberOfLines={1}
                      style={{
                        fontFamily: POPPINS.semibold,
                        fontSize: 16,
                        lineHeight: 21,
                        color: HERCOM_COLORS.text,
                      }}
                    >
                      {offer.driverName}
                    </Text>
                    {(offer.driverPhone ?? "").trim() !== "" ? (
                      <Text
                        selectable
                        style={{
                          fontFamily: POPPINS.semibold,
                          fontSize: 14,
                          lineHeight: 18,
                          color: HERCOM_COLORS.text,
                        }}
                      >
                        {(offer.driverPhone ?? "").trim()}
                      </Text>
                    ) : null}
                    <Text
                      style={{
                        fontFamily: POPPINS.medium,
                        fontSize: 13,
                        lineHeight: 18,
                        color: HERCOM_COLORS.primary,
                      }}
                    >
                      {formatDriverDistance(offer.distanceKm) ?? "Distancia no disponible"}
                    </Text>
                    <Text
                      style={{
                        fontFamily: POPPINS.regular,
                        fontSize: 13,
                        lineHeight: 18,
                        color: HERCOM_COLORS.textMuted,
                      }}
                    >
                      {offer.driverTrips > 0
                        ? `${offer.driverRating.toFixed(1)} ★ · ${offer.driverTrips} viajes`
                        : `${offer.driverRating.toFixed(1)} ★`}
                    </Text>
                    {offer.canAccept === false ? (
                      <Text
                        style={{
                          fontFamily: POPPINS.medium,
                          fontSize: 13,
                          lineHeight: 18,
                          color: HERCOM_COLORS.danger,
                        }}
                      >
                        {offer.unavailableReason ?? "El chofer ya no está disponible."}
                      </Text>
                    ) : null}
                    {quoteOffer(offer.offeredPrice, service.discountRate).discounted ? (
                      <DiscountedPrice
                        price={quoteOffer(offer.offeredPrice, service.discountRate).clientPays}
                        original={offer.offeredPrice}
                        size={16}
                      />
                    ) : (
                      <Text
                        style={{
                          fontFamily: POPPINS.semibold,
                          fontSize: 16,
                          lineHeight: 21,
                          color: HERCOM_COLORS.text,
                        }}
                      >
                        {`S/${offer.offeredPrice.toFixed(2)}`}
                      </Text>
                    )}
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={HERCOM_COLORS.textMuted} />
                </TouchableOpacity>
              ))
          )}
          {offerError !== null && selectedOffer === null && (
            <Text
              className="mt-1 text-xs"
              style={{ fontFamily: MONO.medium, color: LIGHT_COLORS.danger }}
            >
              {offerError}
            </Text>
          )}
        </View>
      )}
      {service.status === "finished" && balanceDue > 0.01 && !balanceReceived && (
        <View
          style={{
            marginTop: 12,
            backgroundColor: HERCOM_COLORS.surface,
            borderRadius: MOBILITY.radius.card,
            borderWidth: 1,
            borderColor: HERCOM_COLORS.border,
            paddingHorizontal: 16,
            paddingTop: 16,
            paddingBottom: 14,
          }}
        >
          <View
            style={{
              backgroundColor: HERCOM_COLORS.primarySoft,
              borderRadius: 16,
              paddingVertical: 14,
              paddingHorizontal: 16,
              alignItems: "center",
            }}
          >
            <Text
              style={{
                fontFamily: POPPINS.medium,
                fontSize: 13,
                lineHeight: 18,
                letterSpacing: 0.6,
                textTransform: "uppercase",
                color: HERCOM_COLORS.primaryDark,
              }}
            >
              Saldo a cancelar
            </Text>
            <Text
              style={{
                marginTop: 2,
                fontFamily: POPPINS.bold,
                fontSize: 36,
                lineHeight: 42,
                color: HERCOM_COLORS.text,
                fontVariant: ["tabular-nums"],
              }}
            >
              {`S/ ${balanceDue.toFixed(2)}`}
            </Text>
            <Text
              style={{
                marginTop: 4,
                fontFamily: POPPINS.regular,
                fontSize: 14,
                lineHeight: 20,
                color: HERCOM_COLORS.textMuted,
                textAlign: "center",
              }}
            >
              {`Total S/ ${service.totalPrice.toFixed(2)} · adelanto S/ ${advanceAmount.toFixed(2)}`}
            </Text>
          </View>
        </View>
      )}
      {service.status === "finished" && service.clientRating === undefined && (
        <RateServiceStars
          audience="driver"
          title="¿Cómo estuvo el servicio?"
          subtitle="Tu valoración queda en el perfil del chofer."
          submitting={ratingSubmitting}
          error={ratingError}
          onSubmit={(score, comment, tagIds) => {
            setRatingSubmitting(true);
            setRatingError(null);
            const send = async () => {
              await rateService({
                serviceId: service._id,
                score,
                ...(comment.trim() !== "" ? { comment: comment.trim() } : {}),
                ...(tagIds.length > 0 ? { tagIds } : {}),
              });
            };
            void send()
              .then(() => setSummaryOpen(true))
              .catch((error) =>
                setRatingError(convexErrorMessage(error, "No se pudo enviar la valoración.")),
              )
              .finally(() => setRatingSubmitting(false));
          }}
        />
      )}
      {service.status === "finished" && service.clientRating !== undefined && (
        <TouchableOpacity
          onPress={() => setSummaryOpen(true)}
          activeOpacity={0.85}
          accessibilityRole="button"
          style={{
            marginTop: 12,
            height: 48,
            borderRadius: 12,
            borderWidth: 1.5,
            borderColor: HERCOM_COLORS.primary,
            backgroundColor: HERCOM_COLORS.white,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ fontFamily: POPPINS.semibold, fontSize: 16, color: HERCOM_COLORS.primary }}>
            Ver resumen del viaje
          </Text>
        </TouchableOpacity>
      )}
      {canCancel && service.status === "pending" && (
        <TouchableOpacity
          onPress={() => void handleCancel()}
          disabled={cancelling}
          accessibilityRole="button"
          style={{
            marginTop: 8,
            paddingVertical: 12,
            alignItems: "center",
            opacity: cancelling ? 0.6 : 1,
          }}
        >
          <Text
            style={{
              fontFamily: POPPINS.semibold,
              fontSize: 14,
              lineHeight: 20,
              color: HERCOM_COLORS.danger,
            }}
          >
            {cancelling
              ? "CANCELANDO..."
              : service.status === "pending"
                ? "CANCELAR SOLICITUD"
                : "CANCELAR VIAJE"}
          </Text>
        </TouchableOpacity>
      )}
      <DriverOfferModal
        visible={selectedOffer !== null}
        offer={selectedOffer}
        discountRate={service.discountRate}
        discountLabel={discountTitle(service) || "Primeros viajes"}
        accepting={acceptingOfferId === selectedOffer?._id}
        error={offerError}
        onClose={() => setSelectedOffer(null)}
        onAccept={() => void handleAcceptOffer()}
      />
      <AdvancePayoutModal
        visible={payoutOpen || offerProfile !== null}
        onClose={() => {
          setPayoutOpen(false);
          setOfferProfile(null);
        }}
        payout={offerProfile ?? driverPayout ?? null}
      />
      <TripChatSheet
        visible={chatOpen}
        serviceId={service._id}
        onClose={() => setChatOpen(false)}
      />
      <PickupReviewModal
        visible={pickupReviewOpen}
        pickupAddress={toPeopleAddress(service.origin.address)}
        destinationAddress={toPeopleAddress(service.destination.address)}
        confirming={advanceSending}
        onClose={() => setPickupReviewOpen(false)}
        onEditRoute={() => {
          setPickupReviewOpen(false);
          setRouteError(null);
          setEditRouteOpen(true);
        }}
        onConfirm={() => {
          if (advanceMethod === null || advanceMethod === "cash") {
            return;
          }
          setAdvanceSending(true);
          setPaymentError(null);
          void confirmAdvanceSent({
            serviceId: service._id,
            paymentMethod: advanceMethod,
          })
            .then(() => {
              setPickupReviewOpen(false);
              setEditingAdvance(false);
            })
            .catch((error) => {
              setPickupReviewOpen(false);
              setPaymentError(
                convexErrorMessage(error, "No se pudo registrar el adelanto."),
              );
            })
            .finally(() => setAdvanceSending(false));
        }}
      />
      <EditTripLocationsModal
        visible={editRouteOpen}
        origin={service.origin}
        destination={service.destination}
        userLocation={userLocation}
        saving={savingRoute}
        error={routeError}
        onClose={() => setEditRouteOpen(false)}
        onSave={(next) => {
          setSavingRoute(true);
          setRouteError(null);
          void updateTripLocations({
            serviceId: service._id,
            ...next,
          })
            .then(() => setEditRouteOpen(false))
            .catch((error) =>
              setRouteError(
                convexErrorMessage(error, "No se pudo actualizar la ruta."),
              ),
            )
            .finally(() => setSavingRoute(false));
        }}
      />
      <LiveTripMapModal
        visible={liveMapOpen}
        serviceId={service._id}
        onClose={() => setLiveMapOpen(false)}
        title="Compartir viaje"
      />
      <TripSummaryModal
        serviceId={summaryOpen ? service._id : null}
        onClose={() => setSummaryOpen(false)}
      />
    </>
  );

  if (embedInTripSheet) {
    return <View>{content}</View>;
  }

  return (
    <UiCard
      className="mb-3"
      style={{
        borderRadius: 20,
        borderWidth: 1,
        borderColor: HERCOM_COLORS.border,
      }}
    >
      {content}
    </UiCard>
  );
}

/**
 * `mapPadding` en el primer frame llama a GoogleMap.setPadding con el mapa
 * todavía nulo y Android cierra la app. Se aplica recién en onMapReady.
 */
const SafePaddedMap = forwardRef<MapView, ComponentProps<typeof MapView>>(
  function SafePaddedMap({ mapPadding, onMapReady, ...props }, ref) {
  const [ready, setReady] = useState(false);
  return (
    <MapView
      {...props}
      ref={ref}
      onMapReady={() => {
        setReady(true);
        onMapReady?.();
      }}
      {...(ready && mapPadding != null ? { mapPadding } : {})}
    />
  );
});

function fitMapRegion(
  origin: { lat: number; lng: number },
  destination: { lat: number; lng: number },
) {
  const midLat = (origin.lat + destination.lat) / 2;
  const midLng = (origin.lng + destination.lng) / 2;
  const latDelta = Math.max(Math.abs(origin.lat - destination.lat) * 1.8, 0.04);
  const lngDelta = Math.max(Math.abs(origin.lng - destination.lng) * 1.8, 0.04);
  return {
    latitude: midLat,
    longitude: midLng,
    latitudeDelta: latDelta,
    longitudeDelta: lngDelta,
  };
}

/** Estrella en la tarjeta de Tus servicios cuando ya hay ofertas de choferes. */
function ServiceOfferStar({
  serviceId,
  pending,
}: {
  serviceId: Id<"services">;
  pending: boolean;
}) {
  const offers = useQuery(
    api.serviceOffers.listForServiceAsClient,
    pending ? { serviceId } : "skip",
  );
  if (!pending || offers === undefined) {
    return null;
  }
  const count = offers.filter(
    (offer) => offer.status === "pending" && offer.canAccept !== false,
  ).length;
  if (count < 1) {
    return null;
  }
  return (
    <View
      accessibilityRole="text"
      accessibilityLabel={
        count === 1 ? "1 oferta de chofer" : `${count} ofertas de choferes`
      }
      style={{
        position: "absolute",
        top: 12,
        right: 12,
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        backgroundColor: HERCOM_COLORS.primarySoft,
        borderRadius: 999,
        paddingHorizontal: 8,
        paddingVertical: 4,
      }}
    >
      <Ionicons name="star" size={14} color={HERCOM_COLORS.primary} />
      <Text
        style={{
          fontFamily: POPPINS.bold,
          fontSize: 13,
          lineHeight: 16,
          color: HERCOM_COLORS.primary,
        }}
      >
        {count}
      </Text>
    </View>
  );
}

/** Panel cliente: flujo Yango (motivos → mapa → horas/tarifa). */
export function ClientDashboard({
  initialMenuSection = "ciudad",
}: {
  initialMenuSection?: string;
} = {}) {
  const insets = useSafeAreaInsets();
  const meQuery = useQuery(api.users.getMe);
  const meCache = useRef<typeof meQuery>(undefined);
  if (meQuery !== undefined) {
    meCache.current = meQuery;
  }
  const me = meQuery !== undefined ? meQuery : meCache.current;
  const services = useQuery(api.services.listForClient, {});
  const savedPlaces = useQuery(api.savedPlaces.listMine, {});
  const setSavedHome = useMutation(api.savedPlaces.setHome);
  const saveFavoritePlace = useMutation(api.savedPlaces.saveFavorite);
  const removeSavedPlace = useMutation(api.savedPlaces.remove);
  const createService = useMutation(api.services.createService);
  const cancelService = useMutation(api.services.cancelService);
  const [cancellingServiceId, setCancellingServiceId] =
    useState<Id<"services"> | null>(null);
  const markAllNotificationsAsRead = useMutation(api.notifications.markAllAsRead);
  const notifications = useQuery(api.notifications.listMine, { limit: 8 });
  const market = useQuery(api.markets.getPublicPricing, {
    countryCode: DEFAULT_COUNTRY_CODE,
  });
  const hourlyRate = market?.hourlyRate ?? DEFAULT_HOURLY_SERVICE_RATE;
  const minServiceHours = market?.minServiceHours ?? DEFAULT_MIN_SERVICE_HOURS;
  const currencySymbol = market?.currencySymbol ?? "S/";
  const rateConfig: NightRateConfig = {
    hourlyRate,
    nightRateEnabled: market?.nightRateEnabled,
    nightHourlyRate: market?.nightHourlyRate,
    nightStartHour: market?.nightStartHour,
    nightEndHour: market?.nightEndHour,
    timezone: market?.timezone ?? "America/Lima",
  };
  const countryCode = market?.countryCode ?? DEFAULT_COUNTRY_CODE;

  const [menuSection, setMenuSection] = useState(initialMenuSection);
  const supportUnread = useQuery(api.support.getMyUnreadCount) ?? 0;
  const [flowStep, setFlowStep] = useState<"compose" | "confirm">(() => {
    const draft = peekClientRequestDraft();
    if (draft === null) {
      return "compose";
    }
    if (draftRouteNeedsConfirm(draft)) {
      return "compose";
    }
    return draft.flowStep;
  });
  const [editingFromConfirm, setEditingFromConfirm] = useState(false);
  /** null = landing; al abrir búsqueda no se enfoca un TextInput que luego pierda el foco por el layout. */
  const [addressSearchField, setAddressSearchField] = useState<
    null | "origin" | "destination" | number
  >(null);
  const addressSearchActive = addressSearchField !== null;
  const sheetScrollRef = useRef<ScrollView>(null);
  const addressSearchFieldRef = useRef(addressSearchField);
  addressSearchFieldRef.current = addressSearchField;
  const [origin, setOrigin] = useState(() => peekClientRequestDraft()?.origin ?? "");
  const [originLat, setOriginLat] = useState<number | null>(
    () => peekClientRequestDraft()?.originLat ?? null,
  );
  const [originLng, setOriginLng] = useState<number | null>(
    () => peekClientRequestDraft()?.originLng ?? null,
  );
  const [originPlaceId, setOriginPlaceId] = useState<string | null>(
    () => peekClientRequestDraft()?.originPlaceId ?? null,
  );
  const [destination, setDestination] = useState<AddressDraft>(
    () => peekClientRequestDraft()?.destination ?? createEmptyAddressDraft(),
  );
  const [extraDestinations, setExtraDestinations] = useState<AddressDraft[]>(
    () => peekClientRequestDraft()?.extraDestinations ?? [],
  );
  const [serviceHours, setServiceHours] = useState<number | null>(() => {
    const draft = peekClientRequestDraft();
    return draft?.choiceVersion === 2 ? draft.serviceHours : null;
  });
  const [department, setDepartment] = useState(() => peekClientRequestDraft()?.department ?? "");
  const [province, setProvince] = useState(() => peekClientRequestDraft()?.province ?? "");
  const [district, setDistrict] = useState(() => peekClientRequestDraft()?.district ?? "");
  const [notes, setNotes] = useState(() => peekClientRequestDraft()?.notes ?? "");
  const [forSelf, setForSelf] = useState<boolean | null>(() => {
    const draft = peekClientRequestDraft();
    return draft?.choiceVersion === 2 ? draft.forSelf : null;
  });
  const [passengerName, setPassengerName] = useState(
    () => peekClientRequestDraft()?.passengerName ?? "",
  );
  const [passengerPhone, setPassengerPhone] = useState(
    () => peekClientRequestDraft()?.passengerPhone ?? "",
  );
  const [pickupDay, setPickupDay] = useState<number | null>(() => {
    const draft = peekClientRequestDraft();
    return draft?.choiceVersion === 2 ? draft.pickupDay : null;
  });
  const [scheduledPickupAt, setScheduledPickupAt] = useState<number | null>(() => {
    const draft = peekClientRequestDraft();
    return draft?.choiceVersion === 2 ? draft.scheduledPickupAt : null;
  });
  const draftHydrated = useRef(peekClientRequestDraft() !== null);
  const [selectedActiveServiceId, setSelectedActiveServiceId] =
    useState<Id<"services"> | null>(null);
  const [arrivedShareOpen, setArrivedShareOpen] = useState(false);
  const [requestingAnother, setRequestingAnother] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submitLockRef = useRef(false);
  const [requestClock, setRequestClock] = useState(0);
  const requestStartedAtRef = useRef<number | null>(null);
  const requestPromptOpenRef = useRef(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const [pickupResolving, setPickupResolving] = useState(true);
  const [destinationResolving, setDestinationResolving] = useState(false);
  const [originResolving, setOriginResolving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [userCoords, setUserCoords] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [showsBlueDot, setShowsBlueDot] = useState(false);
  const [pinField, setPinField] = useState<null | "origin" | "destination" | "home">(
    null,
  );
  const [locationPrompt, setLocationPrompt] = useState<
    "checking" | "hidden" | "ask" | "blocked" | "gps-off"
  >("checking");
  const [routeAutofocus, setRouteAutofocus] = useState(false);
  const originValueRef = useRef("");
  originValueRef.current = origin;

  useEffect(() => {
    if (draftHydrated.current) {
      return;
    }
    let cancelled = false;
    void loadClientRequestDraft().then((draft) => {
      if (cancelled) {
        return;
      }
      draftHydrated.current = true;
      if (draft === null) {
        return;
      }
      if (draft.origin.trim() !== "") {
        setOrigin(draft.origin);
        setOriginLat(draft.originLat);
        setOriginLng(draft.originLng);
        setOriginPlaceId(draft.originPlaceId);
      } else if (draft.originLat !== null && draft.originLng !== null) {
        setOriginLat(draft.originLat);
        setOriginLng(draft.originLng);
        setOriginPlaceId(draft.originPlaceId);
      }
      setDestination(draft.destination);
      setExtraDestinations(draft.extraDestinations);
      const explicit = draft.choiceVersion === 2;
      setServiceHours(explicit ? draft.serviceHours : null);
      setDepartment(draft.department);
      setProvince(draft.province);
      setDistrict(draft.district);
      setNotes(draft.notes);
      setForSelf(explicit ? draft.forSelf : null);
      setPassengerName(draft.passengerName);
      setPassengerPhone(draft.passengerPhone);
      setPickupDay(explicit ? draft.pickupDay : null);
      setScheduledPickupAt(explicit ? draft.scheduledPickupAt : null);
      const needsConfirm = draftRouteNeedsConfirm(draft);
      setFlowStep(needsConfirm ? "compose" : draft.flowStep);
      if (
        originDraftNeedsRegion(draft) ||
        destinationDraftNeedsRegion(draft.destination) ||
        draft.extraDestinations.some((stop) => destinationDraftNeedsRegion(stop))
      ) {
        void repairDraftRegions(
          draft,
          draft.destination,
          draft.extraDestinations,
        );
      } else if (needsConfirm) {
        setError(OUTSIDE_OPERATION_MESSAGE);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (addressSearchField === null) {
      return;
    }
    setScheduledPickupAt((previous) =>
      previous === null ? null : clampScheduledPickupAt(previous),
    );
  }, [addressSearchField]);

  useEffect(() => {
    if (!draftHydrated.current) {
      return;
    }
    void saveClientRequestDraft({
      origin,
      originLat,
      originLng,
      originPlaceId,
      destination,
      extraDestinations,
      serviceHours,
      department,
      province,
      district,
      notes,
      forSelf,
      passengerName,
      passengerPhone,
      pickupDay,
      scheduledPickupAt,
      choiceVersion: 2 as const,
      flowStep,
    }).catch(() => undefined);
  }, [
    origin,
    originLat,
    originLng,
    originPlaceId,
    destination,
    extraDestinations,
    serviceHours,
    department,
    province,
    district,
    notes,
    forSelf,
    passengerName,
    passengerPhone,
    pickupDay,
    scheduledPickupAt,
    flowStep,
  ]);
  const homeMapRef = useRef<MapView>(null);

  const unreadNotifications = (notifications ?? []).filter(
    (notification) => notification.readAt === undefined,
  ).length;
  // La tarifa por hora depende de la hora de inicio del servicio (día o nocturna).
  const rateQuote =
    scheduledPickupAt !== null && serviceHours !== null
      ? quoteServiceListPrice(rateConfig, scheduledPickupAt, serviceHours)
      : null;
  const effectiveHourlyRate =
    scheduledPickupAt !== null
      ? quoteServiceListPrice(
          rateConfig,
          scheduledPickupAt,
          serviceHours ?? minServiceHours,
        ).hourlyRate
      : hourlyRate;
  const isNightService =
    scheduledPickupAt !== null && isNightRateAt(rateConfig, scheduledPickupAt);
  const listPrice = rateQuote?.listPrice ?? 0;
  const minServicePrice = minServiceHours * effectiveHourlyRate;
  const nightRateHint = isNightService
    ? {
        night: true,
        text: `Tarifa nocturna; ${currencySymbol}.${effectiveHourlyRate} x h`,
      }
    : null;
  const addressRegion = {
    department,
    ...(province !== "" ? { province } : {}),
    ...(district !== "" ? { district } : {}),
  };
  const gpsBias =
    originLat !== null && originLng !== null
      ? { lat: originLat, lng: originLng }
      : userCoords !== null
        ? { lat: userCoords.lat, lng: userCoords.lng }
        : undefined;
  const pickupCoordsForDisplay =
    originLat !== null && originLng !== null
      ? { lat: originLat, lng: originLng }
      : userCoords;
  const homeOriginTitle =
    origin.trim() === ""
      ? pickupCoordsForDisplay !== null
        ? "Tu ubicación actual"
        : "Tu ubicación"
      : toPeopleAddress(origin);

  const canContinue =
    origin.trim() !== "" &&
    originLat !== null &&
    originLng !== null &&
    department.trim() !== "" &&
    province.trim() !== "" &&
    placeIsInsideOperation({ department, province, district }) &&
    destinationDraftHasRegion(destination) &&
    placeIsInsideOperation(destination) &&
    extraDestinations.every(
      (stop) =>
        stop.address.trim() === "" ||
        (destinationDraftHasRegion(stop) && placeIsInsideOperation(stop)),
    );

  const canSearchDrivers =
    pickupDay !== null &&
    scheduledPickupAt !== null &&
    serviceHours !== null &&
    forSelf !== null &&
    canContinue &&
    (forSelf === true ||
      (passengerName.trim().length >= 2 &&
        passengerPhone.replace(/\D/g, "").length >= 6));

  const confirmMapRegion =
    originLat !== null &&
    originLng !== null &&
    destination.lat !== null &&
    destination.lng !== null
      ? fitMapRegion(
          { lat: originLat, lng: originLng },
          { lat: destination.lat, lng: destination.lng },
        )
      : userCoords !== null
        ? {
            latitude: userCoords.lat,
            longitude: userCoords.lng,
            latitudeDelta: 0.03,
            longitudeDelta: 0.03,
          }
        : LIMA_REGION;

  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const screenHeight = Dimensions.get("screen").height;
  /**
   * Sin teclado: deja mapa arriba y sitio para las sugerencias.
   * Con teclado: el padre sube con paddingBottom; la hoja ocupa lo que queda arriba.
   */
  const spaceAboveKeyboard = Math.max(
    280,
    screenHeight - keyboardHeight - insets.top - 16,
  );
  const addressSheetHeight = Math.round(
    keyboardHeight > 0
      ? spaceAboveKeyboard
      : Math.min(screenHeight * 0.72, screenHeight - insets.top - 48),
  );
  const routeSheetRise = useRef(new Animated.Value(screenHeight)).current;
  const routeSheetWasOpen = useRef(false);
  if (addressSearchActive && !routeSheetWasOpen.current) {
    routeSheetRise.setValue(screenHeight);
  }
  routeSheetWasOpen.current = addressSearchActive;
  const routeScrimOpacity = routeSheetRise.interpolate({
    inputRange: [0, Math.max(screenHeight, 1)],
    outputRange: [1, 0],
    extrapolate: "clamp",
  });
  useEffect(() => {
    if (!addressSearchActive) {
      return;
    }
    const rise = Animated.timing(routeSheetRise, {
      toValue: 0,
      duration: 360,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    rise.start();
    return () => rise.stop();
  }, [addressSearchActive, routeSheetRise]);
  /** Preview: altura fija razonable (mapa visible arriba). */
  const confirmSheetHeight = Math.round(
    Math.min(680, Math.max(480, screenHeight * 0.66)),
  );
  const homeSheetHeight = Math.round(
    Math.min(680, Math.max(500, screenHeight * 0.66)),
  );
  /** Panel inicial: deja ver medio mapa y sube al hacer scroll. */
  const homePanelCollapsedHeight = Math.round(
    Math.min(480, Math.max(380, screenHeight * 0.5)),
  );
  const homePanelExpandedTop = insets.top + 64;
  const activeClientServices = (services ?? []).filter((service) =>
    isActiveServiceStatus(service.status),
  );
  const finishedClientServices = (services ?? []).filter(
    (service) => service.status === "finished",
  );

  async function handleCancelListedService(serviceId: Id<"services">) {
    setCancellingServiceId(serviceId);
    try {
      await cancelService({ serviceId });
    } catch (error) {
      Alert.alert(
        "No se pudo cancelar",
        convexErrorMessage(error, "Inténtalo de nuevo."),
      );
    } finally {
      setCancellingServiceId(null);
    }
  }
  const selectedActiveService = activeClientServices.find(
    (service) => service._id === selectedActiveServiceId,
  );
  const shownAdvanceTimeoutIds = useRef(new Set<string>());

  useEffect(() => {
    if (services === undefined) {
      return;
    }
    const recentCutoff = Date.now() - 15 * 60 * 1000;
    for (const service of services) {
      if (
        service.status !== "cancelled" ||
        service.closureReason !== "advance_not_paid" ||
        service.cancelledAt === undefined ||
        service.cancelledAt < recentCutoff ||
        shownAdvanceTimeoutIds.current.has(service._id)
      ) {
        continue;
      }
      shownAdvanceTimeoutIds.current.add(service._id);
      Alert.alert(
        "Reserva no generada",
        "Tu reserva no ha sido generada porque no se realizó el anticipo.",
      );
    }
  }, [services]);
  const homeMapRegion =
    userCoords !== null
      ? mapRegionForCenter(userCoords)
      : originLat !== null && originLng !== null
        ? mapRegionForCenter({ lat: originLat, lng: originLng })
        : LIMA_REGION;

  useEffect(() => {
    if (userCoords === null || menuSection !== "ciudad") {
      return;
    }
    homeMapRef.current?.animateToRegion(
      mapRegionForCenter(userCoords),
      400,
    );
  }, [userCoords, menuSection]);

  const resolvingMapPosition =
    locationPrompt === "checking" ||
    pickupResolving ||
    (locationLoading && userCoords === null);
  const showMapLoadingOverlay =
    menuSection === "ciudad" &&
    resolvingMapPosition &&
    locationPrompt !== "ask" &&
    locationPrompt !== "blocked" &&
    locationPrompt !== "gps-off";

  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const onShow = Keyboard.addListener(showEvent, (event) => {
      setKeyboardHeight(event.endCoordinates.height);
      // Origen queda arriba; destino/paradas: scroll para no quedar bajo el teclado.
      const field = addressSearchFieldRef.current;
      if (field !== null && field !== "origin") {
        requestAnimationFrame(() => {
          sheetScrollRef.current?.scrollTo({ y: 120, animated: true });
        });
      }
    });
    const onHide = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });
    return () => {
      onShow.remove();
      onHide.remove();
    };
  }, []);

  const promoPreview = useQuery(
    api.promotions.previewForRegion,
    department !== "" && listPrice >= minServicePrice
      ? {
          countryCode,
          department,
          ...(province !== "" ? { province } : {}),
          ...(district !== "" ? { district } : {}),
          listPrice,
        }
      : "skip",
  );

  function rememberDetectedOrigin(result: PickupLocationResult) {
    setUserCoords({ lat: result.lat, lng: result.lng });
    setShowsBlueDot(true);
    if (originValueRef.current.trim() !== "") {
      return;
    }
    if (!placeIsInsideOperation(result)) {
      setError(OUTSIDE_OPERATION_MESSAGE);
      return;
    }
    applyPickupLocationResult(result, {
      setOrigin,
      setOriginLat,
      setOriginLng,
      setDepartment,
      setProvince,
      setDistrict,
      setDetectedRegionLabel: () => {
        /* región se guarda en department/province/district */
      },
    });
    setOriginPlaceId(null);
  }

  function applyPickupCoordinates(coords: { lat: number; lng: number }) {
    setUserCoords(coords);
    setShowsBlueDot(true);
    if (originValueRef.current.trim() !== "") {
      return;
    }
    setOriginLat(coords.lat);
    setOriginLng(coords.lng);
    setOriginPlaceId(null);
  }

  function geocodePickupInBackground(coords: { lat: number; lng: number }) {
    void resolvePickupAddress(coords)
      .then((result) => {
        rememberDetectedOrigin(result);
      })
      .catch(() => {
        if (originValueRef.current.trim() === "") {
          setOrigin("Ubicación actual");
        }
      });
  }

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setPickupResolving(true);
      try {
        const status = await getLocationAccessStatus();
        if (cancelled) return;
        if (status.permissionGranted && status.servicesEnabled) {
          const coords = await readPickupCoordinates();
          if (cancelled) return;
          applyPickupCoordinates(coords);
          setLocationPrompt("hidden");
          setPickupResolving(false);
          geocodePickupInBackground(coords);
          return;
        }
        if (!status.permissionGranted) {
          const permission = await Location.getForegroundPermissionsAsync();
          if (cancelled) return;
          setLocationPrompt(permission.status === "denied" ? "blocked" : "ask");
          return;
        }
        setLocationPrompt("gps-off");
      } catch {
        if (!cancelled) {
          setLocationPrompt("ask");
        }
      } finally {
        if (!cancelled) {
          setPickupResolving(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const previousMenuSectionRef = useRef(menuSection);
  useEffect(() => {
    const previous = previousMenuSectionRef.current;
    previousMenuSectionRef.current = menuSection;
    if (menuSection !== "ciudad" || previous === "ciudad") {
      return;
    }
    let cancelled = false;
    void (async () => {
      const status = await getLocationAccessStatus();
      if (cancelled || !status.permissionGranted || !status.servicesEnabled) {
        return;
      }
      try {
        const coords = await readPickupCoordinates();
        if (cancelled) {
          return;
        }
        applyPickupCoordinates(coords);
        setLocationPrompt("hidden");
        geocodePickupInBackground(coords);
      } catch {
        if (!cancelled) {
          setShowsBlueDot(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [menuSection]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState !== "active") {
        return;
      }
      if (originValueRef.current.trim() !== "") {
        return;
      }
      void (async () => {
        const status = await getLocationAccessStatus();
        if (!status.permissionGranted || !status.servicesEnabled) {
          return;
        }
        try {
          const coords = await readPickupCoordinates();
          applyPickupCoordinates(coords);
          setLocationPrompt("hidden");
          geocodePickupInBackground(coords);
        } catch {
          setShowsBlueDot(false);
        }
      })();
    });
    return () => subscription.remove();
  }, [originLat]);

  function applySelectedPlace(
    place: SelectedPlace,
    setters: {
      setAddress: (value: string) => void;
      setLat: (value: number) => void;
      setLng: (value: number) => void;
      setPlaceId: (value: string) => void;
    },
  ) {
    setters.setAddress(place.address);
    setters.setLat(place.lat);
    setters.setLng(place.lng);
    setters.setPlaceId(place.placeId);
  }

  function updateDestinationDraft(
    index: number | null,
    updater: (current: AddressDraft) => AddressDraft,
  ) {
    if (index === null) {
      setDestination((current) => updater(current));
      return;
    }
    setExtraDestinations((previous) =>
      previous.map((item, itemIndex) =>
        itemIndex === index ? updater(item) : item,
      ),
    );
  }

  function alignOriginWithDashboard() {
    setOrigin((current) => {
      if (current.trim() === "") {
        return current;
      }
      const pretty = toPeopleAddress(current);
      return pretty !== current ? pretty : current;
    });

    if (originValueRef.current.trim() !== "") {
      return;
    }
    const coords = pickupCoordsForDisplay;
    if (coords === null) {
      return;
    }
    if (originLat === null || originLng === null) {
      setOriginLat(coords.lat);
      setOriginLng(coords.lng);
      setOriginPlaceId(null);
    }
    setPickupResolving(true);
    void resolvePickupAddress(coords)
      .then((result) => rememberDetectedOrigin(result))
      .catch(() => {
        if (originValueRef.current.trim() === "") {
          setOrigin("Ubicación actual");
        }
      })
      .finally(() => setPickupResolving(false));
  }

  function openAddressSearch(field: "origin" | "destination" | number) {
    setError(null);
    alignOriginWithDashboard();
    setRouteAutofocus(typeof field !== "number");
    setAddressSearchField(field);
  }

  function openPinPicker(field: "origin" | "destination") {
    Keyboard.dismiss();
    setRouteAutofocus(false);
    setPinField(field);
  }

  const requestInProgress =
    menuSection === "ciudad" &&
    !submitting &&
    (flowStep === "confirm" || addressSearchField !== null || pinField !== null);

  useEffect(() => {
    if (!requestInProgress) {
      requestStartedAtRef.current = null;
      return;
    }
    if (requestStartedAtRef.current === null) {
      requestStartedAtRef.current = Date.now();
    }
    const remaining = Math.max(
      0,
      5 * 60 * 1000 - (Date.now() - requestStartedAtRef.current),
    );
    const timer = setTimeout(() => {
      if (requestPromptOpenRef.current) {
        return;
      }
      requestPromptOpenRef.current = true;
      const keepGoing = () => {
        requestPromptOpenRef.current = false;
        requestStartedAtRef.current = Date.now();
        setRequestClock((value) => value + 1);
      };
      Alert.alert(
        "Solicitud de servicio",
        "Aún no culminas tu solicitud de servicio, ¿deseas continuar?",
        [
          {
            text: "No",
            style: "cancel",
            onPress: () => {
              requestPromptOpenRef.current = false;
              requestStartedAtRef.current = null;
              setAddressSearchField(null);
              setPinField(null);
              setEditingFromConfirm(false);
              setKeyboardHeight(0);
              setRequestingAnother(false);
              resetComposeForm();
            },
          },
          { text: "Continuar", onPress: keepGoing },
        ],
        { cancelable: true, onDismiss: keepGoing },
      );
    }, remaining);
    return () => clearTimeout(timer);
  }, [requestInProgress, requestClock]);

  const handleAndroidBack = useCallback(() => {
    if (pinField !== null) {
      setPinField(null);
      return true;
    }
    if (addressSearchField !== null) {
      Keyboard.dismiss();
      setAddressSearchField(null);
      if (editingFromConfirm) {
        setEditingFromConfirm(false);
        setFlowStep("confirm");
      }
      return true;
    }
    if (flowStep === "confirm") {
      setFlowStep("compose");
      setError(null);
      return true;
    }
    if (selectedActiveServiceId !== null) {
      setSelectedActiveServiceId(null);
      setMenuSection("historial");
      return true;
    }
    if (requestingAnother && flowStep === "compose") {
      setRequestingAnother(false);
      return true;
    }
    if (
      menuSection === "preguntas" ||
      menuSection === "ayuda" ||
      menuSection === "seguridad"
    ) {
      setMenuSection("ayuda-hub");
      return true;
    }
    if (menuSection === "notificaciones") {
      setMenuSection("configuracion");
      return true;
    }
    if (menuSection !== "ciudad") {
      setMenuSection("ciudad");
      setFlowStep("compose");
      return true;
    }
    return false;
  }, [
    pinField,
    addressSearchField,
    editingFromConfirm,
    flowStep,
    menuSection,
    selectedActiveServiceId,
    requestingAnother,
  ]);

  useAndroidBackHandler(handleAndroidBack);

  async function handleAllowLocation() {
    if (locationPrompt === "blocked" || locationPrompt === "gps-off") {
      const status = await getLocationAccessStatus();
      if (!status.permissionGranted || !status.servicesEnabled) {
        await openDeviceLocationSettings();
        return;
      }
    }
    setLocationLoading(true);
    setPickupResolving(true);
    setError(null);
    try {
      await ensureLocationAccess();
      const coords = await readPickupCoordinates();
      applyPickupCoordinates(coords);
      setLocationPrompt("hidden");
      setPickupResolving(false);
      geocodePickupInBackground(coords);
    } catch {
      const status = await getLocationAccessStatus();
      setShowsBlueDot(false);
      setLocationPrompt(status.permissionGranted ? "gps-off" : "blocked");
    } finally {
      setLocationLoading(false);
      setPickupResolving(false);
    }
  }

  async function fillDraftRegion(draft: AddressDraft): Promise<AddressDraft | null> {
    if (draft.lat === null || draft.lng === null) {
      return null;
    }
    const region = await reverseGeocodePoint(draft.lat, draft.lng);
    if (!placeIsInsideOperation(region)) {
      setError(OUTSIDE_OPERATION_MESSAGE);
      return null;
    }
    return addressDraftFromPinResult({
      address: draft.address,
      lat: draft.lat,
      lng: draft.lng,
      department: region.department,
      ...(region.province !== undefined ? { province: region.province } : {}),
      ...(region.district !== undefined ? { district: region.district } : {}),
    });
  }

  async function repairDraftRegions(
    savedDraft: {
      origin: string;
      originLat: number | null;
      originLng: number | null;
      department: string;
      province: string;
    },
    savedDestination: AddressDraft,
    savedStops: AddressDraft[],
  ) {
    const destinationNeedsRegion =
      destinationDraftNeedsRegion(savedDestination) ||
      savedStops.some((stop) => destinationDraftNeedsRegion(stop));
    if (destinationNeedsRegion) {
      setDestinationResolving(true);
    }
    setError(null);
    try {
      if (
        originDraftNeedsRegion(savedDraft) &&
        savedDraft.originLat !== null &&
        savedDraft.originLng !== null
      ) {
        setOriginResolving(true);
        const region = await reverseGeocodePoint(
          savedDraft.originLat,
          savedDraft.originLng,
        );
        if (!placeIsInsideOperation(region)) {
          setError(OUTSIDE_OPERATION_MESSAGE);
          return;
        }
        setDepartment(region.department);
        setProvince(region.province ?? "");
        setDistrict(region.district ?? "");
        setOriginResolving(false);
      }
      if (destinationDraftNeedsRegion(savedDestination)) {
        const nextDestination = await fillDraftRegion(savedDestination);
        if (nextDestination === null) {
          return;
        }
        setDestination(nextDestination);
      }
      if (savedStops.some((stop) => destinationDraftNeedsRegion(stop))) {
        const nextStops: AddressDraft[] = [];
        for (const stop of savedStops) {
          if (!destinationDraftNeedsRegion(stop)) {
            nextStops.push(stop);
            continue;
          }
          const nextStop = await fillDraftRegion(stop);
          if (nextStop === null) {
            return;
          }
          nextStops.push(nextStop);
        }
        setExtraDestinations(nextStops);
      }
    } catch {
      setError("Mueve el mapa hasta una dirección reconocible.");
    } finally {
      setOriginResolving(false);
      setDestinationResolving(false);
    }
  }

  function selectSavedDestination(place: {
    address: string;
    lat: number;
    lng: number;
  }) {
    setError(null);
    void reverseGeocodePoint(place.lat, place.lng)
      .then((region) => {
        if (!placeIsInsideOperation(region)) {
          setError(OUTSIDE_OPERATION_MESSAGE);
          return;
        }
        setDestination(
          addressDraftFromPinResult({
            address: place.address,
            lat: place.lat,
            lng: place.lng,
            department: region.department,
            ...(region.province !== undefined ? { province: region.province } : {}),
            ...(region.district !== undefined ? { district: region.district } : {}),
          }),
        );
        setRouteAutofocus(false);
        setAddressSearchField("destination");
      })
      .catch(() => {
        setError("Mueve el mapa hasta una dirección reconocible.");
      });
  }

  function applyPinResult(result: PickupLocationResult) {
    if (!placeIsInsideOperation(result)) {
      setError(OUTSIDE_OPERATION_MESSAGE);
      return;
    }
    if (pinField === "origin") {
      applyPickupLocationResult(result, {
        setOrigin,
        setOriginLat,
        setOriginLng,
        setDepartment,
        setProvince,
        setDistrict,
        setDetectedRegionLabel: () => {
          /* región se guarda en department/province/district */
        },
      });
      setOriginPlaceId(null);
      setUserCoords({ lat: result.lat, lng: result.lng });
    } else if (pinField === "home") {
      void setSavedHome({
        address: result.address,
        lat: result.lat,
        lng: result.lng,
      }).catch((error) => {
        Alert.alert(
          "No se pudo guardar tu casa",
          convexErrorMessage(error, "Inténtalo de nuevo."),
        );
      });
    } else if (pinField === "destination") {
      setDestination(addressDraftFromPinResult(result));
      if (department === "") {
        setDepartment(result.department);
      }
      if (province === "" && result.province !== undefined) {
        setProvince(result.province);
      }
      if (district === "" && result.district !== undefined) {
        setDistrict(result.district);
      }
    }
    setPinField(null);
  }

  function goToConfirmStep() {
    setError(null);
    setMessage(null);

    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      hideSub.remove();
      setKeyboardHeight(0);
      setAddressSearchField(null);
      setFlowStep("confirm");
    };
    const hideSub = Keyboard.addListener(hideEvent, finish);
    Keyboard.dismiss();
    setTimeout(finish, Platform.OS === "ios" ? 320 : 180);
  }

  function handleContinueToConfirm() {
    if (!canContinue) {
      setError(
        "Completa origen y destino eligiendo una sugerencia de dirección.",
      );
      return;
    }
    goToConfirmStep();
  }

  function closeAddressSearch() {
    Keyboard.dismiss();
    setKeyboardHeight(0);
    const backToTrip = editingFromConfirm;
    setAddressSearchField(null);
    setEditingFromConfirm(false);
    if (backToTrip) {
      setFlowStep("confirm");
    }
  }

  function resetComposeForm() {
    void clearClientRequestDraft();
    draftHydrated.current = true;
    setOrigin("");
    setOriginLat(null);
    setOriginLng(null);
    setOriginPlaceId(null);
    setDestination(createEmptyAddressDraft());
    setExtraDestinations([]);
    setServiceHours(null);
    setDepartment("");
    setProvince("");
    setDistrict("");
    setNotes("");
    setForSelf(null);
    setPassengerName("");
    setPassengerPhone("");
    setPickupDay(null);
    setScheduledPickupAt(null);
    setFlowStep("compose");
  }

  async function handleSubmit() {
    if (
      origin.trim() === "" ||
      destination.address.trim() === "" ||
      department === "" ||
      originLat === null ||
      originLng === null ||
      province === "" ||
      !placeIsInsideOperation({ department, province, district }) ||
      destination.lat === null ||
      destination.lng === null ||
      !destinationDraftHasRegion(destination) ||
      !placeIsInsideOperation(destination) ||
      extraDestinations.some(
        (stop) =>
          stop.address.trim() !== "" &&
          (!destinationDraftHasRegion(stop) || !placeIsInsideOperation(stop)),
      ) ||
      pickupDay === null ||
      scheduledPickupAt === null ||
      serviceHours === null ||
      forSelf === null ||
      listPrice < minServicePrice ||
      (forSelf === false &&
        (passengerName.trim().length < 2 ||
          passengerPhone.replace(/\D/g, "").length < 6))
    ) {
      setError(
        department === "" || province === ""
          ? "Espera a que cargue tu dirección de recojo o elígela en el mapa."
          : !placeIsInsideOperation({ department, province, district })
            ? OUTSIDE_OPERATION_MESSAGE
            : destination.lat === null ||
                destination.lng === null ||
                !destinationDraftHasRegion(destination) ||
                !placeIsInsideOperation(destination)
              ? "Elige el destino desde la lista de sugerencias o el mapa."
            : pickupDay === null
              ? "Elige la fecha del servicio."
              : scheduledPickupAt === null
                ? "Elige la hora del servicio."
                : serviceHours === null
                  ? "Elige cuánto tiempo necesitas."
                  : forSelf === null
                    ? "Elige para quién es el servicio."
                    : forSelf === false && passengerName.trim().length < 2
                      ? "Indica el nombre de la persona que va a usar el servicio."
                      : forSelf === false &&
                          passengerPhone.replace(/\D/g, "").length < 6
                        ? "Indica el teléfono de la persona que va a usar el servicio."
                        : `Completa origen, destino y al menos ${minServiceHours}h (${currencySymbol}${minServicePrice}).`,
      );
      return;
    }
    if (!tryBeginExclusive(submitLockRef)) {
      return;
    }
    setSubmitting(true);
    setError(null);
    setMessage(null);
    const pickupAt = clampScheduledPickupAt(scheduledPickupAt);
    const hours = serviceHours;
    setScheduledPickupAt(pickupAt);
    const submitQuote = quoteServiceListPrice(rateConfig, pickupAt, hours);
    try {
      const cleanedExtraDestinations = extraDestinations
        .map((stop) => toServiceLocation(stop))
        .filter((stop) => stop.address !== "");

      await createService({
        origin: {
          address: origin.trim(),
          lat: originLat ?? 0,
          lng: originLng ?? 0,
          countryCode,
          department,
          province,
          ...(district !== "" ? { district } : {}),
        },
        destination: toServiceLocation(destination),
        ...(cleanedExtraDestinations.length > 0
          ? { extraDestinations: cleanedExtraDestinations }
          : {}),
        basePrice: submitQuote.listPrice,
        serviceHours: hours,
        ...(notes.trim() !== "" ? { notes: notes.trim() } : {}),
        scheduledPickupAt: pickupAt,
        forSelf,
        ...(!forSelf
          ? {
              passengerName: passengerName.trim(),
              passengerPhone: passengerPhone.trim(),
            }
          : {}),
      });
      resetComposeForm();
      setRequestingAnother(false);
      setSelectedActiveServiceId(null);
      setMessage("Solicitud enviada. Espera ofertas y elige un chofer.");
      setMenuSection("historial");
    } catch (submitError) {
      setError(
        convexErrorMessage(submitError, "No se pudo crear la solicitud."),
      );
    } finally {
      endExclusive(submitLockRef);
      setSubmitting(false);
    }
  }

  const clientTab: ClientTab =
    menuSection === "historial"
      ? "servicios"
      : menuSection === "preguntas" ||
          menuSection === "ayuda" ||
          menuSection === "seguridad" ||
          menuSection === "ayuda-hub"
        ? "ayuda"
        : menuSection === "configuracion" || menuSection === "notificaciones"
          ? "perfil"
          : "pedir";

  function selectClientTab(tab: ClientTab) {
    setSelectedActiveServiceId(null);
    setRequestingAnother(false);
    setFlowStep("compose");
    if (tab === "pedir") {
      setMenuSection("ciudad");
      return;
    }
    if (tab === "servicios") {
      setMenuSection("historial");
      return;
    }
    if (tab === "ayuda") {
      setMenuSection("ayuda-hub");
      return;
    }
    setMenuSection("configuracion");
  }

  const tabBar = (
    <ClientTabBar
      active={clientTab}
      onChange={selectClientTab}
      badges={{
        servicios: activeClientServices.length,
        ayuda: supportUnread,
        perfil: unreadNotifications,
      }}
    />
  );

  if (menuSection === "ayuda-hub") {
    return (
      <View className="flex-1">
        <ClientHelpHubScreen
          onOpenFaq={() => setMenuSection("preguntas")}
          onOpenSupport={() => setMenuSection("ayuda")}
          onOpenSecurity={() => setMenuSection("seguridad")}
        />
        {tabBar}
      </View>
    );
  }

  if (menuSection === "preguntas") {
    return (
      <View className="flex-1">
        <ClientFaqScreen
          onBack={() => setMenuSection("ayuda-hub")}
          onOpenSupport={() => setMenuSection("ayuda")}
        />
        {tabBar}
      </View>
    );
  }

  if (menuSection === "ayuda") {
    return (
      <View className="flex-1">
        <SupportChatScreen onBack={() => setMenuSection("ayuda-hub")} />
        {tabBar}
      </View>
    );
  }

  if (menuSection === "seguridad") {
    return (
      <View className="flex-1">
        <ClientSecurityScreen
          onBack={() => setMenuSection("ayuda-hub")}
          {...(userCoords !== null
            ? { fallbackCenter: { lat: userCoords.lat, lng: userCoords.lng } }
            : {})}
        />
        {tabBar}
      </View>
    );
  }

  if (menuSection === "configuracion") {
    return (
      <View className="flex-1">
        <ClientSettingsScreen
          onOpenNotifications={() => setMenuSection("notificaciones")}
        />
        {tabBar}
      </View>
    );
  }

  if (
    menuSection === "notificaciones" ||
    (menuSection === "historial" &&
      (services === undefined || activeClientServices.length === 0))
  ) {
    return (
      <View className="flex-1" style={{ backgroundColor: LIGHT_COLORS.base }}>
        <MobilityHeader
          title={
            menuSection === "notificaciones" ? "Notificaciones" : "Servicios"
          }
          titleFontSize={menuSection === "historial" ? 22 : undefined}
          {...(menuSection === "notificaciones"
            ? { onBack: () => setMenuSection("configuracion") }
            : {})}
        />

        <ScrollView
          className="flex-1"
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 16,
            paddingBottom: insets.bottom + 24,
          }}
          showsVerticalScrollIndicator={false}
        >
          {message !== null && menuSection === "historial" && (
            <Text className="mb-3 text-center text-sm text-success">
              {message}
            </Text>
          )}
          {menuSection === "notificaciones" ? (
            <UiCard>
              <View className="mb-3 flex-row items-center justify-between">
                <TacticalStatus
                  label={`${unreadNotifications} sin leer`}
                  tone={unreadNotifications > 0 ? "active" : "idle"}
                />
                <TouchableOpacity
                  onPress={() => void markAllNotificationsAsRead()}
                >
                  <TacticalLabel tone="accent">
                    Marcar leídas
                  </TacticalLabel>
                </TouchableOpacity>
              </View>
              {(notifications ?? []).length === 0 ? (
                <UiEmpty title="Sin notificaciones." />
              ) : (
                (notifications ?? []).map((notification) => (
                  <View
                    key={notification._id}
                    className="mb-2 p-3"
                    style={{
                      backgroundColor: LIGHT_COLORS.surfaceSunken,
                      borderRadius: MOBILITY.radius.control,
                    }}
                  >
                    <TacticalLabel tone="text">
                      {notification.title}
                    </TacticalLabel>
                    <TacticalText size={11} className="mt-1">
                      {notification.message}
                    </TacticalText>
                  </View>
                ))
              )}
            </UiCard>
          ) : services === undefined ? (
            <ActivityIndicator color={LIGHT_COLORS.accent} />
          ) : finishedClientServices.length === 0 ? (
            <View style={{ alignItems: "center", paddingTop: 8 }}>
              <Image
                source={require("../../assets/images/historial-vacio.png")}
                accessibilityLabel="Sin servicios en el historial"
                resizeMode="contain"
                style={{ width: 240, height: 300, backgroundColor: "transparent" }}
              />
              <Text
                style={{
                  marginTop: 8,
                  textAlign: "center",
                  fontFamily: POPPINS.semibold,
                  fontSize: 18,
                  lineHeight: 24,
                  color: HERCOM_COLORS.text,
                }}
              >
                Aún no tienes servicios en tu historial
              </Text>
              <Text
                style={{
                  marginTop: 6,
                  textAlign: "center",
                  fontFamily: POPPINS.regular,
                  fontSize: 15,
                  lineHeight: 21,
                  color: HERCOM_COLORS.textMuted,
                  paddingHorizontal: 12,
                }}
              >
                Cuando completes un viaje, quedará registrado aquí.
              </Text>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => setMenuSection("ciudad")}
                accessibilityRole="button"
                accessibilityLabel="Pedir un servicio"
                style={{
                  marginTop: 20,
                  alignSelf: "stretch",
                  height: 52,
                  borderRadius: MOBILITY.radius.control,
                  backgroundColor: HERCOM_COLORS.primary,
                  alignItems: "center",
                  justifyContent: "center",
                  paddingHorizontal: 16,
                }}
              >
                <Text
                  style={{
                    fontFamily: POPPINS.bold,
                    fontSize: 17,
                    lineHeight: 22,
                    color: HERCOM_COLORS.white,
                  }}
                >
                  Pedir un servicio
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              {finishedClientServices.map((service) => (
                <ClientServiceCard
                  key={service._id}
                  service={service}
                  userLocation={userCoords}
                />
              ))}
            </>
          )}
        </ScrollView>
        {tabBar}
      </View>
    );
  }

  if (me === undefined) {
    return (
      <View
        className="flex-1 items-center justify-center"
        style={{ backgroundColor: HERCOM_COLORS.canvas }}
      >
        <ActivityIndicator color={HERCOM_COLORS.primary} />
      </View>
    );
  }

  // ——— Home: lista de viajes activos, luego el que elija ———
  if (
    menuSection === "historial" &&
    flowStep === "compose" &&
    !addressSearchActive &&
    pinField === null &&
    !requestingAnother &&
    services !== undefined &&
    activeClientServices.length > 0 &&
    selectedActiveService === undefined
  ) {
    return (
      <View className="flex-1" style={{ backgroundColor: HERCOM_COLORS.canvas }}>
        <MobilityHeader title="Servicios" />
        <ScrollView
          className="flex-1"
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 16,
            paddingBottom: 16,
          }}
          showsVerticalScrollIndicator={false}
        >
          {message !== null && (
            <Text
              style={{
                marginBottom: 12,
                textAlign: "center",
                fontFamily: POPPINS.medium,
                fontSize: 14,
                lineHeight: 20,
                color: HERCOM_COLORS.success,
              }}
            >
              {message}
            </Text>
          )}
          {activeClientServices.map((service) => {
            const canCancelRequest =
              (service.status === "pending" && service.driverId === undefined) ||
              (service.status === "assigned" &&
                service.advanceSentAt === undefined);
            return (
            <View
              key={service._id}
              style={{
                backgroundColor: HERCOM_COLORS.surface,
                borderRadius: MOBILITY.radius.card,
                borderWidth: 1,
                borderColor: HERCOM_COLORS.border,
                padding: 14,
                marginBottom: 10,
              }}
            >
            <ServiceOfferStar
              serviceId={service._id}
              pending={service.status === "pending"}
            />
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => {
                setMenuSection("ciudad");
                setSelectedActiveServiceId(service._id);
              }}
            >
              <View
                style={{
                  alignSelf: "flex-start",
                  backgroundColor: HERCOM_COLORS.primarySoft,
                  borderRadius: 999,
                  paddingHorizontal: 8,
                  paddingVertical: 2,
                }}
              >
                <Text style={{ fontFamily: POPPINS.semibold, fontSize: 13, color: HERCOM_COLORS.primary }}>
                  {clientServiceStatusLabel(service)}
                </Text>
              </View>
              {service.serviceType === "premium" ? (
                <View
                  style={{
                    alignSelf: "flex-start",
                    backgroundColor: "#EDE9FE",
                    borderRadius: 999,
                    paddingHorizontal: 8,
                    paddingVertical: 2,
                    marginTop: 6,
                  }}
                >
                  <Text
                    style={{
                      fontFamily: POPPINS.semibold,
                      fontSize: 13,
                      color: "#5B21B6",
                    }}
                  >
                    Premium
                  </Text>
                </View>
              ) : null}
              <View style={{ gap: 8, marginTop: 8 }}>
                <ClientRoutePoint
                  color={HERCOM_COLORS.success}
                  label="Recojo"
                  address={toPeopleAddress(service.origin.address)}
                  changed={service.originChangedAt !== undefined}
                  connected
                />
                <ClientRoutePoint
                  color={HERCOM_COLORS.primary}
                  label="Destino"
                  address={formatServiceStopsLabel(
                    {
                      ...service.destination,
                      address: toPeopleAddress(service.destination.address),
                    },
                    service.extraDestinations?.map((stop) => ({
                      ...stop,
                      address: toPeopleAddress(stop.address),
                    })),
                  )}
                />
              </View>
              {service.passengerName !== undefined && service.passengerName.trim() !== "" && (
                <Text
                  style={{
                    marginTop: 6,
                    fontFamily: POPPINS.medium,
                    fontSize: 13,
                    color: LIGHT_COLORS.text,
                  }}
                >
                  {service.forSelf === false
                    ? `Para ${service.passengerName}`
                    : service.passengerName}
                </Text>
              )}
            </TouchableOpacity>
            {canCancelRequest ? (
              <TouchableOpacity
                onPress={() => void handleCancelListedService(service._id)}
                disabled={cancellingServiceId === service._id}
                accessibilityRole="button"
                accessibilityLabel={
                  service.status === "pending"
                    ? "Cancelar solicitud"
                    : "Cancelar viaje"
                }
                style={{
                  marginTop: 12,
                  paddingVertical: 10,
                  alignItems: "center",
                  borderTopWidth: 1,
                  borderTopColor: HERCOM_COLORS.border,
                  opacity: cancellingServiceId === service._id ? 0.6 : 1,
                }}
              >
                <Text
                  style={{
                    fontFamily: POPPINS.semibold,
                    fontSize: 15,
                    lineHeight: 20,
                    color: HERCOM_COLORS.danger,
                  }}
                >
                  {cancellingServiceId === service._id
                    ? "Cancelando..."
                    : service.status === "pending"
                      ? "Cancelar solicitud"
                      : "Cancelar viaje"}
                </Text>
              </TouchableOpacity>
            ) : null}
            </View>
            );
          })}
          {finishedClientServices.length > 0 ? (
            <>
              <Text
                style={{
                  marginTop: 8,
                  marginBottom: 12,
                  fontFamily: POPPINS.bold,
                  fontSize: 18,
                  color: HERCOM_COLORS.text,
                }}
              >
                Historial
              </Text>
              {finishedClientServices.map((service) => (
                <ClientServiceCard
                  key={service._id}
                  service={service}
                  userLocation={userCoords}
                />
              ))}
            </>
          ) : null}
        </ScrollView>
        <View
          style={{
            paddingHorizontal: 16,
            paddingTop: 12,
            paddingBottom: 12,
            backgroundColor: HERCOM_COLORS.canvas,
            borderTopWidth: 1,
            borderTopColor: HERCOM_COLORS.border,
          }}
        >
          <TouchableOpacity
            onPress={() => {
              setMenuSection("ciudad");
              setRequestingAnother(true);
              setFlowStep("compose");
            }}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Pedir otro servicio"
            style={{
              height: 56,
              borderRadius: 16,
              backgroundColor: HERCOM_COLORS.primary,
              opacity: 1,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              paddingHorizontal: 16,
            }}
          >
            <Text
              style={{
                marginRight: 8,
                fontFamily: POPPINS.bold,
                fontSize: 22,
                lineHeight: 26,
                color: HERCOM_COLORS.white,
              }}
            >
              +
            </Text>
            <Text
              style={{
                fontFamily: POPPINS.bold,
                fontSize: 17,
                lineHeight: 22,
                color: HERCOM_COLORS.white,
              }}
            >
              Pedir otro servicio
            </Text>
          </TouchableOpacity>
        </View>
        {tabBar}
      </View>
    );
  }

  if (
    menuSection === "ciudad" &&
    selectedActiveService !== undefined &&
    selectedActiveService.status === "arrived_pickup" &&
    flowStep === "compose" &&
    !addressSearchActive
  ) {
    return (
      <View className="flex-1">
        <ClientDriverArrivedView
          service={selectedActiveService}
          onBack={() => {
            setSelectedActiveServiceId(null);
            setMenuSection("historial");
          }}
          onShareArrival={() => setArrivedShareOpen(true)}
        />
        <LiveTripMapModal
          visible={arrivedShareOpen}
          serviceId={selectedActiveService._id}
          onClose={() => setArrivedShareOpen(false)}
          title="Compartir llegada"
        />
      </View>
    );
  }

  if (
    menuSection === "ciudad" &&
    selectedActiveService !== undefined &&
    flowStep === "compose" &&
    !addressSearchActive
  ) {
    return (
      <View className="flex-1">
        <MapScreenLayout
          map={
            <MapView
              ref={homeMapRef}
              style={{ flex: 1 }}
              provider={Platform.OS === "android" ? PROVIDER_GOOGLE : undefined}
              initialRegion={homeMapRegion}
              showsUserLocation={false}
              showsMyLocationButton={false}
              loadingEnabled
              loadingIndicatorColor={HERCOM_COLORS.primary}
            />
          }
          mapOverlay={
            <MapPositionLoadingOverlay visible={showMapLoadingOverlay} />
          }
          topOverlay={
            <View className="flex-row items-center gap-3">
              <FloatingCircleButton
                accessibilityLabel="Volver a tus servicios"
                onPress={() => {
                  setSelectedActiveServiceId(null);
                  setMenuSection("historial");
                }}
              >
                <Ionicons name="chevron-back" size={26} color={HERCOM_COLORS.text} />
              </FloatingCircleButton>
              <View className="flex-1" />
              <HelpFab
                fallbackCenter={
                  userCoords !== null
                    ? { lat: userCoords.lat, lng: userCoords.lng }
                    : undefined
                }
              />
            </View>
          }
          bottomSheet={
            <ClientActiveTripSheet
              service={selectedActiveService}
              sheetHeight={homeSheetHeight}
            >
              <ClientServiceCard
                service={selectedActiveService}
                embedInTripSheet
                userLocation={userCoords}
              />
            </ClientActiveTripSheet>
          }
        />
      </View>
    );
  }

  const recentDestinations = recentDestinationsFromServices(services);
  const savedPlaceRows = (savedPlaces ?? []).map((place): HomeSavedPlace => {
    const label = splitPlaceLabel(place.address);
    return {
      id: place._id,
      kind: place.kind,
      label: place.label,
      address: place.address,
      lat: place.lat,
      lng: place.lng,
      title: label.title,
      ...(label.subtitle !== undefined ? { subtitle: label.subtitle } : {}),
    };
  });
  const homePlace = savedPlaceRows.find((place) => place.kind === "home") ?? null;
  const favoritePlaces = savedPlaceRows.filter((place) => place.kind === "favorite");

  async function persistSavedPlace(
    action: () => Promise<unknown>,
    fallback: string,
  ) {
    try {
      await action();
    } catch (saveError) {
      throw new Error(convexErrorMessage(saveError, fallback));
    }
  }
  const pinCenter =
    pinField === "origin"
      ? originLat !== null && originLng !== null
        ? { lat: originLat, lng: originLng }
        : (userCoords ?? {
            lat: LIMA_REGION.latitude,
            lng: LIMA_REGION.longitude,
          })
      : destination.lat !== null && destination.lng !== null
        ? { lat: destination.lat, lng: destination.lng }
        : (userCoords ??
          (originLat !== null && originLng !== null
            ? { lat: originLat, lng: originLng }
            : {
                lat: LIMA_REGION.latitude,
                lng: LIMA_REGION.longitude,
              }));

  if (flowStep === "compose" && pinField !== null) {
    return (
      <View className="flex-1">
        <PinPickerScreen
          initialCenter={pinCenter}
          point={pinField === "origin" ? "origin" : "destination"}
          userLocation={userCoords}
          showsUserLocation={false}
          onCancel={() => setPinField(null)}
          onConfirm={applyPinResult}
        />
      </View>
    );
  }

  // ——— Paso 1: mapa + sheet solicitud ———
  if (flowStep === "compose") {
    const addressSearchSheet = (
      <View className="flex-1" style={{ paddingBottom: keyboardHeight }}>
        <Animated.View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            backgroundColor: "rgba(11, 11, 12, 0.45)",
            opacity: routeScrimOpacity,
          }}
        />
        <View className="flex-1 justify-end">
        <Animated.View style={{ transform: [{ translateY: routeSheetRise }] }}>
        <MobilitySheet height={addressSheetHeight}>
          <View className="flex-row items-center px-2 pb-2">
            <View style={{ width: 44 }} />
            <Text
              style={{
                flex: 1,
                textAlign: "center",
                fontFamily: POPPINS.bold,
                fontSize: 18,
                color: HERCOM_COLORS.text,
              }}
            >
              Introduce tu ruta
            </Text>
            <TouchableOpacity
              onPress={closeAddressSearch}
              accessibilityLabel="Cerrar"
              className="h-11 w-11 items-center justify-center"
              hitSlop={8}
            >
              <CloseGlyph size={20} color={LIGHT_COLORS.steel} />
            </TouchableOpacity>
          </View>
          <ScrollView
                ref={sheetScrollRef}
                className="flex-1"
                keyboardShouldPersistTaps="always"
                keyboardDismissMode="none"
                nestedScrollEnabled
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{
                  paddingHorizontal: 16,
                  paddingBottom: insets.bottom + 24,
                }}
              >
                <View className="mb-3">
                  <AddressAutocomplete
                    value={origin}
                    onChangeText={(value) => {
                      setOrigin(value);
                      setOriginLat(null);
                      setOriginLng(null);
                      setOriginPlaceId(null);
                    }}
                    onPlaceSelected={(place) => {
                      applySelectedPlace(place, {
                        setAddress: setOrigin,
                        setLat: setOriginLat,
                        setLng: setOriginLng,
                        setPlaceId: setOriginPlaceId,
                      });
                      setDepartment(place.department ?? department);
                      if (place.province !== undefined) {
                        setProvince(place.province);
                      }
                      if (place.district !== undefined) {
                        setDistrict(place.district);
                      }
                      if (editingFromConfirm) {
                        setEditingFromConfirm(false);
                      }
                    }}
                    onPlaceCleared={() => {
                      setOriginLat(null);
                      setOriginLng(null);
                      setOriginPlaceId(null);
                    }}
                    expandedList
                    keepActiveOnBlur
                    autoFocus={routeAutofocus && addressSearchField === "origin"}
                    placeholder="Tu ubicación"
                    region={addressRegion}
                    gpsCenter={gpsBias}
                    disabled={submitting || locationLoading || originResolving}
                    selectedPlaceId={originPlaceId}
                    resolvingLocation={
                      originResolving ||
                      (pickupResolving &&
                        origin.trim() === "" &&
                        originLat === null)
                    }
                    routeChrome={{
                      caption: "De",
                      active: addressSearchField === "origin",
                      onActivate: () => setAddressSearchField("origin"),
                      onOpenMap: () => openPinPicker("origin"),
                    }}
                  />
                </View>

                <View className="mb-3">
                  <AddressAutocomplete
                    value={destination.address}
                    onChangeText={(value) => {
                      updateDestinationDraft(null, () =>
                        addressDraftFromText(value),
                      );
                    }}
                    onPlaceSelected={(place) => {
                      updateDestinationDraft(null, () =>
                        addressDraftFromPlace(place),
                      );
                      if (department === "") {
                        setDepartment(place.department ?? "");
                      }
                      if (place.province !== undefined && province === "") {
                        setProvince(place.province);
                      }
                      if (place.district !== undefined && district === "") {
                        setDistrict(place.district);
                      }
                    }}
                    onPlaceResolved={() => {
                      setRouteAutofocus(false);
                      setError(null);
                    }}
                    onPlaceCleared={() => {
                      updateDestinationDraft(null, (current) => ({
                        ...current,
                        lat: null,
                        lng: null,
                        placeId: null,
                      }));
                    }}
                    expandedList
                    keepActiveOnBlur
                    autoFocus={
                      routeAutofocus && addressSearchField === "destination"
                    }
                    placeholder="A"
                    region={addressRegion}
                    gpsCenter={gpsBias}
                    disabled={submitting || destinationResolving}
                    selectedPlaceId={destination.placeId}
                    resolvingLocation={destinationResolving}
                    routeSuggestions
                    regionMatchMode="destination"
                    pickupRegion={{
                      department,
                      ...(province !== "" ? { province } : {}),
                      ...(district !== "" ? { district } : {}),
                    }}
                    routeChrome={{
                      caption: "A",
                      active: addressSearchField === "destination",
                      onActivate: () => setAddressSearchField("destination"),
                      onOpenMap: () => openPinPicker("destination"),
                    }}
                  />
                </View>

          </ScrollView>
          {error !== null && !destinationResolving ? (
            <Text
              style={{
                paddingHorizontal: 16,
                paddingTop: 8,
                textAlign: "center",
                fontFamily: POPPINS.medium,
                fontSize: 13,
                color: HERCOM_COLORS.danger,
              }}
            >
              {error}
            </Text>
          ) : null}
          {canContinue ? (
            <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
              <TouchableOpacity
                activeOpacity={0.85}
                disabled={submitting}
                onPress={handleContinueToConfirm}
                accessibilityRole="button"
                accessibilityLabel="Continuar"
                style={{
                  height: 52,
                  borderRadius: MOBILITY.radius.control,
                  backgroundColor: HERCOM_COLORS.primary,
                  alignItems: "center",
                  justifyContent: "center",
                  paddingHorizontal: 16,
                }}
              >
                <Text
                  style={{
                    fontFamily: POPPINS.bold,
                    fontSize: 17,
                    lineHeight: 22,
                    color: HERCOM_COLORS.white,
                  }}
                >
                  Continuar
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </MobilitySheet>
        </Animated.View>
        </View>
      </View>
    );

    return (
      <View className="flex-1">
        {addressSearchActive ? (
          <View className="flex-1" style={{ backgroundColor: HERCOM_COLORS.mapFallback }}>
            <MapView
              ref={homeMapRef}
              style={{ flex: 1 }}
              provider={Platform.OS === "android" ? PROVIDER_GOOGLE : undefined}
              initialRegion={homeMapRegion}
              showsUserLocation={false}
              showsMyLocationButton={false}
            >
              {showsBlueDot && userCoords !== null && (
                <UserLocationDot latitude={userCoords.lat} longitude={userCoords.lng} />
              )}
            </MapView>
            <MapPositionLoadingOverlay visible={showMapLoadingOverlay} />
            {addressSearchSheet}
          </View>
        ) : (
          <MapScreenLayout
            map={
              <SafePaddedMap
                ref={homeMapRef}
                style={{ flex: 1 }}
                provider={Platform.OS === "android" ? PROVIDER_GOOGLE : undefined}
                initialRegion={homeMapRegion}
                showsUserLocation={false}
                showsMyLocationButton={false}
                loadingEnabled
                loadingIndicatorColor={HERCOM_COLORS.primary}
                mapPadding={{
                  top: insets.top + 56,
                  bottom: homePanelCollapsedHeight + 8,
                  left: 16,
                  right: 16,
                }}
              >
                {showsBlueDot && userCoords !== null && (
                  <UserLocationDot latitude={userCoords.lat} longitude={userCoords.lng} />
                )}
              </SafePaddedMap>
            }
            mapOverlay={
              <MapPositionLoadingOverlay visible={showMapLoadingOverlay} />
            }
            topOverlay={
              <View className="flex-row items-center gap-3">
                {/*
                  Waze: en el home no mostramos el origen; se define al buscar destino o en confirmar.
                {origin.trim() !== "" ? (
                  <LocationChip
                    label="De dónde"
                    address={toPeopleAddress(origin)}
                    onPress={() => openAddressSearch("origin")}
                  />
                ) : (
                  <View className="flex-1" />
                )}
                */}
                <View className="flex-1" />
                <HelpFab
                  fallbackCenter={
                    userCoords !== null
                      ? { lat: userCoords.lat, lng: userCoords.lng }
                      : undefined
                  }
                />
              </View>
            }
            bottomSheet={
              <HomeRequestSheet
                  collapsedHeight={homePanelCollapsedHeight}
                  expandedTop={homePanelExpandedTop}
                  originTitle={homeOriginTitle}
                  {...(origin.trim() !== ""
                    ? { originSubtitle: "Tu ubicación actual" }
                    : {})}
                  onOriginPress={() => openAddressSearch("origin")}
                  recents={recentDestinations}
                  home={homePlace}
                  favorites={favoritePlaces}
                  placesReady={savedPlaces !== undefined}
                  addressRegion={addressRegion}
                  {...(gpsBias !== undefined ? { gpsCenter: gpsBias } : {})}
                  error={error}
                  bottomInset={8}
                  onSearchPress={() => openAddressSearch("origin")}
                  onLocateHome={() => setPinField("home")}
                  onSetHome={(place) =>
                    persistSavedPlace(
                      () =>
                        setSavedHome({
                          label: "Casa",
                          address: place.address,
                          lat: place.lat,
                          lng: place.lng,
                        }),
                      "No se pudo guardar tu casa.",
                    )
                  }
                  onSaveFavorite={(place) =>
                    persistSavedPlace(
                      () =>
                        saveFavoritePlace({
                          address: place.address,
                          lat: place.lat,
                          lng: place.lng,
                          label: place.label,
                        }),
                      "No se pudo guardar el favorito.",
                    )
                  }
                  onRemovePlace={(placeId) =>
                    persistSavedPlace(
                      () => removeSavedPlace({ placeId }),
                      "No se pudo quitar el lugar.",
                    )
                  }
                  onSelectRecent={selectSavedDestination}
                />
            }
          />
        )}
        {!addressSearchActive &&
          (locationPrompt === "ask" ||
            locationPrompt === "blocked" ||
            locationPrompt === "gps-off") && (
            <LocationAccessPrompt
              mode={locationPrompt}
              loading={locationLoading}
              onAllow={() => void handleAllowLocation()}
              onDismiss={() => setLocationPrompt("hidden")}
            />
          )}
        {!addressSearchActive ? tabBar : null}
      </View>
    );
  }

  // ——— Paso 2: mapa + horas / tarifa ———
  return (
    <View className="flex-1">
      <MapScreenLayout
        map={
          <SafePaddedMap
            style={{ flex: 1 }}
            provider={Platform.OS === "android" ? PROVIDER_GOOGLE : undefined}
            initialRegion={confirmMapRegion}
            mapType="standard"
            showsUserLocation={false}
            showsMyLocationButton={false}
            loadingEnabled
            loadingIndicatorColor={HERCOM_COLORS.primary}
            loadingBackgroundColor={HERCOM_COLORS.mapFallback}
            mapPadding={{
              top: insets.top + 56,
              right: 16,
              bottom: confirmSheetHeight + 12,
              left: 16,
            }}
          >
            {originLat !== null && originLng !== null && (
              <Marker
                coordinate={{ latitude: originLat, longitude: originLng }}
                title="Recojo"
                pinColor={HERCOM_COLORS.success}
                tracksViewChanges={false}
              />
            )}
            {destination.lat !== null && destination.lng !== null && (
              <Marker
                coordinate={{
                  latitude: destination.lat,
                  longitude: destination.lng,
                }}
                title="Destino"
                pinColor={HERCOM_COLORS.primary}
                tracksViewChanges={false}
              />
            )}
          </SafePaddedMap>
        }
        topOverlay={
          <View className="flex-row items-center gap-3">
            <FloatingCircleButton
              accessibilityLabel="Volver"
              onPress={() => {
                setFlowStep("compose");
                setError(null);
              }}
            >
              <Ionicons name="chevron-back" size={26} color={HERCOM_COLORS.text} />
            </FloatingCircleButton>
            <View className="flex-1" />
            <HelpFab
              fallbackCenter={
                originLat !== null && originLng !== null
                  ? { lat: originLat, lng: originLng }
                  : undefined
              }
            />
          </View>
        }
        bottomSheet={
          <MobilitySheet height={confirmSheetHeight}>
            <ScrollView
              style={{ flex: 1 }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{
                paddingHorizontal: 20,
                paddingBottom: 12,
              }}
            >
              <Text
                style={{
                  fontFamily: POPPINS.bold,
                  fontSize: 28,
                  lineHeight: 32,
                  color: HERCOM_COLORS.text,
                  marginBottom: 12,
                }}
              >
                Confirmar viaje
              </Text>

          <View
            style={{
              backgroundColor: HERCOM_COLORS.surface,
              borderRadius: MOBILITY.radius.card,
              borderWidth: 1,
              borderColor: HERCOM_COLORS.border,
              padding: 14,
              marginBottom: 16,
            }}
          >
            <TouchableOpacity
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Editar punto de recojo"
              onPress={() => {
                setEditingFromConfirm(true);
                setFlowStep("compose");
                setError(null);
                setAddressSearchField("origin");
              }}
            >
              <ClientRoutePoint
                color={HERCOM_COLORS.success}
                label="Recojo"
                address={toPeopleAddress(origin)}
                connected
              />
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Editar destino"
              onPress={() => {
                setEditingFromConfirm(true);
                setFlowStep("compose");
                setError(null);
                setAddressSearchField("destination");
              }}
            >
              <ClientRoutePoint
                color={HERCOM_COLORS.primary}
                label="Destino"
                address={formatServiceStopsLabel(
                  {
                    ...toServiceLocation(destination),
                    address: toPeopleAddress(destination.address),
                  },
                  extraDestinations.map((stop) => ({
                    ...toServiceLocation(stop),
                    address: toPeopleAddress(stop.address),
                  })),
                )}
              />
            </TouchableOpacity>
          </View>

          <ServiceSchedulePicker
            day={pickupDay}
            time={scheduledPickupAt}
            onChangeDay={(nextDay) => {
              setPickupDay(nextDay);
              setScheduledPickupAt(null);
            }}
            onChangeTime={setScheduledPickupAt}
            disabled={submitting}
            rateHint={nightRateHint}
          />

          <Text
            style={{
              fontFamily: POPPINS.semibold,
              fontSize: 16,
              color: HERCOM_COLORS.text,
              marginBottom: 12,
            }}
          >
            ¿Cuánto tiempo necesitas?
          </Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginBottom: 16 }}
            contentContainerStyle={{ gap: 8 }}
          >
            {SERVICE_HOUR_OPTIONS.map((hours) => {
              const selected = serviceHours === hours;
              return (
                <TouchableOpacity
                  key={hours}
                  onPress={() => setServiceHours(hours)}
                  style={{
                    backgroundColor: selected ? HERCOM_COLORS.primary : "#F3F4F6",
                    borderRadius: 16,
                    paddingHorizontal: 16,
                    paddingVertical: 12,
                    minWidth: 72,
                  }}
                >
                  <Text
                    style={{
                      textAlign: "center",
                      fontFamily: POPPINS.bold,
                      fontSize: 16,
                      color: selected ? HERCOM_COLORS.white : HERCOM_COLORS.text,
                    }}
                  >
                    {hours}h
                  </Text>
                  <Text
                    style={{
                      marginTop: 2,
                      textAlign: "center",
                      fontFamily: POPPINS.medium,
                      fontSize: 13,
                      color: selected
                        ? "rgba(255,255,255,0.9)"
                        : HERCOM_COLORS.textMuted,
                    }}
                  >
                    {currencySymbol}
                    {hours * effectiveHourlyRate}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <Text
            style={{
              fontFamily: POPPINS.semibold,
              fontSize: 16,
              color: HERCOM_COLORS.text,
              marginBottom: 8,
            }}
          >
            ¿Para quién es el servicio?
          </Text>
          <View style={{ flexDirection: "row", gap: 8, marginBottom: forSelf === false ? 12 : 16 }}>
            {(
              [
                { value: true, label: "Para mí" },
                { value: false, label: "Otra persona" },
              ] as const
            ).map((option) => {
              const selected = forSelf === option.value;
              return (
                <TouchableOpacity
                  key={option.label}
                  onPress={() => setForSelf(option.value)}
                  style={{
                    flex: 1,
                    borderRadius: 16,
                    paddingVertical: 12,
                    backgroundColor: selected ? HERCOM_COLORS.primary : "#F3F4F6",
                  }}
                >
                  <Text
                    style={{
                      textAlign: "center",
                      fontFamily: POPPINS.semibold,
                      fontSize: 15,
                      color: selected ? HERCOM_COLORS.white : HERCOM_COLORS.text,
                    }}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          {forSelf === false && (
            <>
          <TacticalInput
            label="Nombre"
            value={passengerName}
            onChangeText={setPassengerName}
            placeholder="Nombre de la persona"
            autoCapitalize="words"
            containerClassName="mb-3"
            style={confirmFieldStyle}
          />
          <TacticalInput
            label="Teléfono"
            value={passengerPhone}
            onChangeText={setPassengerPhone}
            placeholder="Teléfono"
            keyboardType="phone-pad"
            containerClassName="mb-3"
            style={confirmFieldStyle}
          />
            </>
          )}

          <View
            style={{
              flexDirection: "row",
              alignItems: "flex-end",
              justifyContent: "space-between",
              backgroundColor: HERCOM_COLORS.primarySoft,
              borderRadius: 20,
              paddingHorizontal: 16,
              paddingVertical: 14,
              marginBottom: 12,
            }}
          >
            <View style={{ flex: 1, marginRight: 12 }}>
              <Text
                style={{
                  fontFamily: POPPINS.medium,
                  fontSize: 13,
                  color: HERCOM_COLORS.textSecondary,
                }}
              >
                Tarifa estimada
              </Text>
              {serviceHours === null || scheduledPickupAt === null || pickupDay === null ? (
                <Text
                  style={{
                    marginTop: 2,
                    fontFamily: POPPINS.semibold,
                    fontSize: 16,
                    lineHeight: 22,
                    color: HERCOM_COLORS.textMuted,
                  }}
                >
                  Elige la fecha, la hora y el tiempo
                </Text>
              ) : promoPreview !== undefined && promoPreview !== null ? (
                <View style={{ marginTop: 2, gap: 4 }}>
                  <DiscountedPrice
                    price={promoPreview.basePrice}
                    original={listPrice}
                    size={28}
                  />
                  <DiscountTag
                    rate={promoPreview.discountRate}
                    label={promoPreview.promotionName}
                  />
                </View>
              ) : (
                <Text
                  style={{
                    marginTop: 2,
                    fontFamily: POPPINS.bold,
                    fontSize: 28,
                    lineHeight: 34,
                    color: HERCOM_COLORS.text,
                    fontVariant: ["tabular-nums"],
                  }}
                >
                  {currencySymbol}
                  {listPrice.toFixed(0)}
                </Text>
              )}
            </View>
            <Text
              style={{
                fontFamily: POPPINS.medium,
                fontSize: 13,
                color: HERCOM_COLORS.textMuted,
                paddingBottom: 4,
              }}
            >
              {serviceHours !== null
                ? `${serviceHours}h × ${currencySymbol}${effectiveHourlyRate}`
                : ""}
            </Text>
          </View>

          <TacticalInput
            value={notes}
            onChangeText={setNotes}
            placeholder="Notas (opcional)"
            containerClassName="mb-1"
            style={confirmFieldStyle}
          />
            </ScrollView>
            <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
              {error !== null && (
                <TacticalText
                  size={13}
                  className="mb-2 text-center"
                  style={{ color: LIGHT_COLORS.danger }}
                >
                  {error}
                </TacticalText>
              )}
              <TouchableOpacity
                activeOpacity={0.85}
                disabled={submitting || !canSearchDrivers}
                onPress={() => void handleSubmit()}
                accessibilityRole="button"
                accessibilityLabel="Buscar choferes"
                accessibilityState={{ disabled: !canSearchDrivers }}
                style={{
                  height: 56,
                  borderRadius: 16,
                  backgroundColor: HERCOM_COLORS.primary,
                  opacity: submitting || !canSearchDrivers ? 0.4 : 1,
                  alignItems: "center",
                  justifyContent: "center",
                  paddingHorizontal: 16,
                }}
              >
                {submitting ? (
                  <ActivityIndicator color={HERCOM_COLORS.white} />
                ) : (
                  <Text
                    style={{
                      fontFamily: POPPINS.bold,
                      fontSize: 17,
                      lineHeight: 22,
                      color: HERCOM_COLORS.white,
                    }}
                  >
                    Buscar choferes
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </MobilitySheet>
        }
      />
    </View>
  );
}
