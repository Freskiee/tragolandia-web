import { requireAdmin } from "@/lib/admin/session";
import { PanelShell } from "@/components/admin/PanelShell";
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const { email } = await requireAdmin();
  return <PanelShell email={email}>{children}</PanelShell>;
}
