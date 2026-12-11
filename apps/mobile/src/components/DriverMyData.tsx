import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { useMutation, useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import type { Id } from "@proyecto/backend/dataModel";
import { uploadToConvex } from "../lib/driverRegistration";
import { beginExternalAppHandoff } from "../lib/suppressResumeBrandSplash";
import { DriverPayoutConfig } from "./DriverPayoutConfig";
import {
  DocumentPreviewModal,
  type PreviewFile,
} from "./DocumentPreviewModal";
import {
  AccountCardIntro,
  AccountDocumentThumb,
  AccountHelperText,
  AccountPressableLink,
  AccountPrimaryButton,
  AccountRow,
  AccountScrollBody,
  AccountSectionCard,
  AccountSectionLabel,
  AccountStatusChip,
} from "./client/ClientAccountUi";
import { HERCOM_COLORS, MOBILITY, POPPINS, RADIUS } from "../constants/theme";

type DriverPayoutFields = {
  fullName?: string;
  dni?: string;
  yape?: string;
  plin?: string;
  bankAccount1?: string;
  bankAccount2?: string;
  bankAccount3?: string;
};

type DriverMyDataProps = {
  driver: DriverPayoutFields;
  fallbackName?: string;
  email?: string | null;
};

const STATUS_COPY = {
  approved: { label: "Solicitud aceptada", tone: "success" as const },
  pending: { label: "Solicitud en revisión", tone: "warning" as const },
  rejected: { label: "Solicitud rechazada", tone: "danger" as const },
};

const SEX_LABELS = { M: "Masculino", F: "Femenino" } as const;

function formatBirthDate(isoDate: string | undefined): string {
  if (isoDate === undefined || isoDate.trim() === "") {
    return "—";
  }
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }
  return new Intl.DateTimeFormat("es-PE", { dateStyle: "medium" }).format(parsed);
}

function formatDateTime(timestamp: number): string {
  return new Intl.DateTimeFormat("es-PE", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(timestamp));
}

function display(value: string | undefined | null): string {
  const trimmed = value?.trim() ?? "";
  return trimmed === "" ? "—" : trimmed;
}

