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
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import { UiFieldError } from "./ui";
import { TacticalLabel, TacticalText, TacticalTitle, TacticalValue } from "./tactical";
import {
  TACTICAL_BORDER,
  TACTICAL_COLORS,
  TACTICAL_RADIUS,
} from "../constants/theme";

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
      backgroundColor: TACTICAL_COLORS.surfaceSunken,
      borderRadius: TACTICAL_RADIUS.sharp,
      borderWidth: invalid ? 2 : 1,
      borderColor: invalid ? TACTICAL_COLORS.danger : TACTICAL_BORDER,
    };
  }

  return (
    <View className="mb-4 gap-2">
      <TouchableOpacity
        onPress={() => !driverRegistration && setPicker("country")}
        disabled={driverRegistration}
        className={`px-4 py-3 ${driverRegistration ? "opacity-90" : ""}`}
        style={fieldStyle(false)}
      >
        <TacticalLabel>País (*)</TacticalLabel>
        <TacticalValue size={14} className="mt-0.5">
          {countryName}
        </TacticalValue>
      </TouchableOpacity>

      <View>
        <TouchableOpacity
          onPress={() => setPicker("level1")}
          className="px-4 py-3"
          style={fieldStyle(invalidDepartment)}
        >
          <TacticalLabel>{`${level1Label} (*)`}</TacticalLabel>
          <TacticalValue size={14} className="mt-0.5">
            {department !== ""
              ? department
              : `Selecciona ${level1Label.toLowerCase()}`}
          </TacticalValue>
        </TouchableOpacity>
        <UiFieldError message={errorDepartment} />
      </View>

      <View>
        <TouchableOpacity
          onPress={() => department !== "" && setPicker("level2")}
          disabled={department === ""}
          className={`px-4 py-3 ${department === "" ? "opacity-50" : ""}`}
          style={fieldStyle(invalidProvince)}
        >
          <TacticalLabel>{`${level2Label} (*)`}</TacticalLabel>
          <TacticalValue size={14} className="mt-0.5">
            {province !== ""
              ? province
              : `Selecciona ${level2Label.toLowerCase()}`}
          </TacticalValue>
        </TouchableOpacity>
        <UiFieldError message={errorProvince} />
      </View>

      <View>
        <TouchableOpacity
          onPress={() => province !== "" && zoneOptions.length > 0 && setPicker("zone")}
          disabled={province === "" || zoneOptions.length === 0}
          className={`px-4 py-3 ${
            province === "" || zoneOptions.length === 0 ? "opacity-50" : ""
          }`}
          style={fieldStyle(false)}
        >
          <TacticalLabel>Zona (*)</TacticalLabel>
          <TacticalValue size={14} className="mt-0.5">
            {selectedZone !== undefined
              ? selectedZone.label
              : "Selecciona la zona"}
          </TacticalValue>
        </TouchableOpacity>
      </View>

      <View>
        <TouchableOpacity
          onPress={() => zoneKey !== "" && setPicker("level3")}
          disabled={zoneKey === ""}
          className={`px-4 py-3 ${zoneKey === "" ? "opacity-50" : ""}`}
          style={fieldStyle(invalidDistrict)}
        >
          <TacticalLabel>{`${level3Label} (*)`}</TacticalLabel>
          <TacticalValue size={14} className="mt-0.5">
            {district !== ""
              ? district
              : `Selecciona ${level3Label.toLowerCase()}`}
          </TacticalValue>
        </TouchableOpacity>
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
                backgroundColor: TACTICAL_COLORS.base,
                borderTopColor: TACTICAL_COLORS.accent,
              },
            ]}
          >
            <View className="mb-2 items-center">
              <View
                className="h-1 w-10"
                style={{
                  backgroundColor: TACTICAL_COLORS.steel,
                  borderRadius: TACTICAL_RADIUS.sharp,
                }}
              />
            </View>
            <TacticalTitle size={16} className="mb-3 text-center">
              {pickerTitle}
            </TacticalTitle>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              nestedScrollEnabled
              style={{ maxHeight: sheetMaxHeight - 88 }}
            >
              {pickerOptions.length === 0 ? (
                <TacticalText size={13} className="py-6 text-center">
                  Cargando opciones…
                </TacticalText>
              ) : (
                pickerOptions.map((option) => (
                  <TouchableOpacity
                    key={option.value}
                    onPress={() => handleSelect(option.value)}
                    className="py-3.5"
                    style={{ borderBottomWidth: 1, borderBottomColor: TACTICAL_BORDER }}
                  >
                    <TacticalText size={15} tone="text">
                      {option.label}
                    </TacticalText>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
            <TouchableOpacity
              onPress={() => setPicker(null)}
              className="mt-3 items-center py-3"
              style={{
                backgroundColor: TACTICAL_COLORS.surfaceSunken,
                borderRadius: TACTICAL_RADIUS.sharp,
                borderWidth: 1,
                borderColor: TACTICAL_BORDER,
              }}
            >
              <TacticalLabel tone="accent">
                Cerrar
              </TacticalLabel>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(17, 22, 34, 0.72)",
  },
  sheet: {
    borderTopWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
});

export { DEFAULT_COUNTRY_CODE };
