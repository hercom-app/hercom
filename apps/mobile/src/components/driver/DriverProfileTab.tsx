import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useAuthActions } from "@convex-dev/auth/react";
import { useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import type { Doc } from "@proyecto/backend/dataModel";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DriverMyData } from "../DriverMyData";
import { LegalDocumentModal } from "../LegalDocumentModal";
import {
  AccountHeroCard,
  AccountNavRow,
  AccountScrollBody,
  AccountScreenHeader,
  AccountSectionCard,
  AccountSectionLabel,
  AccountSignOutButton,
  AccountThemeSwitchRow,
  CLIENT_ACCOUNT_CANVAS,
  formatClientDisplayName,
} from "../client/ClientAccountUi";
import { useAppMode } from "../../contexts/AppModeContext";
import { MOBILITY, POPPINS } from "../../constants/theme";
import {
  PRIVACY_DOCUMENT,
  TERMS_DOCUMENT,
  type LegalDocument,
} from "@proyecto/legal";

type DriverProfileTabProps = {
  driver: Doc<"drivers">;
  userName: string;
  avatarUrl?: string | null;
  section: "menu" | "datos";
  onSectionChange: (section: "menu" | "datos") => void;
};

function HeroMeta({ children }: { children: string }) {
  return (
    <Text
      style={{
        fontFamily: POPPINS.regular,
        fontSize: 13,
        lineHeight: 17,
        color: MOBILITY.muted,
      }}
    >
      {children}
    </Text>
  );
}

/** Pestaña Perfil chofer — mismos patrones MOBILITY que cuenta pasajero (docs/mobility-design-system.md). */
export function DriverProfileTab({
  driver,
  userName,
  avatarUrl,
  section,
  onSectionChange,
}: DriverProfileTabProps) {
  const insets = useSafeAreaInsets();
  const { signOut } = useAuthActions();
  const { setMode } = useAppMode();
  const me = useQuery(api.users.getMe);
  const accountEmail = me?.email?.trim() ?? "";
  const [switching, setSwitching] = useState(false);
  const [legal, setLegal] = useState<LegalDocument | null>(null);

  const displayName =
    me !== undefined && me !== null
      ? formatClientDisplayName({
          firstName: me.firstName,
          firstLastName: me.firstLastName,
          secondLastName: me.secondLastName,
          fallback: userName || me.name || me.email || undefined,
        })
      : userName.trim() !== ""
        ? userName
        : "Chofer Hercom";

  if (section === "datos") {
    return (
      <View style={{ flex: 1, backgroundColor: CLIENT_ACCOUNT_CANVAS, paddingTop: insets.top }}>
        <AccountScreenHeader
          title="Mis datos y documentos"
          onBack={() => onSectionChange("menu")}
        />
        <View style={{ flex: 1, paddingHorizontal: 4 }}>
          <DriverMyData
            driver={driver}
            fallbackName={displayName}
            email={accountEmail === "" ? null : accountEmail}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: CLIENT_ACCOUNT_CANVAS, paddingTop: insets.top }}>
      <AccountScreenHeader title="Perfil" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      >
        <AccountScrollBody bottomInset={0}>
          <AccountHeroCard
            displayName={displayName}
            email={accountEmail === "" ? undefined : accountEmail}
            selfieUri={avatarUrl}
            footer={
              <View style={{ gap: 4, marginTop: 2 }}>
                <HeroMeta>
                  {`${driver.rating.toFixed(1)} ★ · ${driver.totalTrips} ${
                    driver.totalTrips === 1 ? "viaje" : "viajes"
                  }`}
                </HeroMeta>
                <HeroMeta>
                  {`${driver.vehicle.make} ${driver.vehicle.model} · ${driver.vehicle.plate}`}
                </HeroMeta>
              </View>
            }
          />

          <AccountSectionLabel>Cuenta</AccountSectionLabel>
          <AccountSectionCard>
            <AccountNavRow
              icon="id-card-outline"
              title="Mis datos y documentos"
              subtitle="Registro, brevete y datos de cobro"
              onPress={() => onSectionChange("datos")}
            />
            <AccountNavRow
              icon="swap-horizontal-outline"
              title={switching ? "Cambiando…" : "Cambiar a modo cliente"}
              subtitle="Pide un chofer con tu misma cuenta"
              onPress={() => {
                setSwitching(true);
                void setMode("client").finally(() => setSwitching(false));
              }}
              last
            />
          </AccountSectionCard>

          <AccountSectionLabel>Legal y apariencia</AccountSectionLabel>
          <AccountSectionCard>
            <AccountNavRow
              icon="document-text-outline"
              title="Términos de uso"
              onPress={() => setLegal(TERMS_DOCUMENT)}
            />
            <AccountNavRow
              icon="shield-outline"
              title="Política de privacidad"
              onPress={() => setLegal(PRIVACY_DOCUMENT)}
            />
            <AccountThemeSwitchRow last />
          </AccountSectionCard>

          <AccountSignOutButton onPress={() => void signOut()} />
        </AccountScrollBody>
      </ScrollView>
      <LegalDocumentModal
        visible={legal !== null}
        document={legal ?? undefined}
        title={legal?.title ?? ""}
        onClose={() => setLegal(null)}
      />
    </View>
  );
}