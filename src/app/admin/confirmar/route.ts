import { redirect } from "next/navigation";
import { sessionClient, clearSession, checkAccess } from "@/lib/admin/session";

// Intercambio PKCE. Nunca se toma una URL de destino del enlace recibido.
export async function GET(request: Request) {
  const code = new URL(request.url).searchParams.get("code");
  let verified = false;
  if (code && code.length <= 1024) {
    try {
      const client = await sessionClient("recovery", true);
      const { error } = await client.auth.exchangeCodeForSession(code);
      if (!error) {
        verified = !!(await checkAccess(client));
        if (!verified) await client.auth.signOut({ scope: "local" });
      }
    } catch {
      verified = false;
    }
  }
  if (!verified) {
    await clearSession("recovery");
    redirect("/admin/recuperar?estado=invalido");
  }
  redirect("/admin/nueva-clave");
}
