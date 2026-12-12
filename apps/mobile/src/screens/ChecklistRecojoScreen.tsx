import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useMutation, useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import type { Id } from "@proyecto/backend/dataModel";
import {
  VEHICLE_PHOTO_SLOT_COUNT,
  VEHICLE_PHOTO_SLOTS,
  type VehiclePhotoSlot,
} from "@proyecto/backend/vehicleChecklistPhotos";
import { CarDamageCanvas, type DamageMark } from "../components/CarDamageCanvas";
import { PassengerBanner } from "../components/PassengerBanner";
import { DrawerIcon } from "../components/DrawerIcons";
import {
  countFilledVehiclePhotos,
  VehicleChecklistPhotos,
  type VehiclePhotoDraft,
} from "../components/VehicleChecklistPhotos";
import {
  CheckRow,
  ErrorText,
  FilledInput,
  GroupDivider,
  PillButton,
  SectionTitle,
  SoftGroup,
} from "../components/driver/driverUi";
import { useAppTheme } from "../contexts/ThemeContext";
import { HERCOM_COLORS, POPPINS } from "../constants/theme";
import { convexErrorMessage } from "../lib/convexErrorMessage";
import { uploadToConvex } from "../lib/driverRegistration";

type Props = {
  serviceId: Id<"services">;
  onBack: () => void;
};

