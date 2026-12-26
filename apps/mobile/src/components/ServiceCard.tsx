import { memo, useEffect, useRef, useState } from "react";
import { Platform, Pressable, Text, TextInput, TouchableOpacity, View } from "react-native";
import { useMutation, useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import type { Doc, Id } from "@proyecto/backend/dataModel";
import { PassengerBanner } from "./PassengerBanner";
import { SlideToConfirm } from "./SlideToConfirm";
import { TripSecurityPin } from "./mobility/TripSecurityPin";
import { TripChatSheet } from "./TripChatSheet";
import { TripCallRoundAction } from "./TripCallRoundAction";
import { DrawerIcon } from "./DrawerIcons";
import {
  ErrorText,
  PillButton,
  RoundAction,
  SoftGroup,
  StatusPill,
} from "./driver/driverUi";
import { toPeopleAddress } from "../lib/googleGeocoding";
import { openWazeNavigation } from "../lib/wazeNavigation";
import { canShareLiveTrip } from "../lib/serviceStatus";
import { canUseTripChat } from "../lib/tripCallWindow";
import { useAppTheme } from "../contexts/ThemeContext";
import { HERCOM_COLORS, POPPINS, TABULAR } from "../constants/theme";
import { driverFacingTripMoney } from "@proyecto/backend/driverFare";
import { DiscountTag, discountTitle, OfferCommission } from "./FirstTripsFare";
import { DriverExtensionCard } from "./DriverExtensionCard";
import { ServiceScheduleNotice } from "./ServiceScheduleNotice";
import { clientAdvanceAmount, clientBalanceDue } from "../lib/clientServiceMoney";
import {
  canLeaveForPickupAt,
  formatPickupGraceCountdown,
  formatPickupGraceMinutes,
  getPickupGraceState,
  PICKUP_LEAVE_LEAD_MS,
} from "../lib/pickupLeaveWindow";
import { PickupLeaveWindowNotice } from "./PickupLeaveWindowNotice";
import { formatScheduledPickup } from "../lib/scheduledPickup";
import {
  clearPickupCodeDraft,
  readPickupCodeDraft,
  writePickupCodeDraft,
} from "../lib/pickupCodeDraft";
import { convexErrorMessage } from "../lib/convexErrorMessage";

const HEADLINES: Partial<Record<Doc<"services">["status"], string>> = {
  assigned: "Viaje confirmado",
  heading_to_pickup: "Ve al punto de recojo",
  arrived_pickup: "Estás en el punto de recojo",
  in_progress: "Viaje en curso",
  en_route: "Viaje en curso",
  arrived_destination: "Llegaste al destino",
};

type Props = {
  service: Doc<"services">;
  onOpenChecklist?: (serviceId: Id<"services">) => void;
  onOpenLiveMap?: (serviceId: Id<"services">) => void;
  /** Tras finalizar: valorar cliente e ir a Ingresos. */
  onTripFinished?: (serviceId: Id<"services">) => void;
};

function soles(amount: number): string {
  return Number.isInteger(amount) ? `S/ ${amount}` : `S/ ${amount.toFixed(2)}`;
}

/** Contenido del viaje activo del chofer dentro de la hoja inferior del mapa. */
export const ServiceCard = memo(function ServiceCard({
  service,
  onOpenChecklist,
  onOpenLiveMap,
  onTripFinished,
}: Props) {
  const { colors } = useAppTheme();
  const [securityCodeInput, setSecurityCodeInput] = useState(() =>
    readPickupCodeDraft(service._id),
  );

  useEffect(() => {
    setSecurityCodeInput(readPickupCodeDraft(service._id));
  }, [service._id]);

  function updateSecurityCode(next: string) {
    setSecurityCodeInput(next);
    writePickupCodeDraft(service._id, next);
  }
  const [tripStarting, setTripStarting] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [advanceConfirming, setAdvanceConfirming] = useState(false);
  const [busyAction, setBusyAction] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [slideResetCounter, setSlideResetCounter] = useState(0);
  const [now, setNow] = useState(Date.now());

  const updateStatus = useMutation(api.services.updateStatus);
  const confirmAdvanceReceived = useMutation(api.services.confirmAdvanceReceived);
  const startTripWithCode = useMutation(api.services.startTripWithCode);
  const arriveAtCurrentStop = useMutation(api.services.arriveAtCurrentStop);
  const pickupChecklist = useQuery(api.serviceChecklists.getForMyService, {
    serviceId: service._id,
  });

  const securityCodeDigits = securityCodeInput.replace(/\D/g, "").slice(0, 4);
  const canStartTrip = securityCodeDigits.length === 4;
  const checklistComplete =
    pickupChecklist !== null &&
    pickupChecklist !== undefined &&
    pickupChecklist.hasPropertyCard &&
    pickupChecklist.hasSoat &&
    pickupChecklist.hasTechnicalInspection === true;

  const price = service.offeredPrice ?? service.totalPrice;
  const fare = driverFacingTripMoney(service);
  const advanceAmount = clientAdvanceAmount(service);
  const advanceSentByClient = service.advanceSentAt !== undefined;
  const advanceConfirmed = service.advanceConfirmedAt !== undefined;
  const leaveWindowOpen = canLeaveForPickupAt(service.scheduledPickupAt, now);
  const canLeaveForPickup =
    advanceConfirmed && !advanceConfirming && leaveWindowOpen;
  const waitingForLeaveWindow = advanceConfirmed && !leaveWindowOpen;
  const serviceStops = [service.destination, ...(service.extraDestinations ?? [])];
  const currentStopIndex = service.currentStopIndex ?? 0;
  const currentStop = serviceStops[Math.min(currentStopIndex, serviceStops.length - 1)]!;
  const firstNavigationStop = serviceStops[0]!;
  const totalStops = serviceStops.length;
  const isRunning = service.status === "in_progress" || service.status === "en_route";
  const atFinalStop = service.status === "arrived_destination";
  const balanceDue = clientBalanceDue(service);
  const beforePickup =
    service.status === "assigned" ||
    service.status === "heading_to_pickup" ||
    service.status === "arrived_pickup";
  const hideCornerFare = isRunning || service.status === "arrived_destination";
  const canShareTrip = canShareLiveTrip(service.status);
  const canChatWithClient = canUseTripChat(service.status);

  useEffect(() => {
    if (!canChatWithClient) {
      setChatOpen(false);
    }
  }, [canChatWithClient]);
  useEffect(() => {
    if (service.status !== "assigned" || service.scheduledPickupAt === undefined) {
      return;
    }
    const timer = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(timer);
  }, [service.status, service.scheduledPickupAt]);
  useEffect(() => {
    if (service.status !== "arrived_pickup" || service.arrivedPickupAt === undefined) {
      return;
    }
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [service.status, service.arrivedPickupAt]);
  const navigationTarget =
    service.status === "heading_to_pickup"
      ? service.origin
      : isRunning
        ? currentStop
        : null;

  const leaveOpensAt =
    service.scheduledPickupAt !== undefined
      ? service.scheduledPickupAt - PICKUP_LEAVE_LEAD_MS
      : undefined;
  const subtitle =
    service.status === "assigned"
      ? advanceConfirmed
        ? waitingForLeaveWindow
          ? "Anticipo recibido."
          : "Anticipo recibido. Ya puedes salir."
        : advanceSentByClient
          ? `Cobra ${soles(advanceAmount)} y pulsa Recibí antes de salir.`
          : "Espera a que el cliente confirme el anticipo en su app."
      : service.status === "heading_to_pickup"
        ? "Confirma al llegar al punto de recojo."
        : service.status === "arrived_pickup"
          ? service.arrivedPickupAt !== undefined
            ? (() => {
                const grace = getPickupGraceState(service.arrivedPickupAt, now);
                return grace.phase === "grace"
                  ? `Espera del cliente: ${formatPickupGraceMinutes(grace.graceRemainingMs)} (${formatPickupGraceCountdown(grace.graceRemainingMs)}).`
                  : `Tiempo de servicio en curso desde hace ${formatPickupGraceCountdown(grace.serviceElapsedMs)}.`;
              })()
            : "Completa el checklist y el código del cliente."
          : isRunning
            ? `Parada ${currentStopIndex + 1} de ${totalStops}`
            : service.status === "arrived_destination"
              ? "Confirma el cierre del servicio."
              : "";

  async function run(action: () => Promise<unknown>, fallback: string) {
    setActionError(null);
    setBusyAction(true);
    try {
      await action();
    } catch (error) {
      setActionError(convexErrorMessage(error, fallback));
    } finally {
      setBusyAction(false);
    }
  }

  async function handleConfirmAdvance() {
    setActionError(null);
    setAdvanceConfirming(true);
    try {
      await confirmAdvanceReceived({ serviceId: service._id });
    } catch (error) {
      setActionError(
        convexErrorMessage(error, "No se pudo confirmar el anticipo."),
      );
    } finally {
      setAdvanceConfirming(false);
    }
  }

  async function handleSlideStartTrip() {
    if (!canStartTrip || !checklistComplete) {
      setActionError(
        checklistComplete
          ? "Ingresa el código de seguridad del cliente."
          : "Completa el checklist antes de iniciar.",
      );
      setSlideResetCounter((prev) => prev + 1);
      return;
    }
    setActionError(null);
    setTripStarting(true);
    try {
      await startTripWithCode({ serviceId: service._id, code: securityCodeDigits });
      clearPickupCodeDraft(service._id);
      await openWazeNavigation(firstNavigationStop);
    } catch (error) {
      setActionError(
        convexErrorMessage(error, "No se pudo iniciar el viaje."),
      );
      setSlideResetCounter((prev) => prev + 1);
    } finally {
      setTripStarting(false);
    }
  }

  async function handleSlideFinish() {
    setActionError(null);
    setFinishing(true);
    try {
      await updateStatus({ serviceId: service._id, status: "finished" });
      onTripFinished?.(service._id);
    } catch (error) {
      setActionError(
        convexErrorMessage(error, "No se pudo finalizar el viaje."),
      );
      setSlideResetCounter((prev) => prev + 1);
    } finally {
      setFinishing(false);
    }
  }

  return (
    <View style={{ paddingTop: 4, paddingBottom: 16 }}>
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: POPPINS.bold, fontSize: 24, lineHeight: 30, color: colors.textStrong }}>
            {HEADLINES[service.status] ?? "Servicio"}
          </Text>
          {subtitle !== "" && (
            <Text style={{ marginTop: 2, fontFamily: POPPINS.regular, fontSize: 15, color: colors.text }}>
              {subtitle}
            </Text>
          )}
        </View>
        {!hideCornerFare &&
          (service.status !== "arrived_pickup" && fare.discounted ? (
            <View style={{ alignItems: "flex-end", gap: 4 }}>
              <OfferCommission offer={fare.offer} commission={fare.commission} size={24} align="flex-end" />
              <DiscountTag rate={fare.discountRate} label={discountTitle(service)} align="flex-end" />
            </View>
          ) : (
            <Text style={{ fontFamily: POPPINS.bold, fontSize: 24, color: colors.textStrong, ...TABULAR }}>
              {soles(price)}
            </Text>
          ))}
      </View>

      {service.status !== "arrived_pickup" && (
        <ServiceScheduleNotice
          audience="driver"
          scheduledPickupAt={service.scheduledPickupAt}
          nightRate={service.nightRateApplied === true}
          hourlyRate={service.hourlyRateSnapshot}
        />
      )}

      <PassengerBanner
        forSelf={service.forSelf}
        passengerName={service.passengerName}
        passengerPhone={service.passengerPhone}
      />

      <RouteStops
        origin={toPeopleAddress(service.origin.address)}
        originChanged={service.originChangedAt !== undefined}
        stops={serviceStops.map((stop) => toPeopleAddress(stop.address))}
        activeIndex={isRunning ? currentStopIndex + 1 : beforePickup ? 0 : -1}
      />

      {(navigationTarget !== null ||
        (canShareTrip && onOpenLiveMap !== undefined) ||
        canChatWithClient) && (
        <View style={{ flexDirection: "row", justifyContent: "center", gap: 8, marginBottom: 16 }}>
          {navigationTarget !== null && (
            <RoundAction
              icon="navigate"
              label="Navegación"
              onPress={() => void openWazeNavigation(navigationTarget)}
            />
          )}
          {canChatWithClient && !atFinalStop && (
            <RoundAction
              icon="chat"
              label="Chat"
              onPress={() => setChatOpen(true)}
            />
          )}
          <TripCallRoundAction serviceId={service._id} status={service.status} />
          {canShareTrip && !atFinalStop && onOpenLiveMap !== undefined && (
            <RoundAction
              icon="share"
              label="Compartir viaje"
              onPress={() => onOpenLiveMap(service._id)}
            />
          )}
        </View>
      )}

      {beforePickup &&
        (service.securityCode !== undefined ? (
          service.status !== "arrived_pickup" && (
            <TripSecurityPin
              pin={service.securityCode}
              title="Código del viaje · el cliente lo verá en su app"
              inset={false}
              style={{ marginBottom: 16 }}
            />
          )
        ) : (
          <SoftGroup style={{ paddingVertical: 14, marginBottom: 16 }}>
            <Text style={{ fontFamily: POPPINS.regular, fontSize: 15, color: colors.text }}>
              Este servicio no tiene código de inicio. Revisa el aviso «Viaje confirmado» o
              escribe a soporte.
            </Text>
          </SoftGroup>
        ))}

      {service.status === "assigned" && (
        <View style={{ gap: 12 }}>
          <SoftGroup
            style={{
              paddingVertical: 14,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <View>
              <Text style={{ fontFamily: POPPINS.medium, fontSize: 16, color: colors.textStrong }}>
                Anticipo (25%)
              </Text>
              <Text style={{ fontFamily: POPPINS.regular, fontSize: 14, color: colors.steel }}>
                El cliente te lo paga antes de salir
              </Text>
            </View>
            <View style={{ alignItems: "flex-end", gap: 4 }}>
              <Text style={{ fontFamily: POPPINS.bold, fontSize: 20, color: colors.textStrong, ...TABULAR }}>
                {soles(advanceAmount)}
              </Text>
              {advanceConfirmed && <StatusPill label="Recibido" tone="success" />}
            </View>
          </SoftGroup>
          {!advanceConfirmed && (
            <>
              {!advanceSentByClient && (
                <SoftGroup style={{ paddingVertical: 12 }}>
                  <Text style={{ fontFamily: POPPINS.regular, fontSize: 14, color: colors.steel }}>
                    El cliente debe marcar «Confirmo anticipo» en su app después de transferirte.
                    Hasta entonces no puedes registrar el cobro ni salir a recoger.
                  </Text>
                </SoftGroup>
              )}
              <PillButton
                label={`Recibí ${soles(advanceAmount)}`}
                tone="success"
                onPress={() => void handleConfirmAdvance()}
                loading={advanceConfirming}
                disabled={!advanceSentByClient}
              />
            </>
          )}
          {waitingForLeaveWindow ? (
            <PickupLeaveWindowNotice leaveOpensAt={leaveOpensAt} />
          ) : null}
          {canLeaveForPickup && (
            <PillButton
              label="Salir a recoger"
              onPress={() => {
                if (!canLeaveForPickup) {
                  return;
                }
                void run(async () => {
                  await updateStatus({ serviceId: service._id, status: "heading_to_pickup" });
                  await openWazeNavigation(service.origin);
                }, "No se pudo avanzar.");
              }}
              loading={busyAction}
            />
          )}
        </View>
      )}

      {service.status === "heading_to_pickup" && (
        <PillButton
          label="Llegué al punto de recojo"
          accessibilityLabel="Confirmar llegada al punto de partida"
          onPress={() =>
            void run(
              () => updateStatus({ serviceId: service._id, status: "arrived_pickup" }),
              "No se pudo avanzar.",
            )
          }
          loading={busyAction}
        />
      )}

      {service.status === "arrived_pickup" && (
        <View style={{ gap: 12 }}>
          <SoftGroup style={{ paddingVertical: 14, gap: 12 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
              <StepBadge step={1} done={canStartTrip} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: POPPINS.medium, fontSize: 17, color: colors.textStrong }}>
                  Código del cliente
                </Text>
                <Text style={{ fontFamily: POPPINS.regular, fontSize: 14, color: colors.steel }}>
                  {service.securityCode !== undefined
                    ? canStartTrip
                      ? "Código ingresado"
                      : "Pídeselo al cliente y escríbelo abajo"
                    : "Este servicio no tiene código de inicio."}
                </Text>
              </View>
            </View>
            {service.securityCode !== undefined && (
              <>
                <TripSecurityPin
                  pin={service.securityCode}
                  title="Código que debe decirte"
                  inset={false}
                  style={{ marginBottom: 0 }}
                />
                <Text
                  style={{
                    textAlign: "center",
                    fontFamily: POPPINS.semibold,
                    fontSize: 16,
                    lineHeight: 22,
                    color: colors.textStrong,
                  }}
                >
                  Escríbelo aquí
                </Text>
                <CodeInput value={securityCodeInput} onChange={updateSecurityCode} />
              </>
            )}
          </SoftGroup>

          <TouchableOpacity
            onPress={() => onOpenChecklist?.(service._id)}
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityLabel="Abrir checklist de recojo"
          >
            <SoftGroup
              style={{ paddingVertical: 14, flexDirection: "row", alignItems: "center", gap: 14 }}
            >
              <StepBadge step={2} done={checklistComplete} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: POPPINS.medium, fontSize: 17, color: colors.textStrong }}>
                  Checklist del vehículo
                </Text>
                <Text style={{ fontFamily: POPPINS.regular, fontSize: 14, color: colors.steel }}>
                  Documentos, datos y abolladuras
                </Text>
              </View>
              <StatusPill
                label={checklistComplete ? "Listo" : "Pendiente"}
                tone={checklistComplete ? "success" : "warning"}
              />
              <DrawerIcon name="chevron" color={colors.textStrong} />
            </SoftGroup>
          </TouchableOpacity>

          <SlideToConfirm
            label={
              checklistComplete && canStartTrip
                ? "Desliza para iniciar viaje"
                : canStartTrip
                  ? "Completa el checklist"
                  : "Ingresa el código"
            }
            onSlideComplete={handleSlideStartTrip}
            disabled={!checklistComplete || !canStartTrip}
            loading={tripStarting}
            resetSignal={slideResetCounter}
          />
        </View>
      )}

      {isRunning && (
        <PillButton
          label={
            currentStopIndex < totalStops - 1
              ? `Llegué a la parada ${currentStopIndex + 1}`
              : "Llegué al destino final"
          }
          onPress={() =>
            void run(async () => {
              const result = await arriveAtCurrentStop({ serviceId: service._id });
              if (result.hasMoreStops) {
                await openWazeNavigation(result.navigationTarget);
              }
            }, "No se pudo registrar la parada.")
          }
          loading={busyAction}
        />
      )}

      {atFinalStop && (
        <View style={{ gap: 12 }}>
          <SoftGroup
            style={{
              paddingVertical: 14,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={{ fontFamily: POPPINS.medium, fontSize: 16, color: colors.textStrong }}>
                Falta pagar
              </Text>
              <Text style={{ fontFamily: POPPINS.regular, fontSize: 14, color: colors.steel }}>
                El servicio menos el anticipo
              </Text>
            </View>
            <Text style={{ fontFamily: POPPINS.bold, fontSize: 28, color: colors.textStrong, ...TABULAR }}>
              {soles(balanceDue)}
            </Text>
          </SoftGroup>
          <SlideToConfirm
            label="Desliza para finalizar"
            onSlideComplete={handleSlideFinish}
            loading={finishing}
            resetSignal={slideResetCounter}
          />
        </View>
      )}

      <DriverExtensionCard service={service} />

      <ErrorText message={actionError} />
      <TripChatSheet
        visible={chatOpen}
        serviceId={service._id}
        onClose={() => setChatOpen(false)}
      />
    </View>
  );
});

/** Recorrido origen → paradas con puntos (estilo apps de movilidad). */
function RouteStops({
  origin,
  originChanged = false,
  stops,
  activeIndex,
}: {
  origin: string;
  originChanged?: boolean;
  stops: string[];
  /** 0 = origen, 1..n = paradas, -1 = ninguno. */
  activeIndex: number;
}) {
  const { colors, border } = useAppTheme();
  const points = [origin, ...stops];
  return (
    <View style={{ marginTop: 16, marginBottom: 16 }}>
      {points.map((address, index) => {
        const isOrigin = index === 0;
        const isLast = index === points.length - 1;
        const active = index === activeIndex;
        return (
          <View key={`${index}-${address}`} style={{ flexDirection: "row", gap: 12 }}>
            <View style={{ alignItems: "center", width: 16 }}>
              <View
                style={{
                  marginTop: 5,
                  width: 12,
                  height: 12,
                  borderRadius: isOrigin ? 6 : 2,
                  backgroundColor: isOrigin ? HERCOM_COLORS.success : HERCOM_COLORS.primary,
                }}
              />
              {!isLast && <View style={{ flex: 1, width: 2, marginVertical: 3, backgroundColor: border }} />}
            </View>
            <View style={{ flex: 1, paddingBottom: isLast ? 0 : 12 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Text style={{ fontFamily: POPPINS.regular, fontSize: 13, color: colors.steel }}>
                  {isOrigin ? "Recojo" : points.length > 2 ? `Parada ${index}` : "Destino"}
                </Text>
                {isOrigin && originChanged && (
                  <View
                    style={{
                      borderRadius: 6,
                      backgroundColor: "#FEF3C7",
                      paddingHorizontal: 6,
                      paddingVertical: 2,
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: POPPINS.bold,
                        fontSize: 11,
                        letterSpacing: 0.4,
                        color: "#92400E",
                      }}
                    >
                      CAMBIADO
                    </Text>
                  </View>
                )}
              </View>
              <Text
                numberOfLines={2}
                style={{
                  fontFamily: active ? POPPINS.semibold : POPPINS.regular,
                  fontSize: 16,
                  color: colors.textStrong,
                }}
              >
                {address}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

function StepBadge({ step, done }: { step: number; done: boolean }) {
  const { colors } = useAppTheme();
  return (
    <View
      style={{
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: done ? HERCOM_COLORS.success : colors.base,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text
        style={{
          fontFamily: POPPINS.bold,
          fontSize: 15,
          color: done ? HERCOM_COLORS.white : colors.textStrong,
        }}
      >
        {done ? "✓" : step}
      </Text>
    </View>
  );
}

/** 4 casillas; TextInput transparente encima (Android no enfoca inputs 1×1 dentro de TouchableOpacity). */
function CodeInput({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const { colors } = useAppTheme();
  const inputRef = useRef<TextInput>(null);
  const digits = value.replace(/\D/g, "").slice(0, 4);
  const [focused, setFocused] = useState(false);

  function commit(text: string) {
    onChange(text.replace(/\D/g, "").slice(0, 4));
  }

  return (
    <Pressable
      onPress={() => inputRef.current?.focus()}
      style={{ height: 60, justifyContent: "center" }}
      accessibilityRole="none"
    >
      <View
        pointerEvents="none"
        style={{ flexDirection: "row", justifyContent: "center", gap: 10 }}
      >
        {[0, 1, 2, 3].map((index) => {
          const digit = digits[index];
          const isCursor = focused && index === Math.min(digits.length, 3);
          return (
            <View
              key={index}
              style={{
                flex: 1,
                maxWidth: 64,
                height: 64,
                borderRadius: 14,
                backgroundColor: colors.surface,
                borderWidth: 2,
                borderColor: isCursor ? HERCOM_COLORS.primary : HERCOM_COLORS.borderStrong,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text
                style={{
                  fontFamily: POPPINS.bold,
                  fontSize: 26,
                  color: colors.textStrong,
                  ...TABULAR,
                }}
              >
                {digit ?? ""}
              </Text>
            </View>
          );
        })}
      </View>
      <TextInput
        ref={inputRef}
        value={digits}
        onChangeText={commit}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        keyboardType={Platform.OS === "ios" ? "number-pad" : "numeric"}
        inputMode="numeric"
        maxLength={4}
        autoCorrect={false}
        autoComplete="off"
        importantForAutofill="no"
        showSoftInputOnFocus
        accessibilityLabel="Código del cliente, cuatro dígitos"
        caretHidden
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 60,
          opacity: 0.02,
          color: "transparent",
        }}
      />
    </Pressable>
  );
}
