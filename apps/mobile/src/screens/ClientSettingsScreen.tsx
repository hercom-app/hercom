import { useState } from "react";
import { ActivityIndicator, ScrollView } from "react-native";
import { useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AccountScreenShell } from "../components/AccountScreenShell";
import {
  AccountHeroCard,
  AccountLegalCard,
  AccountRow,
  AccountScrollBody,
  AccountSectionCard,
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

/** Identidad declarada y correo — lectura, estilo cuenta pasajero (AceBus). */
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

            <AccountSectionCard>
              <AccountRow label="Correo" value={me.email ?? ""} />
              <AccountRow label="DNI" value={me.dni ?? ""} />
              <AccountRow label="Nombres" value={me.firstName ?? ""} />
              <AccountRow label="Apellido paterno" value={me.firstLastName ?? ""} />
              <AccountRow label="Apellido materno" value={me.secondLastName ?? ""} />
              <AccountRow label="Teléfono" value={me.phone ?? ""} last />
            </AccountSectionCard>

            <AccountLegalCard
              items={[
                { key: "terms", label: "Términos de uso" },
                { key: "privacy", label: "Política de privacidad" },
              ]}
              onPressItem={(key) => setLegal(key as "terms" | "privacy")}
            />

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