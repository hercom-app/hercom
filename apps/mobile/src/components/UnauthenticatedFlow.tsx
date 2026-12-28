import { useState } from "react";
import { SignInCorreoScreen } from "../screens/auth/SignInCorreoScreen";
import { SignInOtpScreen } from "../screens/auth/SignInOtpScreen";
import { SignInScreen } from "../screens/SignInScreen";

type Phase = "sign-in" | "correo" | "otp";

/**
 * Sin sesión: Iniciar sesión → Correo → OTP (como inDriver / Yango).
 * El onboard va después del login, en AuthenticatedClientGate.
 */
export function UnauthenticatedFlow() {
  const [phase, setPhase] = useState<Phase>("sign-in");
  const [otpEmail, setOtpEmail] = useState<string | null>(null);

  if (phase === "correo") {
    return (
      <SignInCorreoScreen
        onBack={() => setPhase("sign-in")}
        onCodeSent={(email) => {
          setOtpEmail(email);
          setPhase("otp");
        }}
      />
    );
  }

  if (phase === "otp" && otpEmail !== null) {
    return (
      <SignInOtpScreen
        email={otpEmail}
        onBack={() => setPhase("correo")}
      />
    );
  }

  return (
    <SignInScreen
      externalEmailFlow
      onContinueWithEmail={() => setPhase("correo")}
    />
  );
}