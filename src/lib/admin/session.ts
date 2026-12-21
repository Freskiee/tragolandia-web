import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { adminClient, cookieName, type Purpose, type AdminClient } from "./client";

export async function sessionClient(purpose: Purpose = "panel", writable = false) {
  const store = await cookies();
  return adminClient(purpose, {
    getAll: () => store.getAll(),
    setAll: (entries) => {
      if (writable)
        for (const { name, value, options } of entries) store.set(name, value, options);
    },
  });
}

export async function clearSession(purpose: Purpose) {
  const store = await cookies();
  const key = cookieName(purpose);
  for (const c of store.getAll()) {
    if (c.name === key || c.name.startsWith(key + ".") || c.name.startsWith(key + "-")) {
      store.set(c.name, "", {
        path: "/admin",
        maxAge: 0,
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
      });
    }
  }
}

export async function checkAccess(client: AdminClient) {
  const {
    data: { user },
    error,
  } = await client.auth.getUser();
  if (error && (error.status ?? 0) >= 500) throw Error("Auth unavailable");
  if (!user || error || !user.email || user.is_anonymous) return null;
  const role = await client.rpc("tg_is_admin");
  if (role.error) throw Error("Permission check unavailable");
  return role.data === true ? { email: user.email, client } : null;
}

export const requireAdmin = cache(async (purpose: Purpose = "panel") => {
  let account;
  try {
    account = await checkAccess(await sessionClient(purpose));
  } catch {
    redirect("/admin/acceso?estado=error");
  }
  if (!account)
    redirect(purpose === "recovery" ? "/admin/recuperar?estado=invalido" : "/admin/acceso");
  return account;
});
