import "server-only";
import { createServerClient, type CookieMethodsServer } from "@supabase/ssr";
import { supabaseConfig } from "@/lib/supabase-config";

export type Purpose = "panel" | "recovery";
export const cookieName = (purpose: Purpose) =>
  purpose === "panel" ? "tg-admin" : "tg-reset";

export function adminClient(purpose: Purpose, adapter: CookieMethodsServer) {
  const { url, key } = supabaseConfig();
  const name = cookieName(purpose);
  return createServerClient(url, key, {
    cookieOptions: {
      name,
      path: "/admin",
      sameSite: "lax",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
    },
    cookies: {
      encode: "tokens-only",
      getAll: adapter.getAll,
      setAll: (entries, headers) =>
        adapter.setAll?.(
          entries.map(({ name, value, options }) => ({
            name,
            value,
            options: {
              ...options,
              maxAge: options.maxAge === 0 ? 0 : purpose === "panel" ? 28800 : 900,
            },
          })),
          headers,
        ),
    },
    global: {
      fetch: (input, init) =>
        fetch(input, {
          ...init,
          cache: "no-store",
          redirect: "error",
          signal: AbortSignal.timeout(10000),
        }),
    },
  });
}
export type AdminClient = ReturnType<typeof adminClient>;
