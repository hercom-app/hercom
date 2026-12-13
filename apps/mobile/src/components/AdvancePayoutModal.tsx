import type { ReactNode } from "react";
import { Image, Modal, Platform, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HERCOM_COLORS, MOBILITY, POPPINS } from "../constants/theme";
import { FloatingCircleButton } from "./uber/FloatingCircleButton";
import { DrawerIcon } from "./DrawerIcons";

export type DriverProfileDetails = {
  fullName: string;
  aboutMe?: string;
  photoUrl?: string | null;
  dni: string;
  yape: string;
  plin: string;
  bankAccount1: string;
  bankAccount2: string;
  bankAccount3: string;
  phone?: string;
};

type AdvancePayoutModalProps = {
  visible: boolean;
  onClose: () => void;
  payout: DriverProfileDetails | null;
};

function PayoutLine({ label, value }: { label: string; value: string }) {
  const shown = value.trim() === "" ? "Sin registrar" : value.trim();
  return (
    <View
      style={{
        marginTop: 12,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: HERCOM_COLORS.border,
      }}
    >
      <Text style={{ fontFamily: POPPINS.medium, fontSize: 13, color: HERCOM_COLORS.textMuted }}>
        {label}
      </Text>
      <Text
        selectable
        style={{
          marginTop: 4,
          fontFamily: POPPINS.semibold,
          fontSize: 16,
          lineHeight: 22,
          color: shown === "Sin registrar" ? HERCOM_COLORS.textMuted : HERCOM_COLORS.text,
        }}
      >
        {shown}
      </Text>
    </View>
  );
}

function ProfileCard({ children }: { children: ReactNode }) {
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

export function AdvancePayoutModal({
  visible,
  onClose,
  payout,
}: AdvancePayoutModalProps) {
  const insets = useSafeAreaInsets();
  const topInset = Math.max(insets.top, Platform.OS === "android" ? 36 : 12);
  const photoUrl = payout?.photoUrl?.trim() ?? "";
  const aboutMe = payout?.aboutMe?.trim() ?? "";
  const dni = payout?.dni?.trim() ?? "";
  const phone = payout?.phone?.trim() ?? "";
  const initial = payout?.fullName?.trim().charAt(0).toUpperCase() || "C";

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
            Chofer
          </Text>
          <FloatingCircleButton onPress={onClose} accessibilityLabel="Cerrar">
            <DrawerIcon name="close" color={HERCOM_COLORS.text} size={22} />
          </FloatingCircleButton>
        </View>
        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 8,
            paddingBottom: insets.bottom + 24,
            gap: 12,
          }}
          showsVerticalScrollIndicator={false}
        >
          {payout === null ? (
            <ProfileCard>
              <Text style={{ fontFamily: POPPINS.semibold, fontSize: 16, color: HERCOM_COLORS.text }}>
                Perfil no disponible
              </Text>
              <Text
                style={{
                  marginTop: 4,
                  fontFamily: POPPINS.regular,
                  fontSize: 14,
                  lineHeight: 20,
                  color: HERCOM_COLORS.textMuted,
                }}
              >
                Todavía no hay datos de este chofer.
              </Text>
            </ProfileCard>
          ) : (
            <>
              <ProfileCard>
                <View style={{ alignItems: "center" }}>
                  {photoUrl !== "" ? (
                    <Image
                      source={{ uri: photoUrl }}
                      accessibilityLabel={`Foto de ${payout.fullName}`}
                      style={{
                        width: 96,
                        height: 96,
                        borderRadius: 48,
                        backgroundColor: HERCOM_COLORS.primarySoft,
                      }}
                    />
                  ) : (
                    <View
                      style={{
                        width: 96,
                        height: 96,
                        borderRadius: 48,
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
                    {payout.fullName}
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
                  <View
                    style={{
                      marginTop: 8,
                      backgroundColor: HERCOM_COLORS.primarySoft,
                      borderRadius: 999,
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                    }}
                  >
                    <Text style={{ fontFamily: POPPINS.semibold, fontSize: 13, color: HERCOM_COLORS.primary }}>
                      Chofer verificado
                    </Text>
                  </View>
                </View>
              </ProfileCard>
              {aboutMe !== "" ? (
                <ProfileCard>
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
                </ProfileCard>
              ) : null}
              {dni !== "" ? (
                <ProfileCard>
                  <Text style={{ fontFamily: POPPINS.medium, fontSize: 13, color: HERCOM_COLORS.textMuted }}>
                    DNI
                  </Text>
                  <Text
                    selectable
                    style={{
                      marginTop: 6,
                      fontFamily: POPPINS.semibold,
                      fontSize: 16,
                      lineHeight: 22,
                      color: HERCOM_COLORS.text,
                    }}
                  >
                    {dni}
                  </Text>
                </ProfileCard>
              ) : null}
              <ProfileCard>
                <Text style={{ fontFamily: POPPINS.semibold, fontSize: 16, color: HERCOM_COLORS.text }}>
                  Para el anticipo
                </Text>
                <PayoutLine label="Yape" value={payout.yape} />
                <PayoutLine label="Plin" value={payout.plin} />
                <PayoutLine label="Cuenta" value={payout.bankAccount1} />
                {payout.bankAccount2.trim() !== "" ? (
                  <PayoutLine label="Cuenta 2" value={payout.bankAccount2} />
                ) : null}
                {payout.bankAccount3.trim() !== "" ? (
                  <PayoutLine label="Cuenta 3" value={payout.bankAccount3} />
                ) : null}
              </ProfileCard>
            </>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}
