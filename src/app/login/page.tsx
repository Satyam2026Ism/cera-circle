import { redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/session";
import { AuthView } from "@/components/auth/AuthOnboardingView";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const ctx = await getAuthenticatedContext();
  if (ctx) {
    redirect("/me");
  }
  return <AuthView onSuccessPath="/me" />;
}
