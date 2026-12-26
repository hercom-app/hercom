import type { ReactNode } from "react";
import {
  Image,
  Modal,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Id } from "@proyecto/backend/dataModel";
import { DiscountedPrice, DiscountTag, quoteOffer } from "./FirstTripsFare";
import { DriverPayoutCard } from "./DriverPayoutCard";
import { DrawerIcon } from "./DrawerIcons";
import { FloatingCircleButton } from "./mobility/FloatingCircleButton";
import { HERCOM_COLORS, MOBILITY, POPPINS } from "../constants/theme";

export type DriverOfferInfo = {
  _id: Id<"serviceOffers">;
  offeredPrice: number;
  driverName: string;
  driverRating: number;
  driverTrips: number;
  distanceKm?: number | null;
  driverPhone?: string | null;
  driverAboutMe?: string;
  driverPhotoUrl?: string | null;
  driverDni?: string;
  driverYape?: string;
  driverPlin?: string;
  driverBankAccount1?: string;
  driverBankAccount2?: string;
  driverBankAccount3?: string;
};

type DriverOfferModalProps = {
  visible: boolean;
  offer: DriverOfferInfo | null;
  discountRate?: number;
  discountLabel?: string;
  accepting: boolean;
  error: string | null;
  onClose: () => void;
  onAccept: () => void;
};

const STAR_GOLD = "#F5B400";
const STAR_EMPTY = "#E6E6E1";

