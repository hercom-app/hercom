import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import type { Doc, Id } from "@proyecto/backend/dataModel";
import { uploadToConvex } from "../lib/driverRegistration";
import { convexErrorMessage } from "../lib/convexErrorMessage";
import { promptProfilePhoto, useRecoveredLocalPhoto } from "../lib/pickProfilePhoto";
import { DriverPayoutConfig } from "./DriverPayoutConfig";
import {
  DocumentPreviewModal,
  type PreviewFile,
} from "./DocumentPreviewModal";
import {
  AccountCardIntro,
  AccountHelperText,
  AccountLabeledStatusRow,
  AccountPreviewRow,
  AccountPrimaryButton,
  AccountRow,
  AccountScrollBody,
  AccountSectionCard,
  AccountSectionLabel,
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
  phone?: string;
};

type DriverMyDataProps = {
  driver: DriverPayoutFields;
  fallbackName?: string;
  email?: string | null;
  phone?: string | null;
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

function initialsFrom(name: string): string {
  const letters = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase();
  return letters !== "" ? letters : "H";
}

function PublicCardEditor({
  onPreview,
  displayName,
}: {
  onPreview: (file: PreviewFile) => void;
  displayName: string;
}) {
  const card = useQuery(api.drivers.getMyPublicCard);
  const generateUploadUrl = useMutation(api.users.generateUploadUrl);
  const updateCard = useMutation(api.drivers.updateMyPublicCard);
  const [aboutMe, setAboutMe] = useState("");
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [photoMime, setPhotoMime] = useState("image/jpeg");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const aboutRef = useRef(aboutMe);
  aboutRef.current = card?.aboutMe ?? aboutMe;

  useRecoveredLocalPhoto("driver-public-photo", (photo) => {
    setPhotoUri(photo.uri);
    setPhotoMime(photo.mimeType);
    setSaving(true);
    void (async () => {
      try {
        const publicPhotoStorageId = await uploadToConvex(
          generateUploadUrl,
          photo.uri,
          photo.mimeType,
        );
        await updateCard({
          aboutMe: aboutRef.current,
          publicPhotoStorageId,
        });
        setPhotoUri(null);
        setSaved(true);
      } catch (saveError) {
        setError(convexErrorMessage(saveError, "No se pudo guardar la foto."));
      } finally {
        setSaving(false);
      }
    })();
  });

  useEffect(() => {
    if (card !== undefined && card !== null) {
      setAboutMe(card.aboutMe);
    }
  }, [card]);

  const previewUri = photoUri ?? card?.photoUrl ?? null;

  async function choosePhoto() {
    if (saving || card === undefined) {
      return;
    }
    setError(null);
    try {
      const picked = await promptProfilePhoto({ target: "driver-public-photo" });
      if (picked === null) {
        return;
      }
      setPhotoUri(picked.uri);
      setPhotoMime(picked.mimeType);
      setSaving(true);
      setSaved(false);
      const publicPhotoStorageId = await uploadToConvex(
        generateUploadUrl,
        picked.uri,
        picked.mimeType,
      );
      await updateCard({
        aboutMe,
        publicPhotoStorageId,
      });
      setPhotoUri(null);
      setSaved(true);
    } catch (pickError) {
      setError(
        pickError instanceof Error ? pickError.message : "No se pudo abrir la foto.",
      );
    } finally {
      setSaving(false);
    }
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
        convexErrorMessage(saveError, "No se pudo guardar."),
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <AccountSectionCard>
      <View style={{ paddingTop: 10, paddingBottom: 4 }}>
        <AccountCardIntro title="Así te ve el cliente" />
        <View style={{ alignItems: "center", paddingVertical: 8 }}>
          <View style={{ width: 132, height: 132 }}>
            <Pressable
              onPress={() => {
                if (previewUri !== null) {
                  onPreview({ uri: previewUri, name: "Selfie", kind: "image" });
                  return;
                }
                void choosePhoto();
              }}
              accessibilityRole="button"
              accessibilityLabel={previewUri !== null ? "Ver selfie" : "Subir foto"}
              style={{ width: 132, height: 132 }}
            >
              {previewUri !== null ? (
                <Image
                  source={{ uri: previewUri }}
                  style={{
                    width: 132,
                    height: 132,
                    borderRadius: 66,
                    backgroundColor: MOBILITY.well,
                  }}
                />
              ) : (
                <View
                  style={{
                    width: 132,
                    height: 132,
                    borderRadius: 66,
                    backgroundColor: MOBILITY.accent,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Text
                    style={{
                      fontFamily: POPPINS.bold,
                      fontSize: 40,
                      color: MOBILITY.accentInk,
                    }}
                  >
                    {initialsFrom(displayName)}
                  </Text>
                </View>
              )}
            </Pressable>
            <Pressable
              onPress={() => void choosePhoto()}
              disabled={saving}
              accessibilityRole="button"
              accessibilityLabel="Subir foto desde la cámara o la galería"
              hitSlop={8}
              style={{
                position: "absolute",
                right: -2,
                bottom: -2,
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: MOBILITY.surface,
                borderWidth: 1,
                borderColor: MOBILITY.border,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {saving ? (
                <ActivityIndicator size="small" color={MOBILITY.ink} />
              ) : (
                <Ionicons name="camera" size={18} color={MOBILITY.ink} />
              )}
            </Pressable>
          </View>
        </View>
        <Pressable
          onPress={() => void choosePhoto()}
          accessibilityRole="button"
          accessibilityLabel="Selfie"
          style={{
            width: "100%",
            flexDirection: "row",
            flexWrap: "nowrap",
            alignItems: "center",
            gap: 12,
            paddingVertical: 12,
          }}
        >
          <Text
            style={{
              flex: 1,
              fontFamily: POPPINS.medium,
              fontSize: 15,
              color: MOBILITY.ink,
            }}
          >
            Selfie
          </Text>
          <View
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              backgroundColor: MOBILITY.well,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Ionicons name="person-outline" size={19} color={MOBILITY.ink} />
          </View>
        </Pressable>
        <Text
          style={{
            fontFamily: POPPINS.semibold,
            fontSize: 13,
            color: MOBILITY.muted,
            marginTop: 8,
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

/** Expediente del chofer — vista edición MOBILITY. */
export function DriverMyData({
  driver,
  fallbackName = "",
  email = null,
  phone = null,
}: DriverMyDataProps) {
  const application = useQuery(api.driverApplications.getMyApplication);
  const me = useQuery(api.users.getMe);
  const accountEmail = display(email ?? me?.email);
  const accountPhone = display(phone ?? me?.phone);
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
          <PublicCardEditor onPreview={setPreview} displayName={fallbackName} />

          <AccountSectionLabel>Registro de chofer</AccountSectionLabel>
          <AccountSectionCard>
            <View style={{ paddingVertical: 4 }}>
              {application === null ? (
                <>
                  <AccountLabeledStatusRow
                    label="Estado"
                    chipLabel="Sin solicitud"
                    tone="idle"
                    last={accountEmail === "—" && accountPhone === "—"}
                  />
                  <AccountRow label="Correo" value={accountEmail} />
                  <AccountRow label="Teléfono" value={accountPhone} last />
                  <AccountHelperText>
                    No hay una solicitud de registro asociada a esta cuenta.
                  </AccountHelperText>
                </>
              ) : (
                <>
                  <AccountLabeledStatusRow
                    label="Estado"
                    chipLabel={status?.label ?? "—"}
                    tone={status?.tone ?? "idle"}
                  />
                  <AccountRow label="Correo" value={accountEmail} />
                  <AccountRow
                    label="Teléfono"
                    value={accountPhone}
                    last={false}
                  />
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
                  />

                  {(application.licensePhotoUrls ?? []).length > 0 ? (
                    <>
                      <SectionDividerLabel>Fotos del brevete</SectionDividerLabel>
                      {(application.licensePhotoUrls ?? []).map((url, index) => {
                        const label = photoLabels[index] ?? `Foto ${index + 1}`;
                        const isLastPhoto = index === (application.licensePhotoUrls ?? []).length - 1;
                        const hasPdfs =
                          application.licensePdfUrl !== null ||
                          application.conductorRecordPdfUrl !== null ||
                          application.culPdfUrl !== null;
                        return (
                          <AccountPreviewRow
                            key={`${url}-${index}`}
                            title={label}
                            icon={/selfie/i.test(label) ? "person-outline" : "image-outline"}
                            onPress={() =>
                              setPreview({ uri: url, name: label, kind: "image" })
                            }
                            last={isLastPhoto && !hasPdfs}
                          />
                        );
                      })}
                    </>
                  ) : null}

                  <SectionDividerLabel>Documentos PDF</SectionDividerLabel>
                  <PdfPreviewRows application={application} onOpen={setPreview} />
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

function SectionDividerLabel({ children }: { children: string }) {
  return (
    <Text
      style={{
        marginTop: 12,
        marginBottom: 4,
        fontFamily: POPPINS.semibold,
        fontSize: 13,
        color: MOBILITY.muted,
      }}
    >
      {children}
    </Text>
  );
}

function PdfPreviewRows({
  application,
  onOpen,
}: {
  application: Doc<"driverApplications">;
  onOpen: (file: PreviewFile) => void;
}) {
  const rows: { key: string; title: string; uri: string | null; fallback: string }[] = [
    {
      key: "license",
      title: "Brevete digital",
      uri: application.licensePdfUrl,
      fallback: "Brevete digital no disponible",
    },
    {
      key: "record",
      title: "Récord de conductor",
      uri: application.conductorRecordPdfUrl,
      fallback: "Récord de conductor no disponible",
    },
    {
      key: "cul",
      title: "CUL",
      uri: application.culPdfUrl,
      fallback: "CUL no disponible",
    },
  ];

  return (
    <View>
      {rows.map((row, index) =>
        row.uri !== null ? (
          <AccountPreviewRow
            key={row.key}
            title={row.title}
            onPress={() => onOpen({ uri: row.uri!, name: row.title, kind: "pdf" })}
            last={index === rows.length - 1}
          />
        ) : (
          <AccountRow
            key={row.key}
            label={row.title}
            value="No subido"
            last={index === rows.length - 1}
          />
        ),
      )}
    </View>
  );
}