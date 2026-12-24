import { useEffect, useMemo, useState } from "react";
import {
  ActionSheetIOS,
  Alert,
  AppState,
  Image,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { useAction, useMutation, useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import { normalizePersonNamePart } from "@proyecto/backend/personName";
import {
  DEFAULT_COUNTRY_CODE,
  DriverRegionFields,
} from "../components/DriverRegionFields";
import {
  DocumentPreviewModal,
  type PreviewFile,
} from "../components/DocumentPreviewModal";
import { AccountPrimaryButton } from "../components/client/ClientAccountUi";
import { GoogleSignInButton } from "../components/GoogleSignInButton";
import { HamburgerButton } from "../components/HamburgerButton";
import { MobilityCtaButton } from "../components/MobilityCtaButton";
import { OfficialDocumentHint } from "../components/OfficialDocumentHint";
import { SideDrawer } from "../components/SideDrawer";
import {
  UiChip,
  UiFieldError,
  UiInput,
} from "../components/ui";
import {
  TacticalText,
} from "../components/tactical";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAppMode } from "../contexts/AppModeContext";
import { useAndroidBackHandler } from "../hooks/useAndroidBackHandler";
import {
  MOBILITY,
  POPPINS,
  TACTICAL_COLORS,
} from "../constants/theme";

const fieldLabelStyle = {
  fontFamily: POPPINS.semibold,
  fontSize: 13,
  lineHeight: 18,
  color: MOBILITY.muted,
  marginBottom: 8,
} as const;

const linkLabelStyle = {
  fontFamily: POPPINS.semibold,
  fontSize: 14,
  lineHeight: 20,
  color: MOBILITY.accent,
} as const;
import {
  CONDUCTOR_RECORD_URL,
  CUL_INFO_URL,
  DIGITAL_LICENSE_URL,
} from "../constants/officialDocuments";
import { PERU_LICENSE_CLASS_A } from "../constants/peruLicenseCategories";
import {
  clearDriverRegistrationDraft,
  DOCUMENT_UPLOAD_USER_MESSAGE,
  isDocumentUploadError,
  loadDriverRegistrationDraft,
  saveDriverRegistrationDraft,
  savePendingDriverRegistration,
  stageReadableLocalFile,
  submitDriverApplicationFromPending,
  type DriverRegistrationDraft,
  type PendingDriverRegistration,
} from "../lib/driverRegistration";
import { composeBirthDate, isAtLeast18 } from "../lib/age";
import {
  getDriverRegistrationFieldErrors,
  getInvalidDriverRegistrationFields,
  type DriverRegistrationFieldKey,
} from "../lib/driverRegistrationValidation";
import { convexErrorMessage } from "../lib/convexErrorMessage";
import {
  captureImage,
  requestPhotoSource,
  useRecoveredLocalPhoto,
} from "../lib/pickProfilePhoto";
import { waitForAppActive } from "../lib/waitForAppActive";
import { AppModal } from "../components/AppModal";
import { LegalDocumentModal } from "../components/LegalDocumentModal";
import {
  DRIVER_PERSONAL_DATA_CONSENT,
  PRIVACY_DOCUMENT,
  TERMS_DOCUMENT,
} from "@proyecto/legal";

type LicenseFormat = "physical" | "digital";
type VehicleBodyType = "auto" | "camioneta";
type LocalPhoto = { uri: string; mimeType: string };
type LocalDoc = { uri: string; name: string; kind: "image" | "pdf" };

type DriverRegisterScreenProps = {
  onBack: () => void;
  onSelectMenuSection?: (section: string) => void;
  onError?: (message: string) => void;
  submitAsAuthenticated?: boolean;
  onSubmitSuccess?: () => void;
};

export function DriverRegisterScreen({
  onBack,
  onSelectMenuSection,
  onError,
  submitAsAuthenticated = false,
  onSubmitSuccess,
}: DriverRegisterScreenProps) {
  const insets = useSafeAreaInsets();
  const { userName } = useAppMode();
  const me = useQuery(api.users.getMe);
  const notifications = useQuery(api.notifications.listMine, { limit: 8 });
  const generateUploadUrl = useMutation(api.driverApplications.generateUploadUrl);
  const submitApplication = useMutation(api.driverApplications.submit);
  const lookupReniec = useAction(api.reniec.lookupDniForDriverApp);
  const reniecQuota = useQuery(api.reniec.getDriverLookupQuota);

  const [dni, setDni] = useState("");
  const [yearsDrivingExperience, setYearsDrivingExperience] = useState("");
  const [firstName, setFirstName] = useState("");
  const [firstLastName, setFirstLastName] = useState("");
  const [secondLastName, setSecondLastName] = useState("");
  const [sex, setSex] = useState<"M" | "F" | null>(null);
  const [birthDay, setBirthDay] = useState("");
  const [birthMonth, setBirthMonth] = useState("");
  const [birthYear, setBirthYear] = useState("");

  const [countryCode, setCountryCode] = useState(DEFAULT_COUNTRY_CODE);
  const [department, setDepartment] = useState("");
  const [province, setProvince] = useState("");
  const [district, setDistrict] = useState("");

  const [licenseNumber, setLicenseNumber] = useState("");
  const [licenseCategory, setLicenseCategory] = useState<string>(
    PERU_LICENSE_CLASS_A[0],
  );
  const [licenseFormat, setLicenseFormat] = useState<LicenseFormat>("physical");
  const [licenseFront, setLicenseFront] = useState<LocalPhoto | null>(null);
  const [licenseBack, setLicenseBack] = useState<LocalPhoto | null>(null);
  const [licenseSelfie, setLicenseSelfie] = useState<LocalPhoto | null>(null);
  const [licenseDigital, setLicenseDigital] = useState<LocalDoc | null>(null);
  const [vehicleBodyType, setVehicleBodyType] =
    useState<VehicleBodyType | null>(null);
  const [culPdf, setCulPdf] = useState<LocalDoc | null>(null);
  const [conductorRecordPdf, setConductorRecordPdf] = useState<LocalDoc | null>(
    null,
  );

  const [preview, setPreview] = useState<PreviewFile | null>(null);
  const [readyForGoogle, setReadyForGoogle] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [personalDataConsent, setPersonalDataConsent] = useState(false);
  const [legalDoc, setLegalDoc] = useState<
    "consent" | "privacy" | "terms" | null
  >(null);
  const [reniecLoading, setReniecLoading] = useState(false);
  const [dniReniecValidated, setDniReniecValidated] = useState(false);
  const [reniecManualFallback, setReniecManualFallback] = useState(false);
  const [reniecManualMessage, setReniecManualMessage] = useState<string | null>(
    null,
  );
  const namesEditable = reniecManualFallback;
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [incompleteModalVisible, setIncompleteModalVisible] = useState(false);

  const dniCheck = useQuery(
    api.users.getDniRegistration,
    dni.length === 8 ? { dni } : "skip",
  );
  const dniTakenByOther =
    dniCheck?.registered === true && dniCheck.isMine !== true;
  const dniCheckPending = dni.length === 8 && dniCheck === undefined;

  const unreadNotifications = (notifications ?? []).filter(
    (n) => n.readAt === undefined,
  ).length;

  useAndroidBackHandler(() => {
    if (menuOpen) {
      setMenuOpen(false);
      return true;
    }
    if (preview !== null) {
      setPreview(null);
      return true;
    }
    if (legalDoc !== null) {
      setLegalDoc(null);
      return true;
    }
    if (incompleteModalVisible) {
      setIncompleteModalVisible(false);
      return true;
    }
    onBack();
    return true;
  });

  const drawer = (
    <SideDrawer
      visible={menuOpen}
      onClose={() => setMenuOpen(false)}
      userName={userName}
      avatarUrl={me?.selfieUrl}
      unreadCount={unreadNotifications}
      activeItem=""
      onSelectItem={(key) => {
        setMenuOpen(false);
        if (onSelectMenuSection !== undefined) {
          onSelectMenuSection(key);
        } else {
          onBack();
        }
      }}
    />
  );

  useEffect(() => {
    if (!personalDataConsent) {
      setReadyForGoogle(false);
    }
  }, [personalDataConsent]);

  function notifyDocumentFileProblem() {
    setFormError(DOCUMENT_UPLOAD_USER_MESSAGE);
    Alert.alert("Archivo no válido", DOCUMENT_UPLOAD_USER_MESSAGE);
  }

  useEffect(() => {
    if (draftLoaded) {
      return;
    }
    void (async () => {
      const draft = await loadDriverRegistrationDraft();
      if (draft === null) {
        setDraftLoaded(true);
        return;
      }
      setDni(draft.dni);
      setFirstName(draft.firstName);
      setFirstLastName(draft.firstLastName);
      setSecondLastName(draft.secondLastName);
      setSex(draft.sex);
      setBirthDay(draft.birthDay);
      setBirthMonth(draft.birthMonth);
      setBirthYear(draft.birthYear);
      setYearsDrivingExperience(draft.drivingExperienceYears);
      setCountryCode(draft.countryCode);
      setDepartment(draft.department);
      setProvince(draft.province);
      setDistrict(draft.district);
      setLicenseNumber(draft.licenseNumber);
      setLicenseCategory(draft.licenseCategory);
      setLicenseFormat(draft.licenseFormat);
      setVehicleBodyType(draft.vehicleBodyType);
      setPersonalDataConsent(draft.personalDataConsent);
      if (draft.licenseFrontUri !== undefined && draft.licenseFrontMime !== undefined) {
        setLicenseFront({ uri: draft.licenseFrontUri, mimeType: draft.licenseFrontMime });
      }
      if (draft.licenseBackUri !== undefined && draft.licenseBackMime !== undefined) {
        setLicenseBack({ uri: draft.licenseBackUri, mimeType: draft.licenseBackMime });
      }
      if (draft.licenseSelfieUri !== undefined && draft.licenseSelfieMime !== undefined) {
        setLicenseSelfie({ uri: draft.licenseSelfieUri, mimeType: draft.licenseSelfieMime });
      }
      if (
        draft.licenseDigitalUri !== undefined &&
        draft.licenseDigitalName !== undefined &&
        draft.licenseDigitalKind !== undefined
      ) {
        setLicenseDigital({
          uri: draft.licenseDigitalUri,
          name: draft.licenseDigitalName,
          kind: draft.licenseDigitalKind,
        });
      }
      if (draft.culPdfUri !== undefined && draft.culPdfName !== undefined) {
        setCulPdf({ uri: draft.culPdfUri, name: draft.culPdfName, kind: "pdf" });
      }
      if (
        draft.conductorRecordPdfUri !== undefined &&
        draft.conductorRecordPdfName !== undefined
      ) {
        setConductorRecordPdf({
          uri: draft.conductorRecordPdfUri,
          name: draft.conductorRecordPdfName,
          kind: "pdf",
        });
      }
      if (draft.reniecManualFallback === true) {
        setReniecManualFallback(true);
        setReniecManualMessage(
          "Servicio de RENIEC no disponible, ingrese sus datos manualmente.",
        );
      } else if (
        (draft.dni ?? "").length === 8 &&
        (draft.firstName ?? "").trim() !== "" &&
        (draft.firstLastName ?? "").trim() !== "" &&
        (draft.secondLastName ?? "").trim() !== ""
      ) {
        setDniReniecValidated(true);
      }
      setDraftLoaded(true);
    })();
  }, [draftLoaded]);

  useEffect(() => {
    if (!draftLoaded || submitted) {
      return;
    }
    const timer = setTimeout(() => {
      const draft: DriverRegistrationDraft = {
        version: 1,
        dni,
        firstName,
        firstLastName,
        secondLastName,
        sex,
        birthDay,
        birthMonth,
        birthYear,
        drivingExperienceYears: yearsDrivingExperience,
        countryCode,
        department,
        province,
        district,
        licenseNumber,
        licenseCategory,
        licenseFormat,
        vehicleBodyType,
        personalDataConsent,
        ...(licenseFront !== null
          ? { licenseFrontUri: licenseFront.uri, licenseFrontMime: licenseFront.mimeType }
          : {}),
        ...(licenseBack !== null
          ? { licenseBackUri: licenseBack.uri, licenseBackMime: licenseBack.mimeType }
          : {}),
        ...(licenseSelfie !== null
          ? {
              licenseSelfieUri: licenseSelfie.uri,
              licenseSelfieMime: licenseSelfie.mimeType,
            }
          : {}),
        ...(licenseDigital !== null
          ? {
              licenseDigitalUri: licenseDigital.uri,
              licenseDigitalName: licenseDigital.name,
              licenseDigitalKind: licenseDigital.kind,
            }
          : {}),
        ...(culPdf !== null
          ? { culPdfUri: culPdf.uri, culPdfName: culPdf.name }
          : {}),
        ...(conductorRecordPdf !== null
          ? {
              conductorRecordPdfUri: conductorRecordPdf.uri,
              conductorRecordPdfName: conductorRecordPdf.name,
            }
          : {}),
        ...(reniecManualFallback ? { reniecManualFallback: true } : {}),
      };
      void saveDriverRegistrationDraft(draft);
    }, 700);
    return () => clearTimeout(timer);
  }, [
    birthDay,
    birthMonth,
    birthYear,
    conductorRecordPdf,
    countryCode,
    culPdf,
    department,
    district,
    dni,
    draftLoaded,
    firstLastName,
    firstName,
    licenseBack,
    licenseCategory,
    licenseDigital,
    licenseFormat,
    licenseFront,
    licenseNumber,
    licenseSelfie,
    personalDataConsent,
    province,
    secondLastName,
    sex,
    submitted,
    reniecManualFallback,
    vehicleBodyType,
    yearsDrivingExperience,
  ]);

  useRecoveredLocalPhoto("license-front", setLicenseFront);
  useRecoveredLocalPhoto("license-back", setLicenseBack);
  useRecoveredLocalPhoto("license-selfie", setLicenseSelfie);
  useRecoveredLocalPhoto("license-digital", (photo) => {
    setLicenseDigital({
      uri: photo.uri,
      name: "brevete-digital.jpg",
      kind: "image",
    });
  });

  async function handleValidateReniec() {
    setFormError(null);
    if (dni.length !== 8) {
      setFormError("Ingresa un DNI de 8 dígitos antes de validar con RENIEC.");
      return;
    }
    if (dniCheckPending) {
      setFormError("Verificando si el DNI está disponible…");
      return;
    }
    if (dniTakenByOther) {
      const msg =
        "Este DNI ya está registrado en otra cuenta. Usa otro DNI o contacta a soporte.";
      setFormError(msg);
      Alert.alert("DNI ya registrado", msg);
      return;
    }
    if (reniecQuota !== undefined && reniecQuota !== null && !reniecQuota.canLookup) {
      Alert.alert(
        "Consulta RENIEC bloqueada",
        "Has usado tus 2 consultas permitidas. No podrás validar otro DNI por 8 horas.",
      );
      return;
    }
    setReniecLoading(true);
    try {
      const result = await lookupReniec({ dni });
      if (result.outcome === "service_unavailable") {
        setReniecManualFallback(true);
        setReniecManualMessage(result.message);
        setDniReniecValidated(false);
        setFirstName("");
        setFirstLastName("");
        setSecondLastName("");
        setFormError(result.message);
        Alert.alert("RENIEC", result.message);
        return;
      }
      setReniecManualFallback(false);
      setReniecManualMessage(null);
      setFirstName(result.firstName);
      setFirstLastName(result.firstLastName);
      setSecondLastName(result.secondLastName);
      setDniReniecValidated(true);
      Alert.alert("DNI validado", result.securityNotice, [{ text: "Entendido" }]);
    } catch (error) {
      const message = convexErrorMessage(error, "No se pudo consultar RENIEC.");
      setFormError(message);
      Alert.alert("RENIEC", message);
    } finally {
      setReniecLoading(false);
    }
  }

  async function pickImage(
    source: "camera" | "gallery",
    onPicked: (photo: LocalPhoto) => void,
    target: string,
  ) {
    setFormError(null);
    try {
      const photo = await captureImage(source, { target, settleMs: Platform.OS === "android" ? 250 : 40 });
      if (photo === null) {
        return;
      }
      onPicked(photo);
    } catch (error) {
      setFormError(
        error instanceof Error &&
          (error.message === "Necesitamos la cámara para la foto." ||
            error.message === "Necesitamos acceso a la galería.")
          ? error.message
          : "No se pudo abrir la foto.",
      );
    }
  }

  function choosePhotoSource(onPicked: (photo: LocalPhoto) => void, target: string) {
    void requestPhotoSource().then((source) => {
      if (source === null) {
        return;
      }
      void pickImage(source, onPicked, target);
    });
  }

  async function waitAfterDocumentPicker(): Promise<void> {
    await waitForAppActive({
      currentState: AppState.currentState,
      subscribe: (onChange) => {
        const subscription = AppState.addEventListener("change", onChange);
        return () => subscription.remove();
      },
      delay: (ms) =>
        new Promise((resolve) => {
          setTimeout(resolve, ms);
        }),
      settleMs: Platform.OS === "android" ? 400 : 150,
    });
  }

  async function handlePickPdf(onPicked: (file: LocalDoc) => void) {
    setFormError(null);
    if (Platform.OS === "android") {
      await new Promise<void>((resolve) => {
        setTimeout(resolve, 350);
      });
    }
    const result = await DocumentPicker.getDocumentAsync({
      type: "application/pdf",
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (result.canceled || result.assets.length === 0) {
      return;
    }
    const file = result.assets[0];
    if (file === undefined) {
      notifyDocumentFileProblem();
      return;
    }
    await waitAfterDocumentPicker();
    try {
      const staged = await stageReadableLocalFile(file.uri, "application/pdf");
      onPicked({ uri: staged.uri, name: file.name, kind: "pdf" });
    } catch {
      notifyDocumentFileProblem();
    }
  }

  function chooseDigitalLicenseSource() {
    const options = [
      { text: "Cancelar", style: "cancel" as const },
      {
        text: "PDF",
        onPress: () => void handlePickPdf(setLicenseDigital),
      },
      {
        text: "Tomar foto",
        onPress: () =>
          void pickImage(
            "camera",
            (photo) =>
              setLicenseDigital({
                uri: photo.uri,
                name: "brevete-digital.jpg",
                kind: "image",
              }),
            "license-digital",
          ),
      },
      {
        text: "Galería",
        onPress: () =>
          void pickImage(
            "gallery",
            (photo) =>
              setLicenseDigital({
                uri: photo.uri,
                name: "brevete-digital.jpg",
                kind: "image",
              }),
            "license-digital",
          ),
      },
    ];
    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ["Cancelar", "PDF", "Tomar foto", "Galería"],
          cancelButtonIndex: 0,
        },
        (index) => {
          if (index === 1) {
            void handlePickPdf(setLicenseDigital);
          } else if (index === 2) {
            void pickImage(
              "camera",
              (photo) =>
                setLicenseDigital({
                  uri: photo.uri,
                  name: "brevete-digital.jpg",
                  kind: "image",
                }),
              "license-digital",
            );
          } else if (index === 3) {
            void pickImage(
              "gallery",
              (photo) =>
                setLicenseDigital({
                  uri: photo.uri,
                  name: "brevete-digital.jpg",
                  kind: "image",
                }),
              "license-digital",
            );
          }
        },
      );
      return;
    }
    Alert.alert("Brevete digital", "PDF o imagen", options);
  }

  function renderLicensePhotoSlot(
    label: string,
    photo: LocalPhoto | null,
    onPicked: (photo: LocalPhoto) => void,
    target: string,
    invalid = false,
    errorMessage: string | null = null,
  ) {
    return (
      <View className="mb-3">
        <Text style={fieldLabelStyle}>
          {`${label} (*)`}
        </Text>
        <TouchableOpacity
          onPress={() => choosePhotoSource(onPicked, target)}
          style={{
            overflow: "hidden",
            backgroundColor: MOBILITY.canvas,
            borderRadius: MOBILITY.radius.control,
            borderWidth: invalid ? 2 : 1,
            borderColor: invalid ? MOBILITY.danger : MOBILITY.border,
          }}
        >
          {photo !== null ? (
            <Image
              source={{ uri: photo.uri }}
              style={{ height: 112, width: "100%" }}
              resizeMode="cover"
            />
          ) : (
            <View style={{ alignItems: "center", paddingVertical: 22 }}>
              <Text
                style={{
                  fontFamily: POPPINS.semibold,
                  fontSize: 14,
                  color: MOBILITY.accent,
                }}
              >
                Agregar foto
              </Text>
              <Text
                style={{
                  marginTop: 4,
                  fontFamily: POPPINS.regular,
                  fontSize: 13,
                  color: MOBILITY.muted,
                }}
              >
                Cámara o galería
              </Text>
            </View>
          )}
        </TouchableOpacity>
        {photo !== null ? (
          <TouchableOpacity
            onPress={() =>
              setPreview({ uri: photo.uri, name: label, kind: "image" })
            }
            style={{ marginTop: 8 }}
          >
            <Text
              style={{
                textAlign: "center",
                fontFamily: POPPINS.semibold,
                fontSize: 14,
                color: MOBILITY.accent,
              }}
            >
              Vista previa
            </Text>
          </TouchableOpacity>
        ) : null}
        <UiFieldError message={errorMessage} />
      </View>
    );
  }

  function renderPdfSlot(
    label: string,
    emptyLabel: string,
    doc: LocalDoc | null,
    onPick: () => void,
    invalid = false,
    errorMessage: string | null = null,
  ) {
    return (
      <View className="mb-6">
        <TouchableOpacity
          onPress={onPick}
          style={{
            paddingVertical: 16,
            backgroundColor: MOBILITY.canvas,
            borderRadius: MOBILITY.radius.control,
            borderWidth: invalid ? 2 : 1,
            borderColor: invalid ? MOBILITY.danger : MOBILITY.border,
          }}
        >
          <Text
            style={{
              textAlign: "center",
              fontFamily: POPPINS.semibold,
              fontSize: 14,
              color: MOBILITY.accent,
            }}
          >
            {doc !== null ? doc.name : emptyLabel.replace(/^\+\s*/, "")}
          </Text>
        </TouchableOpacity>
        {doc !== null ? (
          <TouchableOpacity
            onPress={() =>
              setPreview({ uri: doc.uri, name: doc.name, kind: doc.kind })
            }
            style={{ marginTop: 8 }}
          >
            <Text
              style={{
                textAlign: "center",
                fontFamily: POPPINS.semibold,
                fontSize: 14,
                color: MOBILITY.accent,
              }}
            >
              {`Vista previa ${label}`}
            </Text>
          </TouchableOpacity>
        ) : null}
        <UiFieldError message={errorMessage} />
      </View>
    );
  }

  async function handlePrepareSubmit() {
    if (invalidFields.size > 0) {
      setSubmitAttempted(true);
      setIncompleteModalVisible(true);
      return;
    }
    setSubmitAttempted(false);
    setIncompleteModalVisible(false);
    setFormError(null);

    let licensePhotoUris: LocalPhoto[];
    let licensePdfUri: string | undefined;
    let licensePdfName: string | undefined;

    if (licenseFormat === "physical") {
      licensePhotoUris = [licenseFront!, licenseBack!, licenseSelfie!];
    } else if (licenseDigital!.kind === "image") {
      licensePhotoUris = [
        {
          uri: licenseDigital!.uri,
          mimeType: "image/jpeg",
        },
        licenseSelfie!,
      ];
    } else {
      licensePhotoUris = [licenseSelfie!];
      licensePdfUri = licenseDigital!.uri;
      licensePdfName = licenseDigital!.name;
    }

    const years = Number.parseInt(yearsDrivingExperience.trim(), 10);

    const pending: PendingDriverRegistration = {
      dni: dni.trim(),
      firstName,
      firstLastName,
      secondLastName,
      sex: sex as "M" | "F",
      birthDate: composeBirthDate(birthDay, birthMonth, birthYear)!,
      drivingExperienceYears: years,
      licenseNumber: licenseNumber.trim(),
      licenseCategory,
      licenseFormat,
      licensePhotoUris,
      ...(licensePdfUri !== undefined
        ? { licensePdfUri, licensePdfName }
        : {}),
      vehicleBodyType: vehicleBodyType as VehicleBodyType,
      culPdfUri: culPdf!.uri,
      culPdfName: culPdf!.name,
      conductorRecordPdfUri: conductorRecordPdf!.uri,
      conductorRecordPdfName: conductorRecordPdf!.name,
      countryCode,
      department,
      province,
      district,
      personalDataConsent: true,
      personalDataConsentText: DRIVER_PERSONAL_DATA_CONSENT.fullText,
      ...(reniecManualFallback ? { reniecManualEntry: true } : {}),
    };

    await savePendingDriverRegistration(pending);

    if (submitAsAuthenticated) {
      setSubmitting(true);
      try {
        await submitDriverApplicationFromPending(
          pending,
          () => generateUploadUrl({}),
          (args) => submitApplication(args),
        );
        await clearDriverRegistrationDraft();
        setSubmitted(true);
        onSubmitSuccess?.();
      } catch (error) {
        const message = isDocumentUploadError(error)
          ? DOCUMENT_UPLOAD_USER_MESSAGE
          : convexErrorMessage(
              error,
              "No se pudo enviar la solicitud de chofer. Revisa tu conexión e intenta de nuevo.",
            );
        setFormError(message);
        Alert.alert(
          isDocumentUploadError(error) ? "Archivo no válido" : "No se pudo enviar",
          message,
        );
        onError?.(message);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    setReadyForGoogle(true);
  }

  const composedBirthDate = composeBirthDate(birthDay, birthMonth, birthYear);
  const birthDateValid = composedBirthDate !== null;
  const birthDateAdult =
    composedBirthDate !== null && isAtLeast18(composedBirthDate);

  const invalidFields = useMemo(
    () =>
      getInvalidDriverRegistrationFields({
        dni,
        dniCheckPending,
        dniTakenByOther,
        dniReniecValidated,
        reniecManualFallback,
        firstName,
        firstLastName,
        secondLastName,
        sex,
        birthDay,
        birthMonth,
        birthYear,
        birthDateValid,
        birthDateAdult,
        department,
        province,
        district,
        licenseNumber,
        yearsDrivingExperience,
        vehicleBodyType,
        licenseFormat,
        licenseFront,
        licenseBack,
        licenseSelfie,
        licenseDigital,
        conductorRecordPdf,
        culPdf,
        personalDataConsent,
      }),
    [
      dni,
      dniCheckPending,
      dniTakenByOther,
      dniReniecValidated,
      reniecManualFallback,
      firstName,
      firstLastName,
      secondLastName,
      sex,
      birthDay,
      birthMonth,
      birthYear,
      birthDateValid,
      birthDateAdult,
      department,
      province,
      district,
      licenseNumber,
      yearsDrivingExperience,
      vehicleBodyType,
      licenseFormat,
      licenseFront,
      licenseBack,
      licenseSelfie,
      licenseDigital,
      conductorRecordPdf,
      culPdf,
      personalDataConsent,
    ],
  );

  const fieldErrors = useMemo(
    () =>
      getDriverRegistrationFieldErrors({
        dni,
        dniCheckPending,
        dniTakenByOther,
        dniReniecValidated,
        reniecManualFallback,
        firstName,
        firstLastName,
        secondLastName,
        sex,
        birthDay,
        birthMonth,
        birthYear,
        birthDateValid,
        birthDateAdult,
        department,
        province,
        district,
        licenseNumber,
        yearsDrivingExperience,
        vehicleBodyType,
        licenseFormat,
        licenseFront,
        licenseBack,
        licenseSelfie,
        licenseDigital,
        conductorRecordPdf,
        culPdf,
        personalDataConsent,
      }),
    [
      dni,
      dniCheckPending,
      dniTakenByOther,
      dniReniecValidated,
      reniecManualFallback,
      firstName,
      firstLastName,
      secondLastName,
      sex,
      birthDay,
      birthMonth,
      birthYear,
      birthDateValid,
      birthDateAdult,
      department,
      province,
      district,
      licenseNumber,
      yearsDrivingExperience,
      vehicleBodyType,
      licenseFormat,
      licenseFront,
      licenseBack,
      licenseSelfie,
      licenseDigital,
      conductorRecordPdf,
      culPdf,
      personalDataConsent,
    ],
  );

  function fieldInvalid(key: DriverRegistrationFieldKey): boolean {
    return submitAttempted && invalidFields.has(key);
  }

  function fieldError(key: DriverRegistrationFieldKey): string | null {
    if (!submitAttempted) {
      return null;
    }
    return fieldErrors.get(key) ?? null;
  }

  if (submitted) {
    return (
      <View style={{ flex: 1, backgroundColor: MOBILITY.canvas }}>
        {drawer}
        <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 16 }}>
          <HamburgerButton onPress={() => setMenuOpen(true)} variant="light" />
        </View>
        <View
          style={{
            flex: 1,
            paddingHorizontal: 24,
            paddingBottom: insets.bottom + 24,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <Image
            source={require("../../assets/images/fin-inscripcion.png")}
            accessibilityLabel="Inscripción de chofer enviada"
            resizeMode="contain"
            style={{ width: "100%", height: 240 }}
          />
          <Text
            style={{
              marginTop: 8,
              textAlign: "center",
              fontFamily: POPPINS.bold,
              fontSize: 28,
              lineHeight: 34,
              color: MOBILITY.ink,
            }}
          >
            Solicitud enviada
          </Text>
          <Text
            style={{
              marginTop: 8,
              textAlign: "center",
              fontFamily: POPPINS.regular,
              fontSize: 15,
              lineHeight: 22,
              color: MOBILITY.muted,
            }}
          >
            Recibimos tu registro. El equipo de Hercom revisará tu información y
            documentos. Te avisaremos cuando tu perfil de chofer esté habilitado.
          </Text>
          <MobilityCtaButton
            label="Volver al inicio"
            onPress={onBack}
            style={{ marginTop: 24 }}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: MOBILITY.canvas }}>
      <View
        style={{
          paddingTop: insets.top + 8,
          paddingHorizontal: 16,
          paddingBottom: 4,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <HamburgerButton onPress={() => setMenuOpen(true)} variant="light" />
        <TouchableOpacity
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel="Volver al modo pasajero"
          style={{ paddingHorizontal: 8, paddingVertical: 8 }}
        >
          <Text
            style={{
              fontFamily: POPPINS.semibold,
              fontSize: 14,
              color: MOBILITY.accent,
            }}
          >
            Volver a pedir viaje
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingBottom: insets.bottom + 32,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <Text
          style={{
            fontFamily: POPPINS.semibold,
            fontSize: 28,
            lineHeight: 34,
            color: MOBILITY.ink,
            marginBottom: 6,
          }}
        >
          Inscripción de chofer
        </Text>
        <Text
          style={{
            fontFamily: POPPINS.regular,
            fontSize: 15,
            lineHeight: 22,
            color: MOBILITY.muted,
            marginBottom: 8,
          }}
        >
          Campos obligatorios (*)
        </Text>
        <Text
          style={{
            marginTop: 12,
            marginBottom: 8,
            paddingHorizontal: 4,
            fontFamily: POPPINS.semibold,
            fontSize: 13,
            lineHeight: 16,
            color: MOBILITY.muted,
          }}
        >
          Registro de chofer
        </Text>
        <View
          style={{
            backgroundColor: MOBILITY.surface,
            borderRadius: MOBILITY.radius.card,
            borderWidth: 1,
            borderColor: MOBILITY.border,
            padding: 16,
          }}
        >
            {submitAttempted && invalidFields.size > 0 ? (
              <View
                style={{
                  marginBottom: 14,
                  borderRadius: MOBILITY.radius.control,
                  borderWidth: 1,
                  borderColor: MOBILITY.danger,
                  backgroundColor: "#FEF2F2",
                  padding: 12,
                }}
              >
                <Text
                  style={{
                    fontFamily: POPPINS.semibold,
                    fontSize: 14,
                    lineHeight: 20,
                    color: MOBILITY.danger,
                  }}
                >
                  {`Revisa ${invalidFields.size} campo${invalidFields.size === 1 ? "" : "s"} obligatorio${invalidFields.size === 1 ? "" : "s"}`}
                </Text>
                <Text
                  style={{
                    marginTop: 4,
                    fontFamily: POPPINS.regular,
                    fontSize: 13,
                    lineHeight: 18,
                    color: MOBILITY.ink,
                  }}
                >
                  Cada campo incompleto tiene un mensaje en rojo debajo.
                </Text>
              </View>
            ) : null}
            <Text style={fieldLabelStyle}>
              DNI (*)
            </Text>
            <UiInput appearance="account"
              value={dni}
              onChangeText={(v) => {
                const next = v.replace(/\D/g, "").slice(0, 8);
                if (next !== dni) {
                  setDniReniecValidated(false);
                  setReniecManualFallback(false);
                  setReniecManualMessage(null);
                  setFirstName("");
                  setFirstLastName("");
                  setSecondLastName("");
                }
                setDni(next);
                if (formError?.includes("DNI")) {
                  setFormError(null);
                }
              }}
              placeholder="8 dígitos"
              keyboardType="number-pad"
              className="mb-2"
              invalid={fieldInvalid("dni")}
            />
            <UiFieldError message={fieldError("dni")} className="mb-2" />
            {dni.length === 8 && dniCheckPending ? (
              <TacticalText size={12} className="mb-2">
                Verificando DNI…
              </TacticalText>
            ) : null}
            {dniTakenByOther ? (
              <TacticalText
                size={12}
                className="mb-2"
                style={{ color: TACTICAL_COLORS.danger }}
              >
                Este DNI ya está registrado en otra cuenta. Usa otro DNI o
                contacta a soporte.
              </TacticalText>
            ) : null}
            <View style={{ marginBottom: 12 }}>
              <TouchableOpacity
                onPress={() => void handleValidateReniec()}
                disabled={
                  reniecLoading ||
                  dni.length !== 8 ||
                  dniCheckPending ||
                  (reniecQuota !== undefined &&
                    reniecQuota !== null &&
                    !reniecQuota.canLookup)
                }
                style={{
                  minHeight: 48,
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: MOBILITY.radius.control,
                  borderWidth: fieldInvalid("dniReniec") ? 2 : 1,
                  borderColor: fieldInvalid("dniReniec")
                    ? MOBILITY.danger
                    : MOBILITY.border,
                  backgroundColor: MOBILITY.canvas,
                  opacity:
                    reniecLoading || dni.length !== 8 || dniCheckPending
                      ? 0.5
                      : 1,
                }}
              >
                <Text
                  style={{
                    fontFamily: POPPINS.semibold,
                    fontSize: 15,
                    color: MOBILITY.ink,
                  }}
                >
                  {reniecLoading ? "Validando DNI…" : "Validar DNI"}
                </Text>
              </TouchableOpacity>
            </View>
            <UiFieldError message={fieldError("dniReniec")} className="mb-3" />
            {reniecManualMessage !== null ? (
              <TacticalText
                size={12}
                className="mb-3"
                style={{ color: TACTICAL_COLORS.warning }}
              >
                {reniecManualMessage}
              </TacticalText>
            ) : null}
            <Text style={fieldLabelStyle}>
              Nombres (*)
            </Text>
            <UiInput appearance="account"
              value={firstName}
              onChangeText={setFirstName}
              onBlur={() => setFirstName((v) => normalizePersonNamePart(v))}
              placeholder={
                namesEditable || dniReniecValidated
                  ? ""
                  : "Valida tu DNI arriba"
              }
              editable={namesEditable}
              className={`mb-3 ${namesEditable ? "" : "opacity-90"}`}
              invalid={fieldInvalid("names")}
            />
            <Text style={fieldLabelStyle}>
              Apellido paterno (*)
            </Text>
            <UiInput appearance="account"
              value={firstLastName}
              onChangeText={setFirstLastName}
              onBlur={() =>
                setFirstLastName((v) => normalizePersonNamePart(v))
              }
              placeholder={
                namesEditable || dniReniecValidated
                  ? ""
                  : "Valida tu DNI arriba"
              }
              editable={namesEditable}
              className={`mb-3 ${namesEditable ? "" : "opacity-90"}`}
              invalid={fieldInvalid("names")}
            />
            <Text style={fieldLabelStyle}>
              Apellido materno (*)
            </Text>
            <UiInput appearance="account"
              value={secondLastName}
              onChangeText={setSecondLastName}
              onBlur={() =>
                setSecondLastName((v) => normalizePersonNamePart(v))
              }
              placeholder={
                namesEditable || dniReniecValidated
                  ? ""
                  : "Valida tu DNI arriba"
              }
              editable={namesEditable}
              className={`mb-4 ${namesEditable ? "" : "opacity-90"}`}
              invalid={fieldInvalid("names")}
            />
            <UiFieldError message={fieldError("names")} className="mb-4" />

            <Text style={fieldLabelStyle}>
              Fecha de nacimiento (*)
            </Text>
            <View className="mb-4 flex-row gap-2">
              <UiInput appearance="account"
                value={birthDay}
                onChangeText={(v) => setBirthDay(v.replace(/\D/g, "").slice(0, 2))}
                placeholder="DD"
                keyboardType="number-pad"
                className="flex-1"
                invalid={fieldInvalid("birthDate")}
              />
              <UiInput appearance="account"
                value={birthMonth}
                onChangeText={(v) =>
                  setBirthMonth(v.replace(/\D/g, "").slice(0, 2))
                }
                placeholder="MM"
                keyboardType="number-pad"
                className="flex-1"
                invalid={fieldInvalid("birthDate")}
              />
              <UiInput appearance="account"
                value={birthYear}
                onChangeText={(v) =>
                  setBirthYear(v.replace(/\D/g, "").slice(0, 4))
                }
                placeholder="AAAA"
                keyboardType="number-pad"
                className="flex-1"
                invalid={fieldInvalid("birthDate")}
              />
            </View>
            <UiFieldError message={fieldError("birthDate")} className="mb-2" />
            {composeBirthDate(birthDay, birthMonth, birthYear) !== null &&
            !isAtLeast18(composeBirthDate(birthDay, birthMonth, birthYear)!) ? (
              <TacticalText
                size={12}
                className="mb-4"
                style={{ color: TACTICAL_COLORS.danger }}
              >
                Debes ser mayor de 18 años.
              </TacticalText>
            ) : null}

            <Text style={fieldLabelStyle}>
              Sexo (*)
            </Text>
            <View className="mb-4 flex-row gap-2">
              {(["M", "F"] as const).map((value) => (
                <UiChip appearance="account"
                  key={value}
                  label={value === "M" ? "Masculino" : "Femenino"}
                  selected={sex === value}
                  onPress={() => setSex(value)}
                  invalid={fieldInvalid("sex") && sex !== value}
                />
              ))}
            </View>
            <UiFieldError message={fieldError("sex")} className="mb-4" />

            <DriverRegionFields
              driverRegistration
              countryCode={countryCode}
              department={department}
              province={province}
              district={district}
              onCountryCodeChange={setCountryCode}
              onDepartmentChange={setDepartment}
              onProvinceChange={setProvince}
              onDistrictChange={setDistrict}
              invalidDepartment={fieldInvalid("department")}
              invalidProvince={fieldInvalid("province")}
              invalidDistrict={fieldInvalid("district")}
              errorDepartment={fieldError("department")}
              errorProvince={fieldError("province")}
              errorDistrict={fieldError("district")}
            />

            <Text style={fieldLabelStyle}>
              N.° de brevete (*)
            </Text>
            <UiInput appearance="account"
              value={licenseNumber}
              onChangeText={setLicenseNumber}
              placeholder="Ej. Q12345678"
              className="mb-4"
              invalid={fieldInvalid("licenseNumber")}
            />
            <UiFieldError message={fieldError("licenseNumber")} className="mb-4" />

            <Text style={fieldLabelStyle}>
              Categoría (*)
            </Text>
            <View className="mb-4 flex-row flex-wrap gap-2">
              {PERU_LICENSE_CLASS_A.map((cat) => (
                <UiChip appearance="account"
                  key={cat}
                  label={cat}
                  selected={licenseCategory === cat}
                  onPress={() => setLicenseCategory(cat)}
                />
              ))}
            </View>

            <Text style={fieldLabelStyle}>
              Años de experiencia manejando (*)
            </Text>
            <UiInput appearance="account"
              value={yearsDrivingExperience}
              onChangeText={(v) =>
                setYearsDrivingExperience(v.replace(/\D/g, "").slice(0, 2))
              }
              placeholder="Ej. 5"
              keyboardType="number-pad"
              className="mb-4"
              invalid={fieldInvalid("experienceYears")}
            />
            <UiFieldError message={fieldError("experienceYears")} className="mb-4" />

            <Text style={fieldLabelStyle}>
              Tipo de vehículo (*)
            </Text>
            <View className="mb-4 flex-row gap-2">
              <UiChip appearance="account"
                label="Auto"
                selected={vehicleBodyType === "auto"}
                onPress={() => setVehicleBodyType("auto")}
                invalid={
                  fieldInvalid("vehicleBodyType") && vehicleBodyType !== "auto"
                }
              />
              <UiChip appearance="account"
                label="Camioneta"
                selected={vehicleBodyType === "camioneta"}
                onPress={() => setVehicleBodyType("camioneta")}
                invalid={
                  fieldInvalid("vehicleBodyType") &&
                  vehicleBodyType !== "camioneta"
                }
              />
            </View>
            <UiFieldError message={fieldError("vehicleBodyType")} className="mb-4" />

            <Text style={fieldLabelStyle}>
              Formato de brevete (*)
            </Text>
            <View className="mb-3 flex-row gap-2">
              <UiChip appearance="account"
                label="Físico (tarjeta)"
                selected={licenseFormat === "physical"}
                onPress={() => {
                  setLicenseFormat("physical");
                  setLicenseDigital(null);
                }}
              />
              <UiChip appearance="account"
                label="Digital"
                selected={licenseFormat === "digital"}
                onPress={() => {
                  setLicenseFormat("digital");
                  setLicenseFront(null);
                  setLicenseBack(null);
                }}
              />
            </View>

            <Text style={fieldLabelStyle}>
              {licenseFormat === "physical"
                ? "Fotos del brevete físico (*)"
                : "Brevete digital + selfie (*)"}
            </Text>
            {licenseFormat === "physical" ? (
              <>
                {renderLicensePhotoSlot(
                  "Anverso del brevete",
                  licenseFront,
                  setLicenseFront,
                  "license-front",
                  fieldInvalid("licenseFront"),
                  fieldError("licenseFront"),
                )}
                {renderLicensePhotoSlot(
                  "Reverso del brevete",
                  licenseBack,
                  setLicenseBack,
                  "license-back",
                  fieldInvalid("licenseBack"),
                  fieldError("licenseBack"),
                )}
                {renderLicensePhotoSlot(
                  "Selfie sosteniendo el brevete",
                  licenseSelfie,
                  setLicenseSelfie,
                  "license-selfie",
                  fieldInvalid("licenseSelfie"),
                  fieldError("licenseSelfie"),
                )}
              </>
            ) : (
              <>
                <OfficialDocumentHint
                  title="Brevete digital — MTC"
                  linkLabel="Abrir sitio oficial"
                  url={DIGITAL_LICENSE_URL}
                />
                <View
                  style={{
                    marginBottom: 12,
                    borderRadius: MOBILITY.radius.control,
                    backgroundColor: "#FFFBEB",
                    paddingHorizontal: 12,
                    paddingVertical: 12,
                  }}
                >
                  <Text
                    style={{
                      fontFamily: POPPINS.regular,
                      fontSize: 13,
                      lineHeight: 18,
                      color: MOBILITY.ink,
                    }}
                  >
                    Si tu brevete es digital, imprímelo en tamaño real antes de la
                    selfie. Debes sostener el documento impreso junto a tu rostro.
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={chooseDigitalLicenseSource}
                  style={{
                    marginBottom: 8,
                    paddingVertical: 16,
                    backgroundColor: MOBILITY.canvas,
                    borderRadius: MOBILITY.radius.control,
                    borderWidth: fieldInvalid("licenseDigital") ? 2 : 1,
                    borderColor: fieldInvalid("licenseDigital")
                      ? MOBILITY.danger
                      : MOBILITY.border,
                  }}
                >
                  <Text
                    style={{
                      textAlign: "center",
                      fontFamily: POPPINS.semibold,
                      fontSize: 14,
                      color: MOBILITY.accent,
                    }}
                  >
                    {licenseDigital !== null
                      ? licenseDigital.name
                      : "Subir PDF o imagen del brevete (*)"}
                  </Text>
                </TouchableOpacity>
                <UiFieldError message={fieldError("licenseDigital")} className="mb-2" />
                {licenseDigital !== null ? (
                  <TouchableOpacity
                    onPress={() =>
                      setPreview({
                        uri: licenseDigital.uri,
                        name: licenseDigital.name,
                        kind: licenseDigital.kind,
                      })
                    }
                    style={{ marginBottom: 12 }}
                  >
                    <Text
                      style={{
                        textAlign: "center",
                        fontFamily: POPPINS.semibold,
                        fontSize: 14,
                        color: MOBILITY.accent,
                      }}
                    >
                      Vista previa brevete
                    </Text>
                  </TouchableOpacity>
                ) : null}
                {renderLicensePhotoSlot(
                  "Selfie con brevete impreso",
                  licenseSelfie,
                  setLicenseSelfie,
                  "license-selfie",
                  fieldInvalid("licenseSelfie"),
                  fieldError("licenseSelfie"),
                )}
              </>
            )}

            <OfficialDocumentHint
              title="Récord de conductor — MTC"
              linkLabel="Abrir sitio oficial"
              url={CONDUCTOR_RECORD_URL}
            />
            {renderPdfSlot(
              "récord",
              "+ Subir PDF del récord de conductor (*)",
              conductorRecordPdf,
              () => void handlePickPdf(setConductorRecordPdf),
              fieldInvalid("conductorRecord"),
              fieldError("conductorRecord"),
            )}

            <OfficialDocumentHint
              title="CUL — Ministerio de Trabajo"
              linkLabel="Abrir sitio oficial"
              url={CUL_INFO_URL}
            />
            {renderPdfSlot(
              "CUL",
              "+ Subir PDF del CUL (*)",
              culPdf,
              () => void handlePickPdf(setCulPdf),
              fieldInvalid("cul"),
              fieldError("cul"),
            )}

            <View
              style={{
                marginBottom: 12,
                borderRadius: MOBILITY.radius.control,
                borderWidth: fieldInvalid("personalDataConsent") ? 2 : 1,
                borderColor: fieldInvalid("personalDataConsent")
                  ? MOBILITY.danger
                  : personalDataConsent
                    ? MOBILITY.accent
                    : MOBILITY.border,
                backgroundColor: personalDataConsent ? "#EEF4FE" : MOBILITY.canvas,
                padding: 12,
              }}
            >
              <TouchableOpacity
                accessibilityRole="checkbox"
                accessibilityState={{ checked: personalDataConsent }}
                activeOpacity={0.85}
                onPress={() => setPersonalDataConsent((value) => !value)}
                style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}
              >
                <View
                  style={{
                    marginTop: 2,
                    height: 24,
                    width: 24,
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: 6,
                    borderWidth: 1.5,
                    borderColor: personalDataConsent
                      ? MOBILITY.accent
                      : MOBILITY.border,
                    backgroundColor: personalDataConsent
                      ? MOBILITY.accent
                      : MOBILITY.surface,
                  }}
                >
                  {personalDataConsent ? (
                    <Text
                      style={{
                        color: "#FFFFFF",
                        fontFamily: POPPINS.semibold,
                        fontSize: 14,
                        lineHeight: 16,
                      }}
                    >
                      ✓
                    </Text>
                  ) : null}
                </View>
                <Text
                  style={{
                    flex: 1,
                    fontFamily: POPPINS.regular,
                    fontSize: 14,
                    lineHeight: 20,
                    color: MOBILITY.ink,
                  }}
                >
                  {DRIVER_PERSONAL_DATA_CONSENT.checkboxLabel} Esta casilla
                  equivale a tu firma digital, según la Ley N.° 29733. (*)
                </Text>
              </TouchableOpacity>
              <View style={{ marginTop: 10, marginLeft: 36, gap: 8 }}>
                <TouchableOpacity onPress={() => setLegalDoc("consent")} hitSlop={8}>
                  <Text style={linkLabelStyle}>Leer autorización</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setLegalDoc("terms")} hitSlop={8}>
                  <Text style={linkLabelStyle}>Términos de uso</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setLegalDoc("privacy")} hitSlop={8}>
                  <Text style={linkLabelStyle}>Política de privacidad</Text>
                </TouchableOpacity>
              </View>
            </View>
            <UiFieldError message={fieldError("personalDataConsent")} className="mb-3" />

            {formError !== null && (
              <View accessible accessibilityRole="alert" style={{ marginBottom: 12 }}>
                <Text
                  style={{
                    textAlign: "center",
                    fontFamily: POPPINS.medium,
                    fontSize: 14,
                    lineHeight: 20,
                    color: MOBILITY.danger,
                  }}
                >
                  {formError}
                </Text>
              </View>
            )}

            {!readyForGoogle && !submitAsAuthenticated ? (
              <AccountPrimaryButton
                label="Continuar"
                onPress={() => void handlePrepareSubmit()}
                disabled={submitting}
              />
            ) : submitAsAuthenticated ? (
              <AccountPrimaryButton
                label="Enviar solicitud de chofer"
                onPress={() => void handlePrepareSubmit()}
                disabled={submitting}
                loading={submitting}
              />
            ) : (
              <View>
                <Text
                  style={{
                    marginBottom: 12,
                    textAlign: "center",
                    fontFamily: POPPINS.regular,
                    fontSize: 14,
                    lineHeight: 20,
                    color: MOBILITY.muted,
                  }}
                >
                  Crea tu cuenta con Google para enviar la solicitud.
                </Text>
                <GoogleSignInButton
                  variant="consumer"
                  label="Registrarse con Google y enviar"
                  onError={(message) => {
                    setFormError(message);
                    setReadyForGoogle(false);
                  }}
                />
              </View>
            )}
          </View>
      </ScrollView>
      {drawer}
      <DocumentPreviewModal file={preview} onClose={() => setPreview(null)} />
      <LegalDocumentModal
        visible={legalDoc === "consent"}
        title="Autorización de datos personales"
        body={DRIVER_PERSONAL_DATA_CONSENT.fullText}
        onClose={() => setLegalDoc(null)}
      />
      <LegalDocumentModal
        visible={legalDoc === "terms"}
        document={TERMS_DOCUMENT}
        title={TERMS_DOCUMENT.title}
        onClose={() => setLegalDoc(null)}
      />
      <LegalDocumentModal
        visible={legalDoc === "privacy"}
        document={PRIVACY_DOCUMENT}
        title={PRIVACY_DOCUMENT.title}
        onClose={() => setLegalDoc(null)}
      />
      <AppModal
        visible={incompleteModalVisible}
        title="Campos obligatorios"
        onClose={() => setIncompleteModalVisible(false)}
        footer={
          <View className="pt-2">
            <AccountPrimaryButton
              label="Entendido"
              onPress={() => setIncompleteModalVisible(false)}
            />
          </View>
        }
      >
        <TacticalText size={15} tone="text" className="text-center">
          Completa todos los campos obligatorios.
        </TacticalText>
        {submitAttempted && fieldErrors.size > 0 ? (
          <View className="mt-4 gap-2">
            {[...fieldErrors.entries()].map(([key, line]) => (
              <Text
                key={key}
                style={{
                  fontFamily: POPPINS.regular,
                  fontSize: 14,
                  lineHeight: 20,
                  color: MOBILITY.danger,
                }}
              >
                {`• ${line}`}
              </Text>
            ))}
          </View>
        ) : null}
      </AppModal>
    </View>
  );
}
