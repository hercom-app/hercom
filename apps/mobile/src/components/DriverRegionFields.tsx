import { useEffect, useMemo, useState } from "react";
import {
  ADMIN_ZONES,
  type AdminZoneKey,
} from "@proyecto/backend/limaZones";
import {
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import { UiFieldError } from "./ui";
import { MOBILITY, POPPINS } from "../constants/theme";

const DEFAULT_COUNTRY_CODE = "PE";

type DriverRegionFieldsProps = {
  countryCode: string;
  department: string;
  province: string;
  district: string;
  onCountryCodeChange: (value: string) => void;
  onDepartmentChange: (value: string) => void;
  onProvinceChange: (value: string) => void;
  onDistrictChange: (value: string) => void;
  /** Solo Lima · Lima (área operativa actual). */
  driverRegistration?: boolean;
  invalidDepartment?: boolean;
  invalidProvince?: boolean;
  invalidDistrict?: boolean;
  errorDepartment?: string | null;
  errorProvince?: string | null;
  errorDistrict?: string | null;
};

type PickerTarget = "country" | "level1" | "level2" | "zone" | "level3" | null;

export function DriverRegionFields({
  countryCode,
  department,
  province,
  district,
  onCountryCodeChange,
  onDepartmentChange,
  onProvinceChange,
  onDistrictChange,
  driverRegistration = false,
  invalidDepartment = false,
  invalidProvince = false,
  invalidDistrict = false,
  errorDepartment = null,
  errorProvince = null,
  errorDistrict = null,
}: DriverRegionFieldsProps) {
  const insets = useSafeAreaInsets();
  const [picker, setPicker] = useState<PickerTarget>(null);
  const [zoneKey, setZoneKey] = useState<AdminZoneKey | "">("");
  const sheetMaxHeight = Math.round(Dimensions.get("window").height * 0.72);

  const countries = useQuery(
    api.geo.listCountries,
    driverRegistration ? "skip" : {},
  );
  const geoConfig = useQuery(
    api.geo.getCountryConfig,
    driverRegistration ? "skip" : { countryCode },
  );
  const level1Full = useQuery(
    api.geo.listLevel1,
    driverRegistration ? "skip" : { countryCode },
  );
  const level2Full = useQuery(
    api.geo.listLevel2,
    !driverRegistration && department !== ""
      ? { countryCode, level1: department }
      : "skip",
  );
  const level1Registration = useQuery(
    api.geo.listDriverRegistrationLevel1,
    driverRegistration ? {} : "skip",
  );
  const level2Registration = useQuery(
    api.geo.listDriverRegistrationLevel2,
    driverRegistration && department !== "" ? { level1: department } : "skip",
  );
  const level1 = driverRegistration ? level1Registration : level1Full;
  const level2 = driverRegistration ? level2Registration : level2Full;

  useEffect(() => {
    if (!driverRegistration || level1Registration === undefined) {
      return;
    }
    if (level1Registration.length === 1 && department === "") {
      onDepartmentChange(level1Registration[0] ?? "");
    }
  }, [department, driverRegistration, level1Registration, onDepartmentChange]);

  useEffect(() => {
    if (!driverRegistration || level2Registration === undefined) {
      return;
    }
    if (
      department !== "" &&
      level2Registration.length === 1 &&
      province === ""
    ) {
      onProvinceChange(level2Registration[0] ?? "");
    }
  }, [
    department,
    driverRegistration,
    level2Registration,
    onProvinceChange,
    province,
  ]);

  const zoneOptions = useMemo(
    () =>
      ADMIN_ZONES.filter(
        (zone) => zone.department === department && zone.province === province,
      ),
    [department, province],
  );
  const selectedZone = zoneOptions.find((zone) => zone.key === zoneKey);
  const districtOptions =
    selectedZone === undefined ? [] : [...selectedZone.districts];

  useEffect(() => {
    setZoneKey("");
  }, [department, province]);

  useEffect(() => {
    if (district === "") {
      return;
    }
    const match = ADMIN_ZONES.find(
      (zone) =>
        zone.department === department &&
        zone.province === province &&
        zone.districts.includes(district),
    );
    if (match !== undefined) {
      setZoneKey(match.key);
    }
  }, [department, district, province]);

  const level1Label = geoConfig?.level1Label ?? "Departamento";
  const level2Label = geoConfig?.level2Label ?? "Provincia";
  const level3Label = geoConfig?.level3Label ?? "Distrito";

  const pickerTitle = useMemo(() => {
    switch (picker) {
      case "country":
        return "País";
      case "level1":
        return level1Label;
      case "level2":
        return level2Label;
      case "zone":
        return "Zona";
      case "level3":
        return level3Label;
      default:
        return "Seleccionar";
    }
  }, [level1Label, level2Label, level3Label, picker]);

  const pickerOptions = useMemo(() => {
    switch (picker) {
      case "country":
        return (countries ?? []).map((country) => ({
          value: country.code,
          label: country.name,
        }));
      case "level1":
        return (level1 ?? []).map((item) => ({ value: item, label: item }));
      case "level2":
        return (level2 ?? []).map((item) => ({ value: item, label: item }));
      case "zone":
        return zoneOptions.map((zone) => ({
          value: zone.key,
          label: zone.label,
        }));
      case "level3":
        return districtOptions.map((item) => ({ value: item, label: item }));
      default:
        return [];
    }
  }, [countries, districtOptions, level1, level2, picker, zoneOptions]);

  function handleSelect(value: string) {
    if (picker === "country") {
      onCountryCodeChange(value);
      onDepartmentChange("");
      onProvinceChange("");
      onDistrictChange("");
    } else if (picker === "level1") {
      onDepartmentChange(value);
      onProvinceChange("");
      onDistrictChange("");
    } else if (picker === "level2") {
      onProvinceChange(value);
      onDistrictChange("");
      setZoneKey("");
    } else if (picker === "zone") {
      setZoneKey(value as AdminZoneKey);
      onDistrictChange("");
    } else if (picker === "level3") {
      onDistrictChange(value);
    }
    setPicker(null);
  }

  const countryName = driverRegistration
    ? "Perú"
    : (countries?.find((country) => country.code === countryCode)?.name ??
      countryCode);

  function fieldStyle(invalid: boolean) {
    return {
      backgroundColor: MOBILITY.canvas,
      borderRadius: MOBILITY.radius.control,
      borderWidth: invalid ? 2 : 1,
      borderColor: invalid ? MOBILITY.danger : MOBILITY.border,
      paddingHorizontal: 14,
      paddingVertical: 12,
    };
  }

  function PickerField({
    label,
    value,
    placeholder,
    invalid = false,
    disabled = false,
    onPress,
  }: {
    label: string;
    value: string;
    placeholder: string;
    invalid?: boolean;
    disabled?: boolean;
    onPress: () => void;
  }) {
    const filled = value.trim() !== "";
    return (
      <TouchableOpacity
        onPress={onPress}
        disabled={disabled}
        style={[fieldStyle(invalid), disabled ? { opacity: 0.55 } : null]}
      >
        <Text style={styles.fieldLabel}>{label}</Text>
        <Text style={filled ? styles.fieldValue : styles.fieldPlaceholder}>
          {filled ? value : placeholder}
        </Text>
      </TouchableOpacity>
    );
  }

  return (
    <View style={{ gap: 10, marginBottom: 8 }}>
      <PickerField
        label="País (*)"
        value={countryName}
        placeholder="Perú"
        disabled={driverRegistration}
        onPress={() => {
          if (!driverRegistration) setPicker("country");
        }}
      />
      <View>
        <PickerField
          label={`${level1Label} (*)`}
          value={department}
          placeholder={`Selecciona ${level1Label.toLowerCase()}`}
          invalid={invalidDepartment}
          onPress={() => setPicker("level1")}
        />
        <UiFieldError message={errorDepartment} />
      </View>
      <View>
        <PickerField
          label={`${level2Label} (*)`}
          value={province}
          placeholder={`Selecciona ${level2Label.toLowerCase()}`}
          invalid={invalidProvince}
          disabled={department === ""}
          onPress={() => {
            if (department !== "") setPicker("level2");
          }}
        />
        <UiFieldError message={errorProvince} />
      </View>
      <PickerField
        label="Zona (*)"
        value={selectedZone?.label ?? ""}
        placeholder="Selecciona la zona"
        disabled={province === "" || zoneOptions.length === 0}
        onPress={() => {
          if (province !== "" && zoneOptions.length > 0) setPicker("zone");
        }}
      />
      <View>
        <PickerField
          label={`${level3Label} (*)`}
          value={district}
          placeholder={`Selecciona ${level3Label.toLowerCase()}`}
          invalid={invalidDistrict}
          disabled={zoneKey === ""}
          onPress={() => {
            if (zoneKey !== "") setPicker("level3");
          }}
        />
        <UiFieldError message={errorDistrict} />
      </View>

      <Modal
        visible={picker !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setPicker(null)}
      >
        <View style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setPicker(null)} />
          <View
            style={[
              styles.sheet,
              {
                maxHeight: sheetMaxHeight,
                paddingBottom: Math.max(insets.bottom, 16),
              },
            ]}
          >
            <View style={styles.handle} />
            <Text style={styles.sheetTitle}>{pickerTitle}</Text>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              nestedScrollEnabled
              style={{ maxHeight: sheetMaxHeight - 88 }}
            >
              {pickerOptions.length === 0 ? (
                <Text style={[styles.optionLabel, { textAlign: "center", paddingVertical: 24 }]}>
                  Cargando opciones…
                </Text>
              ) : (
                pickerOptions.map((option) => (
                  <TouchableOpacity
                    key={option.value}
                    onPress={() => handleSelect(option.value)}
                    style={styles.optionRow}
                  >
                    <Text style={styles.optionLabel}>{option.label}</Text>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
            <TouchableOpacity onPress={() => setPicker(null)} style={styles.closeButton}>
              <Text style={styles.closeLabel}>Cerrar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  fieldLabel: {
    fontFamily: POPPINS.semibold,
    fontSize: 13,
    lineHeight: 18,
    color: MOBILITY.muted,
    marginBottom: 4,
  },
  fieldValue: {
    fontFamily: POPPINS.medium,
    fontSize: 16,
    lineHeight: 22,
    color: MOBILITY.ink,
  },
  fieldPlaceholder: {
    fontFamily: POPPINS.medium,
    fontSize: 16,
    lineHeight: 22,
    color: "#94A3B8",
  },
  backdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(11, 11, 12, 0.45)",
  },
  sheet: {
    backgroundColor: MOBILITY.surface,
    borderTopLeftRadius: MOBILITY.radius.card,
    borderTopRightRadius: MOBILITY.radius.card,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  handle: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 4,
    backgroundColor: MOBILITY.border,
    marginBottom: 12,
  },
  sheetTitle: {
    textAlign: "center",
    fontFamily: POPPINS.semibold,
    fontSize: 17,
    lineHeight: 22,
    color: MOBILITY.ink,
    marginBottom: 8,
  },
  optionRow: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: MOBILITY.border,
  },
  optionLabel: {
    fontFamily: POPPINS.regular,
    fontSize: 16,
    lineHeight: 22,
    color: MOBILITY.ink,
  },
  closeButton: {
    marginTop: 12,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48,
  },
  closeLabel: {
    fontFamily: POPPINS.semibold,
    fontSize: 15,
    color: MOBILITY.accent,
  },
});

export { DEFAULT_COUNTRY_CODE };
