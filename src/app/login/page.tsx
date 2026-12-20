import { redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/session";
import { formatBetterAuthError } from "@/lib/auth-errors";
import { AuthView } from "@/components/auth/AuthOnboardingView";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; error_description?: string }>;
}) {
  const ctx = await getAuthenticatedContext();
  if (ctx) {
    redirect("/me");
  }
  const params = await searchParams;
  const initialError = formatBetterAuthError(
    params.error,
    params.error_description
  );
  return <AuthView onSuccessPath="/me" initialError={initialError} />;
}
