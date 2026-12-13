import { useState, type ReactNode } from "react";
import {
  Image,
  Modal,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Id } from "@proyecto/backend/dataModel";
import { AdvancePayoutModal } from "./AdvancePayoutModal";
import { DiscountedPrice, DiscountTag, quoteOffer } from "./FirstTripsFare";
import { DrawerIcon } from "./DrawerIcons";
import { FloatingCircleButton } from "./uber/FloatingCircleButton";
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

function formatDriverDistance(km: number | null | undefined): string | null {
  if (km === null || km === undefined || !Number.isFinite(km) || km < 0) {
    return null;
  }
  if (km < 1) {
    return `A ${Math.max(50, Math.round((km * 1000) / 50) * 50)} m de ti`;
  }
  return `A ${km.toFixed(1)} km de ti`;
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
  const [profileOpen, setProfileOpen] = useState(false);
  const fare = offer === null ? null : quoteOffer(offer.offeredPrice, discountRate);
  const distance = offer === null ? null : formatDriverDistance(offer.distanceKm);
  const aboutMe = offer?.driverAboutMe?.trim() ?? "";
  const phone = offer?.driverPhone?.trim() ?? "";
  const photoUrl = offer?.driverPhotoUrl?.trim() ?? "";
  const initial = offer?.driverName.trim().charAt(0).toUpperCase() || "C";

  return (
    <>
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
                  Revisa estos datos para poder elegirlo.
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
                    <Text
                      style={{
                        marginTop: 6,
                        fontFamily: POPPINS.medium,
                        fontSize: 15,
                        lineHeight: 20,
                        color: HERCOM_COLORS.primary,
                        textAlign: "center",
                      }}
                    >
                      {distance ?? "Distancia no disponible"}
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
                      {offer.driverTrips > 0
                        ? `${offer.driverRating.toFixed(1)} ★ · ${offer.driverTrips} viajes`
                        : `${offer.driverRating.toFixed(1)} ★`}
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
                <TouchableOpacity
                  onPress={() => setProfileOpen(true)}
                  accessibilityRole="button"
                  accessibilityLabel="Ver datos de cobro del chofer"
                  style={{
                    backgroundColor: HERCOM_COLORS.surface,
                    borderRadius: MOBILITY.radius.card,
                    borderWidth: 1,
                    borderColor: HERCOM_COLORS.border,
                    paddingHorizontal: 16,
                    paddingVertical: 14,
                  }}
                >
                  <Text style={{ fontFamily: POPPINS.semibold, fontSize: 15, color: HERCOM_COLORS.text }}>
                    Datos de cobro
                  </Text>
                  <Text
                    style={{
                      marginTop: 2,
                      fontFamily: POPPINS.regular,
                      fontSize: 13,
                      lineHeight: 18,
                      color: HERCOM_COLORS.textMuted,
                    }}
                  >
                    Yape, Plin y DNI para el anticipo
                  </Text>
                </TouchableOpacity>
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
      {offer !== null ? (
        <AdvancePayoutModal
          visible={profileOpen}
          onClose={() => setProfileOpen(false)}
          payout={{
            fullName: offer.driverName,
            aboutMe: offer.driverAboutMe ?? "",
            photoUrl: offer.driverPhotoUrl,
            dni: offer.driverDni ?? "",
            yape: offer.driverYape ?? "",
            plin: offer.driverPlin ?? "",
            bankAccount1: offer.driverBankAccount1 ?? "",
            bankAccount2: offer.driverBankAccount2 ?? "",
            bankAccount3: offer.driverBankAccount3 ?? "",
            phone: offer.driverPhone ?? "",
          }}
        />
      ) : null}
    </>
  );
}