export function ChecklistRecojoScreen({ serviceId, onBack }: Props) {
  const insets = useSafeAreaInsets();
  const { colors, border } = useAppTheme();
  const checklist = useQuery(api.serviceChecklists.getForMyService, {
    serviceId,
  });
  const service = useQuery(api.services.getById, { serviceId });
  const upsert = useMutation(api.serviceChecklists.upsertPickupChecklist);
  const saveDraft = useMutation(api.serviceChecklists.savePickupDraft);
  const markChecklistStarted = useMutation(
    api.serviceChecklists.markChecklistStarted,
  );
  const generateUploadUrl = useMutation(api.serviceChecklists.generateUploadUrl);

  const [hasPropertyCard, setHasPropertyCard] = useState(false);
  const [hasSoat, setHasSoat] = useState(false);
  const [hasTechnicalInspection, setHasTechnicalInspection] = useState(false);
  const [vehicleMake, setVehicleMake] = useState("");
  const [vehicleModel, setVehicleModel] = useState("");
  const [vehicleYear, setVehicleYear] = useState("");
  const [damageMarks, setDamageMarks] = useState<DamageMark[]>([]);
  const [damageNotes, setDamageNotes] = useState("");
  const [hasInsurance, setHasInsurance] = useState(false);
  const [insuranceNotes, setInsuranceNotes] = useState("");
  const [vehiclePhotos, setVehiclePhotos] = useState<
    Partial<Record<VehiclePhotoSlot, VehiclePhotoDraft>>
  >({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hasLoadedOnce = useRef(false);
  const markedChecklistStart = useRef(false);
  const hydrated = useRef(false);
  const draftTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const draftRef = useRef({
    hasPropertyCard,
    hasSoat,
    hasTechnicalInspection,
    vehicleMake,
    vehicleModel,
    vehicleYear,
    damageMarks,
    damageNotes,
    hasInsurance,
    insuranceNotes,
  });
  draftRef.current = {
    hasPropertyCard,
    hasSoat,
    hasTechnicalInspection,
    vehicleMake,
    vehicleModel,
    vehicleYear,
    damageMarks,
    damageNotes,
    hasInsurance,
    insuranceNotes,
  };
  if (checklist !== undefined) {
    hasLoadedOnce.current = true;
  }

  useEffect(() => {
    if (markedChecklistStart.current) {
      return;
    }
    markedChecklistStart.current = true;
    void markChecklistStarted({ serviceId }).catch(() => {
      markedChecklistStart.current = false;
    });
  }, [markChecklistStarted, serviceId]);

  useEffect(() => {
    if (checklist === null || checklist === undefined) return;
    setHasPropertyCard(checklist.hasPropertyCard);
    setHasSoat(checklist.hasSoat);
    setHasTechnicalInspection(checklist.hasTechnicalInspection === true);
    setVehicleMake(checklist.vehicleMake ?? "");
    setVehicleModel(checklist.vehicleModel ?? "");
    setVehicleYear(
      checklist.vehicleYear !== undefined ? String(checklist.vehicleYear) : "",
    );
    setDamageMarks((checklist.damageMarks ?? []) as DamageMark[]);
    setDamageNotes(checklist.damageNotes ?? "");
    setHasInsurance(checklist.hasInsurance === true);
    setInsuranceNotes(checklist.insuranceNotes ?? "");
    const nextPhotos: Partial<Record<VehiclePhotoSlot, VehiclePhotoDraft>> = {};
    for (const photo of checklist.vehiclePhotos ?? []) {
      nextPhotos[photo.slot] = {
        storageId: photo.storageId,
        url: photo.url,
      };
    }
    setVehiclePhotos(nextPhotos);
    hydrated.current = true;
  }, [checklist?._id]);

  useEffect(() => {
    if (checklist === null) {
      hydrated.current = true;
    }
  }, [checklist]);

  useEffect(() => {
    return () => {
      if (draftTimer.current !== null) {
        clearTimeout(draftTimer.current);
      }
    };
  }, []);

  function draftPayload(
    overrides?: Partial<typeof draftRef.current>,
    photo?: { slot: VehiclePhotoSlot; storageId: Id<"_storage"> },
  ) {
    const current = { ...draftRef.current, ...overrides };
    const yearNum = Number(current.vehicleYear);
    return {
      serviceId,
      hasPropertyCard: current.hasPropertyCard,
      hasSoat: current.hasSoat,
      hasTechnicalInspection: current.hasTechnicalInspection,
      hasVehicleDamage: current.damageMarks.length > 0,
      damageMarks: current.damageMarks,
      ...(current.damageNotes.trim() !== ""
        ? { damageNotes: current.damageNotes.trim() }
        : {}),
      ...(current.vehicleMake.trim() !== ""
        ? { vehicleMake: current.vehicleMake.trim() }
        : {}),
      ...(current.vehicleModel.trim() !== ""
        ? { vehicleModel: current.vehicleModel.trim() }
        : {}),
      ...(Number.isFinite(yearNum) && yearNum > 1900
        ? { vehicleYear: yearNum }
        : {}),
      hasInsurance: current.hasInsurance,
      ...(current.hasInsurance && current.insuranceNotes.trim() !== ""
        ? { insuranceNotes: current.insuranceNotes.trim() }
        : {}),
      ...(photo !== undefined ? { photo } : {}),
    };
  }

  async function persistDraft(
    overrides?: Partial<typeof draftRef.current>,
    photo?: { slot: VehiclePhotoSlot; storageId: Id<"_storage"> },
  ) {
    if (!hydrated.current) {
      return;
    }
    if (overrides !== undefined) {
      draftRef.current = { ...draftRef.current, ...overrides };
    }
    try {
      await saveDraft(draftPayload(overrides, photo));
    } catch (draftError) {
      setError(convexErrorMessage(draftError, "No se pudo guardar el avance."));
    }
  }

  function queueDraft(overrides: Partial<typeof draftRef.current>) {
    draftRef.current = { ...draftRef.current, ...overrides };
    if (draftTimer.current !== null) {
      clearTimeout(draftTimer.current);
    }
    draftTimer.current = setTimeout(() => {
      void persistDraft();
    }, 500);
  }

  const docsDone = [hasPropertyCard, hasSoat, hasTechnicalInspection].filter(Boolean).length;
  const docsOk = docsDone === 3;
  const photosDone = countFilledVehiclePhotos(vehiclePhotos);
  const photosOk = photosDone === VEHICLE_PHOTO_SLOT_COUNT;
  const hasMarks = damageMarks.length > 0;
  const notesOk = !hasMarks || damageNotes.trim().length > 0;
  const canSave = docsOk && photosOk && notesOk;
  const requiredTotal = VEHICLE_PHOTO_SLOT_COUNT + (hasMarks ? 4 : 3);
  const requiredDone = docsDone + photosDone + (hasMarks && notesOk ? 1 : 0);

  async function handleSave() {
    if (!canSave) {
      setError(
        !docsOk
          ? "Verifica tarjeta de propiedad, SOAT y revisión técnica."
          : !photosOk
            ? "Toma las 6 fotos del vehículo (frente, posterior, laterales, interior y kilometraje)."
            : "Describe las abolladuras que marcaste.",
      );
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const uploadedPhotos = [];
      for (const slot of VEHICLE_PHOTO_SLOTS) {
        const draft = vehiclePhotos[slot];
        if (draft?.local !== undefined) {
          const storageId = await uploadToConvex(
            () => generateUploadUrl({}),
            draft.local.uri,
            draft.local.mimeType,
          );
          uploadedPhotos.push({ slot, storageId });
          continue;
        }
        if (draft?.storageId !== undefined) {
          uploadedPhotos.push({
            slot,
            storageId: draft.storageId,
          });
          continue;
        }
        throw new Error(
          "Toma las 6 fotos del vehículo (frente, posterior, laterales, interior y kilometraje).",
        );
      }
      const yearNum = Number(vehicleYear);
      await upsert({
        serviceId,
        hasVehicleDamage: hasMarks,
        damageMarks,
        ...(damageNotes.trim() ? { damageNotes: damageNotes.trim() } : {}),
        hasPropertyCard,
        hasSoat,
        hasTechnicalInspection,
        ...(vehicleMake.trim() ? { vehicleMake: vehicleMake.trim() } : {}),
        ...(vehicleModel.trim() ? { vehicleModel: vehicleModel.trim() } : {}),
        ...(Number.isFinite(yearNum) && yearNum > 1900
          ? { vehicleYear: yearNum }
          : {}),
        hasInsurance,
        ...(hasInsurance && insuranceNotes.trim()
          ? { insuranceNotes: insuranceNotes.trim() }
          : {}),
        vehiclePhotos: uploadedPhotos,
      });
      onBack();
    } catch (e) {
      setError(convexErrorMessage(e, "No se pudo guardar."));
    } finally {
      setSaving(false);
    }
  }

  if (checklist === undefined && !hasLoadedOnce.current) {
    return (
      <View
        style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.base }}
      >
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, paddingTop: insets.top, backgroundColor: colors.base }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={Platform.OS === "ios" ? insets.top : 0}
    >
      <View style={{ paddingHorizontal: 12, paddingTop: 8 }}>
        <TouchableOpacity
          onPress={onBack}
          accessibilityLabel="Volver al servicio"
          style={{
            width: 48,
            height: 48,
            alignItems: "center",
            justifyContent: "center",
            transform: [{ rotate: "180deg" }],
          }}
        >
          <DrawerIcon name="chevron" color={colors.textStrong} size={26} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24 }}
      >
        <Text style={{ fontFamily: POPPINS.bold, fontSize: 30, color: colors.textStrong }}>
          Checklist de recojo
        </Text>
        <Text style={{ marginTop: 4, fontFamily: POPPINS.regular, fontSize: 16, color: colors.text }}>
          Revisa el vehículo del cliente antes de iniciar el viaje.
        </Text>
        {service !== undefined && service !== null && (
          <PassengerBanner
            forSelf={service.forSelf}
            passengerName={service.passengerName}
            passengerPhone={service.passengerPhone}
          />
        )}

        <View style={{ marginTop: 16, marginBottom: 24 }}>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.surfaceSunken, overflow: "hidden" }}>
            <View
              style={{
                width: `${(requiredDone / requiredTotal) * 100}%`,
                height: "100%",
                borderRadius: 4,
                backgroundColor: canSave ? HERCOM_COLORS.success : HERCOM_COLORS.primary,
              }}
            />
          </View>
          <Text style={{ marginTop: 6, fontFamily: POPPINS.medium, fontSize: 14, color: colors.steel }}>
            {canSave ? "Todo listo para guardar" : `${requiredDone} de ${requiredTotal} obligatorios`}
          </Text>
        </View>

        <Section title="Documentos">
          <SoftGroup>
            <CheckRow
              label="Tarjeta de propiedad"
              checked={hasPropertyCard}
              onPress={() => {
                const next = !hasPropertyCard;
                setHasPropertyCard(next);
                void persistDraft({ hasPropertyCard: next });
              }}
            />
            <GroupDivider />
            <CheckRow
              label="SOAT vigente"
              checked={hasSoat}
              onPress={() => {
                const next = !hasSoat;
                setHasSoat(next);
                void persistDraft({ hasSoat: next });
              }}
            />
            <GroupDivider />
            <CheckRow
              label="Revisión técnica"
              checked={hasTechnicalInspection}
              onPress={() => {
                const next = !hasTechnicalInspection;
                setHasTechnicalInspection(next);
                void persistDraft({ hasTechnicalInspection: next });
              }}
            />
          </SoftGroup>
        </Section>

        <Section title="Fotos del vehículo">
          <VehicleChecklistPhotos
            photos={vehiclePhotos}
            onCaptured={(slot, photo) => {
              setError(null);
              setVehiclePhotos((current) => ({
                ...current,
                [slot]: { local: photo },
              }));
              void (async () => {
                try {
                  const storageId = await uploadToConvex(
                    () => generateUploadUrl({}),
                    photo.uri,
                    photo.mimeType,
                  );
                  setVehiclePhotos((current) => ({
                    ...current,
                    [slot]: { local: photo, storageId },
                  }));
                  await persistDraft(undefined, { slot, storageId });
                } catch (uploadError) {
                  setError(
                    convexErrorMessage(
                      uploadError,
                      "No se pudo guardar la foto. Sigue en esta pantalla y vuelve a intentarlo.",
                    ),
                  );
                }
              })();
            }}
            onError={setError}
          />
        </Section>

        <Section title="Vehículo" optional>
          <View style={{ flexDirection: "row", gap: 10 }}>
            <FilledInput
              value={vehicleMake}
              onChangeText={(value) => {
                setVehicleMake(value);
                queueDraft({ vehicleMake: value });
              }}
              placeholder="Marca"
              accessibilityLabel="Marca"
              style={{ flex: 1 }}
            />
            <FilledInput
              value={vehicleModel}
              onChangeText={(value) => {
                setVehicleModel(value);
                queueDraft({ vehicleModel: value });
              }}
              placeholder="Modelo"
              accessibilityLabel="Modelo"
              style={{ flex: 1 }}
            />
          </View>
          <FilledInput
            value={vehicleYear}
            onChangeText={(text) => {
              const value = text.replace(/\D/g, "").slice(0, 4);
              setVehicleYear(value);
              queueDraft({ vehicleYear: value });
            }}
            placeholder="Año"
            accessibilityLabel="Año"
            keyboardType="number-pad"
            style={{ marginTop: 10 }}
          />
        </Section>

        <Section title="Abolladuras">
          <CarDamageCanvas
            marks={damageMarks}
            onChange={(marks) => {
              setDamageMarks(marks);
              queueDraft({ damageMarks: marks });
            }}
          />
        </Section>

        <Section title="Observaciones" optional={!hasMarks}>
          <FilledInput
            value={damageNotes}
            onChangeText={(value) => {
              setDamageNotes(value);
              queueDraft({ damageNotes: value });
            }}
            placeholder={hasMarks ? "Describe las marcas que señalaste" : "Estado general del vehículo"}
            multiline
            textAlignVertical="top"
            style={{
              minHeight: 96,
              borderWidth: hasMarks && !notesOk ? 2 : 0,
              borderColor: HERCOM_COLORS.warning,
            }}
          />
        </Section>

        <Section title="Seguro" optional>
          <SoftGroup>
            <CheckRow
              label="Tiene seguro vigente"
              checked={hasInsurance}
              onPress={() => {
                const next = !hasInsurance;
                setHasInsurance(next);
                void persistDraft({ hasInsurance: next });
              }}
            />
          </SoftGroup>
          {hasInsurance && (
            <FilledInput
              value={insuranceNotes}
              onChangeText={(value) => {
                setInsuranceNotes(value);
                queueDraft({ insuranceNotes: value });
              }}
              placeholder="Aseguradora o n.° de póliza"
              style={{ marginTop: 10 }}
            />
          )}
        </Section>
      </ScrollView>

      <View
        style={{
          paddingHorizontal: 20,
          paddingTop: 12,
          paddingBottom: insets.bottom + 12,
          borderTopWidth: 1,
          borderTopColor: border,
          backgroundColor: colors.base,
        }}
      >
        <PillButton
          label="Guardar checklist"
          onPress={() => void handleSave()}
          loading={saving}
          disabled={!canSave}
        />
        <ErrorText message={error} />
      </View>
    </KeyboardAvoidingView>
  );
}

function Section({
  title,
  optional = false,
  children,
}: {
  title: string;
  optional?: boolean;
  children: ReactNode;
}) {
  const { colors } = useAppTheme();
  return (
    <View style={{ marginBottom: 28 }}>
      <SectionTitle>
        {title}
        {optional && (
          <Text style={{ fontFamily: POPPINS.regular, fontSize: 15, color: colors.steel }}>
            {"  · opcional"}
          </Text>
        )}
      </SectionTitle>
      {children}
    </View>
  );
}
