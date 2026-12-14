import type { Metadata } from "next";
import PasswordSetupScreen from "@/features/auth/components/password-setup-screen";

export const metadata: Metadata = {
  title: "Crear contraseña | Centro de Salud Acapulco",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function PasswordSetupPage() {
  return <PasswordSetupScreen />;
}