function PublicCardEditor() {
  const card = useQuery(api.drivers.getMyPublicCard);
  const generateUploadUrl = useMutation(api.users.generateUploadUrl);
  const updateCard = useMutation(api.drivers.updateMyPublicCard);
  const [aboutMe, setAboutMe] = useState("");
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [photoMime, setPhotoMime] = useState("image/jpeg");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (card !== undefined && card !== null) {
      setAboutMe(card.aboutMe);
    }
  }, [card]);

  async function takePhoto() {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      setError("Necesitamos la cámara para la selfie.");
      return;
    }
    beginExternalAppHandoff();
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ["images"],
      quality: 0.7,
      allowsEditing: true,
      aspect: [3, 4],
    });
    beginExternalAppHandoff();
    if (result.canceled || result.assets[0] === undefined) {
      return;
    }
    setPhotoUri(result.assets[0].uri);
    setPhotoMime(result.assets[0].mimeType ?? "image/jpeg");
    setSaved(false);
  }

  async function save() {
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      let publicPhotoStorageId: Id<"_storage"> | undefined;
      if (photoUri !== null) {
        publicPhotoStorageId = await uploadToConvex(
          generateUploadUrl,
          photoUri,
          photoMime,
        );
      }
      await updateCard({
        aboutMe,
        ...(publicPhotoStorageId !== undefined ? { publicPhotoStorageId } : {}),
      });
      setPhotoUri(null);
      setSaved(true);
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : "No se pudo guardar.",
      );
    } finally {
      setSaving(false);
    }
  }

  const previewUri = photoUri ?? card?.photoUrl ?? null;

  return (
    <AccountSectionCard>
      <View style={{ paddingTop: 10, paddingBottom: 4 }}>
        <AccountCardIntro
          title="Así te ve el cliente"
          subtitle="La selfie y este texto salen cuando el cliente recibe tu oferta."
        />
        <Pressable
          onPress={() => void takePhoto()}
          accessibilityRole="button"
          accessibilityLabel="Tomar selfie para las ofertas"
          style={{ alignSelf: "center", marginBottom: 14 }}
        >
          {previewUri !== null ? (
            <Image
              source={{ uri: previewUri }}
              style={{
                width: 120,
                height: 160,
                borderRadius: RADIUS.control,
                backgroundColor: MOBILITY.well,
                borderWidth: 1,
                borderColor: MOBILITY.border,
              }}
            />
          ) : (
            <View
              style={{
                width: 120,
                height: 160,
                borderRadius: RADIUS.control,
                backgroundColor: MOBILITY.well,
                borderWidth: 1,
                borderColor: MOBILITY.border,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={{ fontFamily: POPPINS.semibold, fontSize: 13, color: MOBILITY.muted }}>
                Tomar selfie
              </Text>
            </View>
          )}
        </Pressable>
        <Text
          style={{
            fontFamily: POPPINS.semibold,
            fontSize: 13,
            color: MOBILITY.muted,
            marginBottom: 8,
          }}
        >
          Acerca de mí
        </Text>
        <TextInput
          value={aboutMe}
          onChangeText={(value) => {
            setAboutMe(value.slice(0, 280));
            setSaved(false);
          }}
          multiline
          placeholder="Cuéntale al cliente cómo trabajas"
          placeholderTextColor={HERCOM_COLORS.iconMuted}
          style={{
            minHeight: 88,
            textAlignVertical: "top",
            backgroundColor: MOBILITY.well,
            borderRadius: RADIUS.control,
            borderWidth: 1,
            borderColor: MOBILITY.border,
            paddingHorizontal: 14,
            paddingVertical: 12,
            fontFamily: POPPINS.medium,
            fontSize: 15,
            color: MOBILITY.ink,
          }}
        />
        {error !== null ? (
          <Text
            style={{
              marginTop: 8,
              fontFamily: POPPINS.medium,
              fontSize: 12,
              color: HERCOM_COLORS.danger,
            }}
          >
            {error}
          </Text>
        ) : null}
        {saved ? (
          <Text
            style={{
              marginTop: 8,
              fontFamily: POPPINS.medium,
              fontSize: 12,
              color: MOBILITY.success,
            }}
          >
            Guardado. El cliente lo verá en tu oferta.
          </Text>
        ) : null}
        <View style={{ marginTop: 14 }}>
          <AccountPrimaryButton
            label="Guardar"
            onPress={() => void save()}
            loading={saving}
            disabled={saving || card === undefined}
          />
        </View>
      </View>
    </AccountSectionCard>
  );
}

/** Expediente del chofer — mismos datos; UI mobility (docs/mobility-design-system.md). */
export function DriverMyData({
  driver,
  fallbackName = "",
  email = null,
}: DriverMyDataProps) {
  const application = useQuery(api.driverApplications.getMyApplication);
  const me = useQuery(api.users.getMe);
  const accountEmail = display(email ?? me?.email);
  const [preview, setPreview] = useState<PreviewFile | null>(null);

  if (application === undefined) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 48 }}>
        <ActivityIndicator color={HERCOM_COLORS.primary} />
      </View>
    );
  }

  const status =
    application === null ? null : STATUS_COPY[application.status];
  const photoLabels =
    application?.licenseFormat === "digital"
      ? ["Selfie con brevete impreso"]
      : ["Anverso", "Reverso", "Selfie con brevete"];
  const identityLocked =
    application !== null
      ? {
          fullName: application.fullName,
          dni: application.dni,
        }
      : undefined;

  return (
    <>
      <ScrollView showsVerticalScrollIndicator={false}>
        <AccountScrollBody>
          <PublicCardEditor />

          <AccountSectionLabel>Registro de chofer</AccountSectionLabel>
          <AccountSectionCard>
            <View style={{ paddingVertical: 4 }}>
              <AccountCardIntro
                title="Datos y documentos"
                subtitle="Lo que enviaste a Hercom."
                action={
                  status !== null ? (
                    <AccountStatusChip label={status.label} tone={status.tone} />
                  ) : (
                    <AccountStatusChip label="Sin solicitud" tone="idle" />
                  )
                }
              />

              <AccountRow label="Correo" value={accountEmail} />

              {application === null ? (
                <AccountHelperText>
                  No hay una solicitud de registro asociada a esta cuenta.
                </AccountHelperText>
              ) : (
                <>
                  <AccountRow label="Nombre declarado" value={display(application.fullName)} />
                  <AccountRow label="DNI" value={display(application.dni)} />
                  <AccountRow
                    label="Sexo"
                    value={SEX_LABELS[application.sex] ?? application.sex}
                  />
                  <AccountRow
                    label="Fecha de nacimiento"
                    value={formatBirthDate(application.birthDate)}
                  />
                  <AccountRow label="N.° de brevete" value={display(application.licenseNumber)} />
                  <AccountRow label="Categoría" value={display(application.licenseCategory)} />
                  <AccountRow
                    label="Formato de brevete"
                    value={application.licenseFormat === "digital" ? "Digital" : "Físico"}
                  />
                  <AccountRow
                    label="Tipo de vehículo"
                    value={
                      application.vehicleBodyType === "camioneta"
                        ? "Camioneta"
                        : application.vehicleBodyType === "auto"
                          ? "Auto"
                          : "—"
                    }
                  />
                  <AccountRow
                    label="Zona de operación"
                    value={display(
                      [
                        application.countryCode ?? "PE",
                        application.department,
                        application.province,
                        application.district,
                      ]
                        .filter((part) => part !== undefined && part !== "")
                        .join(" · "),
                    )}
                  />
                  <AccountRow label="Enviado" value={formatDateTime(application.submittedAt)} />
                  {application.reviewedAt !== undefined ? (
                    <AccountRow
                      label="Revisado"
                      value={formatDateTime(application.reviewedAt)}
                    />
                  ) : null}
                  <AccountRow
                    label="Firma digital (datos personales)"
                    value={
                      application.personalDataConsentAt !== undefined
                        ? `Autorizada · ${formatDateTime(application.personalDataConsentAt)}`
                        : "No registrada"
                    }
                    last={
                      (application.licensePhotoUrls ?? []).length === 0 &&
                      application.licensePdfUrl === null &&
                      application.conductorRecordPdfUrl === null &&
                      application.culPdfUrl === null
                    }
                  />

                  <Text
                    style={{
                      marginTop: 12,
                      marginBottom: 8,
                      fontFamily: POPPINS.semibold,
                      fontSize: 13,
                      color: MOBILITY.muted,
                    }}
                  >
                    Fotos del brevete
                  </Text>
                  {(application.licensePhotoUrls ?? []).length === 0 ? (
                    <AccountHelperText>Sin fotos disponibles.</AccountHelperText>
                  ) : (
                    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12, marginBottom: 8 }}>
                      {(application.licensePhotoUrls ?? []).map((url, index) => {
                        const label = photoLabels[index] ?? `Foto ${index + 1}`;
                        return (
                          <AccountDocumentThumb
                            key={`${url}-${index}`}
                            label={label}
                            uri={url}
                            onPress={() =>
                              setPreview({ uri: url, name: label, kind: "image" })
                            }
                          />
                        );
                      })}
                    </View>
                  )}

                  <Text
                    style={{
                      marginTop: 8,
                      marginBottom: 4,
                      fontFamily: POPPINS.semibold,
                      fontSize: 13,
                      color: MOBILITY.muted,
                    }}
                  >
                    Documentos PDF
                  </Text>
                  <PdfDocuments
                    licensePdfUrl={application.licensePdfUrl}
                    conductorRecordPdfUrl={application.conductorRecordPdfUrl}
                    culPdfUrl={application.culPdfUrl}
                    onOpen={setPreview}
                  />
                </>
              )}
            </View>
          </AccountSectionCard>

          <View style={{ marginTop: 12 }}>
            <DriverPayoutConfig
              driver={driver}
              fallbackName={fallbackName}
              identityLocked={identityLocked}
            />
          </View>
        </AccountScrollBody>
      </ScrollView>

      <DocumentPreviewModal file={preview} onClose={() => setPreview(null)} />
    </>
  );
}

