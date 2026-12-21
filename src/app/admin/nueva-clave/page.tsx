import { AuthScreen } from "@/components/admin/AuthScreen";
import { requireAdmin } from "@/lib/admin/session";
export default async function NewPassword() {
  await requireAdmin("recovery");
  return <AuthScreen mode="reset" />;
}
