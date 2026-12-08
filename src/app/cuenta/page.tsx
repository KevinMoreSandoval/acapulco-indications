import SessionScreen from "@/features/auth/components/session-screen";
import { requireUser } from "@/features/auth/services/session";

export default async function AccountPage() {
  const user = await requireUser();
  return <SessionScreen user={user} title="Mi cuenta" />;
}