function PdfDocuments({
  licensePdfUrl,
  conductorRecordPdfUrl,
  culPdfUrl,
  onOpen,
}: {
  licensePdfUrl: string | null;
  conductorRecordPdfUrl: string | null;
  culPdfUrl: string | null;
  onOpen: (file: PreviewFile) => void;
}) {
  return (
  <View>
      {licensePdfUrl !== null ? (
        <AccountPressableLink
          label="Brevete digital"
          onPress={() =>
            onOpen({ uri: licensePdfUrl, name: "Brevete digital", kind: "pdf" })
          }
        />
      ) : null}
      {conductorRecordPdfUrl !== null ? (
        <AccountPressableLink
          label="Récord de conductor"
          onPress={() =>
            onOpen({
              uri: conductorRecordPdfUrl,
              name: "Récord de conductor",
              kind: "pdf",
            })
          }
        />
      ) : (
        <AccountHelperText>Récord de conductor: no se subió PDF.</AccountHelperText>
      )}
      {culPdfUrl !== null ? (
        <AccountPressableLink
          label="CUL"
          onPress={() => onOpen({ uri: culPdfUrl, name: "CUL", kind: "pdf" })}
          last
        />
      ) : (
        <AccountHelperText>CUL: no se subió PDF.</AccountHelperText>
      )}
  </View>
  );
}