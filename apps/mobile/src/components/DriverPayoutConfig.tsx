import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { useMutation } from "convex/react";
import { api } from "@proyecto/backend";
import {
  AccountCardIntro,
  AccountField,
  AccountPrimaryButton,
  AccountSectionCard,
  AccountTextInput,
} from "./client/ClientAccountUi";
import { HERCOM_COLORS, MOBILITY, POPPINS } from "../constants/theme";
import { convexErrorMessage } from "../lib/convexErrorMessage";

type DriverPayoutFields = {
  fullName?: string;
  dni?: string;
  yape?: string;
  plin?: string;
  bankAccount1?: string;
  bankAccount2?: string;
  bankAccount3?: string;
};

type DriverPayoutConfigProps = {
  driver: DriverPayoutFields;
  fallbackName?: string;
  identityLocked?: { fullName: string; dni: string };
};

/** Datos de cobro del chofer — formulario mobility (mismos campos que antes). */
export function DriverPayoutConfig({
  driver,
  fallbackName = "",
  identityLocked,
}: DriverPayoutConfigProps) {
  const updatePayout = useMutation(api.drivers.updateMyPayoutProfile);
  const [fullName, setFullName] = useState("");
  const [dni, setDni] = useState("");
  const [yape, setYape] = useState("");
  const [plin, setPlin] = useState("");
  const [bankAccount1, setBankAccount1] = useState("");
  const [bankAccount2, setBankAccount2] = useState("");
  const [bankAccount3, setBankAccount3] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setFullName(
      identityLocked?.fullName.trim() || driver.fullName?.trim() || fallbackName,
    );
    setDni(identityLocked?.dni.trim() || driver.dni?.trim() || "");
    setYape(driver.yape?.trim() || "");
    setPlin(driver.plin?.trim() || "");
    setBankAccount1(driver.bankAccount1?.trim() || "");
    setBankAccount2(driver.bankAccount2?.trim() || "");
    setBankAccount3(driver.bankAccount3?.trim() || "");
  }, [
    fallbackName,
    identityLocked?.fullName,
    identityLocked?.dni,
    driver.fullName,
    driver.dni,
    driver.yape,
    driver.plin,
    driver.bankAccount1,
    driver.bankAccount2,
    driver.bankAccount3,
  ]);

  async function handleSave() {
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      await updatePayout({
        fullName,
        dni,
        yape,
        plin,
        bankAccount1,
        bankAccount2,
        bankAccount3,
      });
      setMessage("Datos de cobro guardados.");
    } catch (err) {
      setError(
        convexErrorMessage(err, "No se pudieron guardar los datos."),
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <AccountSectionCard>
      <View style={{ paddingTop: 10, paddingBottom: 6 }}>
        <AccountCardIntro
          title="Datos de cobro"
          subtitle="Yape o Plin es obligatorio para recibir pedidos. El cliente lo usa para adelantarte el 25%."
        />
        {identityLocked === undefined ? (
          <>
            <AccountField label="Nombres">
              <AccountTextInput
                value={fullName}
                onChangeText={setFullName}
                placeholder="Nombres y apellidos"
              />
            </AccountField>
            <AccountField label="DNI">
              <AccountTextInput
                value={dni}
                onChangeText={setDni}
                placeholder="8 dígitos"
                keyboardType="number-pad"
              />
            </AccountField>
          </>
        ) : null}
        <AccountField label="Yape">
          <AccountTextInput
            value={yape}
            onChangeText={setYape}
            placeholder="Celular o código Yape"
            keyboardType="phone-pad"
          />
        </AccountField>
        <AccountField label="Plin">
          <AccountTextInput
            value={plin}
            onChangeText={setPlin}
            placeholder="Celular o código Plin"
            keyboardType="phone-pad"
          />
        </AccountField>
        <AccountField label="Cuenta de banco 1">
          <AccountTextInput
            value={bankAccount1}
            onChangeText={setBankAccount1}
            placeholder="Banco · CCI o número"
          />
        </AccountField>
        <AccountField label="Cuenta de banco 2">
          <AccountTextInput
            value={bankAccount2}
            onChangeText={setBankAccount2}
            placeholder="Opcional"
          />
        </AccountField>
        <AccountField label="Cuenta de banco 3">
          <AccountTextInput
            value={bankAccount3}
            onChangeText={setBankAccount3}
            placeholder="Opcional"
          />
        </AccountField>

        <AccountPrimaryButton
          label="Guardar"
          onPress={() => void handleSave()}
          loading={saving}
          disabled={saving}
        />
        {message !== null ? (
          <Text
            style={{
              marginTop: 10,
              textAlign: "center",
              fontFamily: POPPINS.medium,
              fontSize: 13,
              color: MOBILITY.success,
            }}
          >
            {message}
          </Text>
        ) : null}
        {error !== null ? (
          <Text
            style={{
              marginTop: 10,
              textAlign: "center",
              fontFamily: POPPINS.medium,
              fontSize: 13,
              color: HERCOM_COLORS.danger,
            }}
          >
            {error}
          </Text>
        ) : null}
      </View>
    </AccountSectionCard>
  );
}