function DriverStarRow({ rating }: { rating: number }) {
  const filled = Math.max(0, Math.min(5, Math.round(rating)));
  return (
    <View
      accessibilityLabel={`${filled} de 5 estrellas`}
      style={{
        marginTop: 10,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 6,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
        {[1, 2, 3, 4, 5].map((value) => (
          <Ionicons
            key={value}
            name={value <= filled ? "star" : "star-outline"}
            size={22}
            color={value <= filled ? STAR_GOLD : STAR_EMPTY}
          />
        ))}
      </View>
      <Text
        style={{
          marginLeft: 4,
          fontFamily: POPPINS.semibold,
          fontSize: 16,
          lineHeight: 22,
          color: STAR_GOLD,
        }}
      >
        {`${filled}/5`}
      </Text>
    </View>
  );
}

function InfoCard({ children }: { children: ReactNode }) {
  return (
    <View
      style={{
        backgroundColor: HERCOM_COLORS.surface,
        borderRadius: MOBILITY.radius.card,
        borderWidth: 1,
        borderColor: HERCOM_COLORS.border,
        padding: 16,
      }}
    >
      {children}
    </View>
  );
}

/** Datos del chofer que el cliente revisa antes de elegirlo. */
export function DriverOfferModal({
  visible,
  offer,
  discountRate,
  discountLabel = "Primeros viajes",
  accepting,
  error,
  onClose,
  onAccept,
}: DriverOfferModalProps) {
  const insets = useSafeAreaInsets();
  const topInset = Math.max(insets.top, Platform.OS === "android" ? 36 : 12);
  const fare = offer === null ? null : quoteOffer(offer.offeredPrice, discountRate);
  const aboutMe = offer?.driverAboutMe?.trim() ?? "";
  const phone = offer?.driverPhone?.trim() ?? "";
  const photoUrl = offer?.driverPhotoUrl?.trim() ?? "";
  const initial = offer?.driverName.trim().charAt(0).toUpperCase() || "C";

  return (
      <Modal
        visible={visible}
        animationType="slide"
        statusBarTranslucent
        onRequestClose={onClose}
      >
        <View style={{ flex: 1, backgroundColor: HERCOM_COLORS.canvas, paddingTop: topInset }}>
          <View
            style={{
              minHeight: 52,
              flexDirection: "row",
              alignItems: "center",
              paddingHorizontal: 20,
              paddingBottom: 8,
            }}
          >
            <Text
              style={{
                flex: 1,
                fontFamily: POPPINS.bold,
                fontSize: 20,
                lineHeight: 26,
                color: HERCOM_COLORS.text,
              }}
            >
              Información del chofer
            </Text>
            <FloatingCircleButton onPress={onClose} accessibilityLabel="Cerrar">
              <DrawerIcon name="close" color={HERCOM_COLORS.text} size={22} />
            </FloatingCircleButton>
          </View>
          {offer === null ? (
            <View style={{ paddingHorizontal: 20, paddingTop: 12 }}>
              <InfoCard>
                <Text style={{ fontFamily: POPPINS.semibold, fontSize: 16, color: HERCOM_COLORS.text }}>
                  Sin oferta seleccionada
                </Text>
              </InfoCard>
            </View>
          ) : (
            <>
              <ScrollView
                contentContainerStyle={{
                  paddingHorizontal: 20,
                  paddingTop: 8,
                  paddingBottom: 16,
                  gap: 12,
                }}
                showsVerticalScrollIndicator={false}
              >
                <Text
                  style={{
                    fontFamily: POPPINS.regular,
                    fontSize: 14,
                    lineHeight: 20,
                    color: HERCOM_COLORS.textMuted,
                  }}
                >
                  Revisa quién es, cómo cobra y la tarifa antes de elegirlo.
                </Text>
                <InfoCard>
                  <View style={{ alignItems: "center" }}>
                    {photoUrl !== "" ? (
                      <Image
                        source={{ uri: photoUrl }}
                        accessibilityLabel={`Foto de ${offer.driverName}`}
                        style={{
                          width: 88,
                          height: 88,
                          borderRadius: 44,
                          backgroundColor: HERCOM_COLORS.primarySoft,
                        }}
                      />
                    ) : (
                      <View
                        style={{
                          width: 88,
                          height: 88,
                          borderRadius: 44,
                          backgroundColor: HERCOM_COLORS.primarySoft,
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <Text style={{ fontFamily: POPPINS.bold, fontSize: 32, color: HERCOM_COLORS.primary }}>
                          {initial}
                        </Text>
                      </View>
                    )}
                    <Text
                      style={{
                        marginTop: 12,
                        fontFamily: POPPINS.bold,
                        fontSize: 22,
                        lineHeight: 28,
                        color: HERCOM_COLORS.text,
                        textAlign: "center",
                      }}
                    >
                      {offer.driverName}
                    </Text>
                    {phone !== "" ? (
                      <Text
                        selectable
                        style={{
                          marginTop: 6,
                          fontFamily: POPPINS.semibold,
                          fontSize: 16,
                          lineHeight: 22,
                          color: HERCOM_COLORS.text,
                          textAlign: "center",
                        }}
                      >
                        {phone}
                      </Text>
                    ) : null}
                    <DriverStarRow rating={offer.driverRating} />
                    <Text
                      style={{
                        marginTop: 6,
                        fontFamily: POPPINS.regular,
                        fontSize: 14,
                        lineHeight: 20,
                        color: HERCOM_COLORS.textMuted,
                        textAlign: "center",
                      }}
                    >
                      {offer.driverTrips === 1 ? "1 viaje" : `${offer.driverTrips} viajes`}
                    </Text>
                  </View>
                </InfoCard>
                {aboutMe !== "" ? (
                  <InfoCard>
                    <Text style={{ fontFamily: POPPINS.medium, fontSize: 13, color: HERCOM_COLORS.textMuted }}>
                      Presentación
                    </Text>
                    <Text
                      style={{
                        marginTop: 6,
                        fontFamily: POPPINS.regular,
                        fontSize: 16,
                        lineHeight: 22,
                        color: HERCOM_COLORS.text,
                      }}
                    >
                      {aboutMe}
                    </Text>
                  </InfoCard>
                ) : null}
                <DriverPayoutCard
                  fields={{
                    yape: offer.driverYape,
                    plin: offer.driverPlin,
                    bankAccount1: offer.driverBankAccount1,
                    bankAccount2: offer.driverBankAccount2,
                    bankAccount3: offer.driverBankAccount3,
                    dni: offer.driverDni,
                  }}
                />
                <InfoCard>
                  <Text style={{ fontFamily: POPPINS.medium, fontSize: 13, color: HERCOM_COLORS.textMuted }}>
                    Tarifa ofertada
                  </Text>
                  {fare !== null && fare.discounted ? (
                    <View style={{ marginTop: 8, gap: 6 }}>
                      <DiscountedPrice price={fare.clientPays} original={fare.offer} size={28} />
                      <DiscountTag rate={fare.discountRate} label={discountLabel} />
                    </View>
                  ) : (
                    <Text
                      style={{
                        marginTop: 6,
                        fontFamily: POPPINS.bold,
                        fontSize: 28,
                        lineHeight: 34,
                        color: HERCOM_COLORS.text,
                      }}
                    >
                      {`S/${offer.offeredPrice.toFixed(2)}`}
                    </Text>
                  )}
                </InfoCard>
                {error !== null ? (
                  <Text
                    style={{
                      fontFamily: POPPINS.medium,
                      fontSize: 13,
                      lineHeight: 18,
                      color: HERCOM_COLORS.danger,
                    }}
                  >
                    {error}
                  </Text>
                ) : null}
              </ScrollView>
              <View
                style={{
                  paddingHorizontal: 20,
                  paddingTop: 12,
                  paddingBottom: insets.bottom + 12,
                  backgroundColor: HERCOM_COLORS.canvas,
                  borderTopWidth: 1,
                  borderTopColor: HERCOM_COLORS.border,
                }}
              >
                <TouchableOpacity
                  onPress={onAccept}
                  disabled={accepting}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel="Elegir este chofer"
                  style={{
                    height: 56,
                    borderRadius: 16,
                    backgroundColor: HERCOM_COLORS.primary,
                    opacity: accepting ? 0.4 : 1,
                    alignItems: "center",
                    justifyContent: "center",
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
                    {accepting ? "Confirmando..." : "Elegir este chofer"}
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
      </Modal>
  );
}
