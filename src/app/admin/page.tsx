import { redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/session";
import { isAdminEmail } from "@/app/api/v1/admin/verification/route";
import { AdminConsole } from "@/components/admin/AdminConsole";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    redirect("/login");
  }
  if (!isAdminEmail(ctx.user.email)) {
    redirect("/me");
  }
  return <AdminConsole />;
}
