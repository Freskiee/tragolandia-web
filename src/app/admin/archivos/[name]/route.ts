import { checkAccess, sessionClient } from "@/lib/admin/session";
import { file } from "@/lib/site/file";
export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const account = await checkAccess(await sessionClient());
  return account
    ? file((await params).name, account.client)
    : new Response(null, { status: 403 });
}
