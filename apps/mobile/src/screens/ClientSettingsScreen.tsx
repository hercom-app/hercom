import { useState } from "react";
import { ActivityIndicator, ScrollView } from "react-native";
import { useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AccountScreenShell } from "../components/AccountScreenShell";
import {
  AccountHeroCard,
  AccountNavRow,
  AccountScrollBody,
  AccountSectionCard,
  AccountSectionLabel,
  formatClientDisplayName,
} from "../components/client/ClientAccountUi";
import { DriverModeButton } from "../components/DriverModeButton";
import { LegalDocumentModal } from "../components/LegalDocumentModal";
import { PRIVACY_DOCUMENT, TERMS_DOCUMENT } from "@proyecto/legal";
import { HERCOM_COLORS } from "../constants/theme";
import { ClientIdentityForm } from "./ClientIdentityForm";

type ClientSettingsScreenProps = {
  onOpenMenu: () => void;
};

/** Identidad declarada y correo — lectura, estilo cuenta pasajero (Figma Mobility). */
export function ClientSettingsScreen({ onOpenMenu }: ClientSettingsScreenProps) {
  const insets = useSafeAreaInsets();
  const me = useQuery(api.users.getMe);
  const [legal, setLegal] = useState<"terms" | "privacy" | null>(null);

  if (me !== undefined && me !== null && me.identityComplete !== true) {
    return (
      <ClientIdentityForm
        onOpenMenu={onOpenMenu}
        title="Mi información"
      />
    );
  }

  const displayName =
    me === undefined || me === null
      ? "…"
      : formatClientDisplayName({
          firstName: me.firstName,
          firstLastName: me.firstLastName,
          secondLastName: me.secondLastName,
          fallback: me.name ?? me.email ?? undefined,
        });

  return (
    <AccountScreenShell
      variant="passenger"
      title="Mi información"
      onOpenMenu={onOpenMenu}
    >
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {me === undefined || me === null ? (
          <AccountScrollBody bottomInset={insets.bottom}>
            <ActivityIndicator color={HERCOM_COLORS.textMuted} />
          </AccountScrollBody>
        ) : (
          <AccountScrollBody bottomInset={insets.bottom}>
            <AccountHeroCard
              displayName={displayName}
              email={me.email ?? undefined}
              selfieUri={me.selfieUrl}
              verified={me.identityComplete === true}
            />

            <AccountSectionLabel>Identidad</AccountSectionLabel>
            <AccountSectionCard>
              <AccountNavRow icon="person-outline" title="Nombres" subtitle={me.firstName ?? ""} />
              <AccountNavRow
                icon="people-outline"
                title="Apellidos"
                subtitle={[me.firstLastName, me.secondLastName].filter(Boolean).join(" ")}
              />
              <AccountNavRow icon="card-outline" title="DNI" subtitle={me.dni ?? ""} />
              <AccountNavRow icon="mail-outline" title="Correo" subtitle={me.email ?? ""} />
              <AccountNavRow
                icon="call-outline"
                title="Teléfono"
                subtitle={me.phone ?? ""}
                last
              />
            </AccountSectionCard>

            <AccountSectionLabel>App</AccountSectionLabel>
            <AccountSectionCard>
              <AccountNavRow
                icon="document-text-outline"
                title="Términos de uso"
                onPress={() => setLegal("terms")}
              />
              <AccountNavRow
                icon="shield-checkmark-outline"
                title="Política de privacidad"
                onPress={() => setLegal("privacy")}
                last
              />
            </AccountSectionCard>

            <DriverModeButton appearance="account" />
          </AccountScrollBody>
        )}
      </ScrollView>

      <LegalDocumentModal
        visible={legal === "terms"}
        document={TERMS_DOCUMENT}
        title={TERMS_DOCUMENT.title}
        onClose={() => setLegal(null)}
      />
      <LegalDocumentModal
        visible={legal === "privacy"}
        document={PRIVACY_DOCUMENT}
        title={PRIVACY_DOCUMENT.title}
        onClose={() => setLegal(null)}
      />
    </AccountScreenShell>
  );
}