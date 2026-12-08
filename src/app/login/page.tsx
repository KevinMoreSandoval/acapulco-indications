import type { Metadata } from "next";
import { LoginScreen } from "@/features/auth/components";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/features/auth/services/session";
import { getUserHome } from "@/features/auth/types/session";

export const metadata: Metadata = {
  title: "Iniciar sesión | Centro de Salud Acapulco",
};

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect(getUserHome(user));
  return <LoginScreen imageSrc="/assets/img/banner-login.jpg" />;
}
