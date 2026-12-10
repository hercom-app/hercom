import { useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { useMutation, useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AccountScreenShell } from "../components/AccountScreenShell";
import {
  AccountField,
  AccountHeroCard,
  AccountPrimaryButton,
  AccountScrollBody,
  AccountSectionCard,
  AccountSectionLabel,
  AccountSelfieCapture,
  AccountTextInput,
  formatClientDisplayName,
} from "../components/client/ClientAccountUi";
import { DriverModeButton } from "../components/DriverModeButton";
import { convexErrorMessage } from "../lib/convexErrorMessage";
import { uploadToConvex } from "../lib/driverRegistration";
import { HERCOM_COLORS, POPPINS } from "../constants/theme";

type ClientIdentityFormProps = {
  onOpenMenu: () => void;
  title?: string;
};

/** DNI, nombres y selfie declarados por el cliente. */
export function ClientIdentityForm({
  onOpenMenu,
  title = "Mi información",
}: ClientIdentityFormProps) {
  const insets = useSafeAreaInsets();
  const me = useQuery(api.users.getMe);
  const generateUploadUrl = useMutation(api.users.generateUploadUrl);
  const submitIdentity = useMutation(api.users.submitIdentity);

  const [dni, setDni] = useState("");
  const [firstName, setFirstName] = useState("");
  const [firstLastName, setFirstLastName] = useState("");
  const [secondLastName, setSecondLastName] = useState("");
  const [selfieUri, setSelfieUri] = useState<string | null>(null);
  const [selfieMime, setSelfieMime] = useState("image/jpeg");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const dniCheck = useQuery(
    api.users.getDniRegistration,
    dni.length === 8 ? { dni } : "skip",
  );

  useEffect(() => {
    if (me === undefined || me === null || hydrated) {
      return;
    }
    if (me.dni !== undefined && me.dni.trim() !== "") {
      setDni(me.dni.trim());
    }
    if (
      (me.firstName?.trim() ?? "") !== "" &&
      (me.firstLastName?.trim() ?? "") !== ""
    ) {
      setFirstName(me.firstName ?? "");
      setFirstLastName(me.firstLastName ?? "");
      setSecondLastName(me.secondLastName ?? "");
    }
    setHydrated(true);
  }, [hydrated, me]);

  async function handleTakeSelfie() {
    setFormError(null);
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      setFormError("Necesitamos la cámara para la foto selfie.");
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ["images"],
      cameraType: ImagePicker.CameraType.front,
      quality: 0.85,
      allowsEditing: false,
    });
    if (result.canceled || result.assets[0] === undefined) {
      return;
    }
    const asset = result.assets[0];
    setSelfieUri(asset.uri);
    setSelfieMime(asset.mimeType ?? "image/jpeg");
  }

  async function handleSubmit() {
    setFormError(null);
    if (dni.length !== 8) {
      setFormError("El DNI debe tener exactamente 8 dígitos.");
      return;
    }
    if (
      firstName.trim() === "" ||
      firstLastName.trim() === "" ||
      secondLastName.trim() === ""
    ) {
      setFormError("Ingresa tus nombres y apellidos.");
      return;
    }
    if (dniCheck?.registered === true && dniCheck.isMine !== true) {
      setFormError("Este DNI ya está registrado.");
      return;
    }
    if (selfieUri === null && me?.selfieStorageId === undefined) {
      setFormError("Toma una foto selfie para continuar.");
      return;
    }
    setSubmitting(true);
    try {
      let selfieStorageId = me?.selfieStorageId;
      if (selfieUri !== null) {
        selfieStorageId = await uploadToConvex(
          () => generateUploadUrl({}),
          selfieUri,
          selfieMime,
        );
      }
      if (selfieStorageId === undefined) {
        throw new Error("Toma una foto selfie para continuar.");
      }
      await submitIdentity({
        dni,
        firstName,
        firstLastName,
        secondLastName,
        selfieStorageId,
      });
    } catch (error) {
      setFormError(convexErrorMessage(error, "No se pudo guardar tu identidad."));
    } finally {
      setSubmitting(false);
    }
  }

  const dniTaken = dniCheck?.registered === true && dniCheck.isMine !== true;
  const previewSelfie = selfieUri ?? me?.selfieUrl ?? null;

  const displayName =
    me === undefined || me === null
      ? title
      : formatClientDisplayName({
          firstName: firstName || me.firstName,
          firstLastName: firstLastName || me.firstLastName,
          secondLastName: secondLastName || me.secondLastName,
          fallback: me.email ?? undefined,
        });

  return (
    <AccountScreenShell
      variant="passenger"
      title={title}
      onOpenMenu={onOpenMenu}
    >
      <ScrollView
        className="flex-1"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <AccountScrollBody bottomInset={insets.bottom}>
          <AccountHeroCard
            displayName={displayName}
            email={me?.email ?? undefined}
            selfieUri={previewSelfie}
          />

          <AccountSectionLabel>Tus datos</AccountSectionLabel>
          <AccountSectionCard>
            <View style={{ paddingVertical: 16, gap: 4 }}>
              {(me?.email?.trim() ?? "") !== "" ? (
                <AccountField label="Correo">
                  <Text
                    style={{
                      fontFamily: POPPINS.medium,
                      fontSize: 15,
                      color: HERCOM_COLORS.text,
                    }}
                  >
                    {me?.email}
                  </Text>
                </AccountField>
              ) : null}

              <AccountField
                label="DNI"
                error={dniTaken ? "Este DNI ya está registrado." : null}
              >
                <AccountTextInput
                  value={dni}
                  onChangeText={(value) => setDni(value.replace(/\D/g, "").slice(0, 8))}
                  placeholder="00000000"
                  keyboardType="number-pad"
                  maxLength={8}
                />
              </AccountField>

              <AccountField label="Nombres">
                <AccountTextInput
                  value={firstName}
                  onChangeText={setFirstName}
                  placeholder="Como figura en tu DNI"
                  autoCapitalize="words"
                />
              </AccountField>

              <AccountField label="Apellido paterno">
                <AccountTextInput
                  value={firstLastName}
                  onChangeText={setFirstLastName}
                  placeholder="Apellido paterno"
                  autoCapitalize="words"
                />
              </AccountField>

              <AccountField label="Apellido materno">
                <AccountTextInput
                  value={secondLastName}
                  onChangeText={setSecondLastName}
                  placeholder="Apellido materno"
                  autoCapitalize="words"
                />
              </AccountField>

              <AccountField label="Selfie">
                <AccountSelfieCapture
                  imageUri={previewSelfie}
                  onPress={() => void handleTakeSelfie()}
                />
              </AccountField>

              {formError !== null ? (
                <Text
                  style={{
                    fontFamily: POPPINS.medium,
                    fontSize: 13,
                    color: HERCOM_COLORS.danger,
                    marginBottom: 8,
                  }}
                >
                  {formError}
                </Text>
              ) : null}

              <AccountPrimaryButton
                label="Guardar y continuar"
                onPress={() => void handleSubmit()}
                loading={submitting}
                disabled={submitting}
              />
            </View>
          </AccountSectionCard>

          <DriverModeButton appearance="account" />
        </AccountScrollBody>
      </ScrollView>
    </AccountScreenShell>
  );
}