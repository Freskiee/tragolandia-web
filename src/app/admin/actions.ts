"use server";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { checkAccess, clearSession, sessionClient } from "@/lib/admin/session";

const unavailable = "No pudimos verificar tu acceso. Vuelve a intentarlo en unos minutos.";
const denied = "No se pudo iniciar sesión. Revisa los datos y el acceso de tu cuenta.";
const invalidLink = "El enlace ya no es válido. Solicita otro para recuperar el acceso.";
const text = (form: FormData, name: string) => String(form.get(name) ?? "");
function address(form: FormData) {
  const email = text(form, "email").trim();
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : "";
}

export async function signIn(_: string, form: FormData) {
  const email = address(form),
    password = text(form, "password");
  if (!email || !password || password.length > 1024) return denied;
  try {
    const client = await sessionClient("panel", true);
    const { error } = await client.auth.signInWithPassword({ email, password });
    if (error)
      return error.status === 429
        ? "Demasiados intentos. Inténtalo más tarde."
        : error.status && error.status < 500
          ? denied
          : unavailable;
    if (!(await checkAccess(client))) {
      await client.auth.signOut({ scope: "local" });
      await clearSession("panel");
      return denied;
    }
  } catch {
    await clearSession("panel");
    return unavailable;
  }
  await clearSession("recovery");
  redirect("/admin");
}

export async function signOut() {
  let remote = true;
  try {
    const client = await sessionClient("panel", true);
    const { error } = await client.auth.signOut({ scope: "local" });
    remote = !error;
  } catch {
    remote = false;
  }
  await clearSession("panel");
  await clearSession("recovery");
  redirect("/admin/acceso?estado=" + (remote ? "salida" : "local"));
}

// Solo se usan orígenes configurados o el servidor local de desarrollo.
async function recoveryUrl() {
  const origin =
    process.env.ADMIN_SITE_URL ||
    (process.env.NODE_ENV === "development" ? "http://localhost:3000" : "");
  const url = new URL(origin);
  if (
    url.origin !== (await headers()).get("origin") ||
    (url.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(url.hostname))
  )
    throw Error("Invalid origin");
  return new URL("/admin/confirmar", url.origin).href;
}

export async function sendRecovery(_: string, form: FormData) {
  const email = address(form);
  if (!email) return "Escribe un correo válido.";
  try {
    const redirectTo = await recoveryUrl();
    await clearSession("recovery");
    const client = await sessionClient("recovery", true);
    const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo });
    if (error && (!error.status || error.status >= 500)) return unavailable;
  } catch {
    return unavailable;
  }
  // La respuesta pública no revela la existencia de la dirección.
  redirect("/admin/recuperar?estado=enviado");
}

export async function resetPassword(_: string, form: FormData) {
  const password = text(form, "password");
  if (password.length < 12 || password.length > 128) return "Usa entre 12 y 128 caracteres.";
  if (password !== text(form, "confirm")) return "Las contraseñas no coinciden.";
  try {
    const client = await sessionClient("recovery", true);
    if (!(await checkAccess(client))) return invalidLink;
    const { error } = await client.auth.updateUser({ password });
    if (error)
      return error.status === 401 || error.status === 403
        ? invalidLink
        : "No se pudo guardar. Prueba con una contraseña nueva y más segura.";
    await client.auth.signOut({ scope: "global" }).catch(() => null);
  } catch {
    return unavailable;
  }
  await clearSession("panel");
  await clearSession("recovery");
  redirect("/admin/acceso?estado=actualizada");
}
