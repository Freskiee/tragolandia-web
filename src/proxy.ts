import { NextResponse, type NextRequest } from "next/server";
import { adminClient, cookieName } from "@/lib/admin/client";

// Renueva cookies antes del render. Cada lectura protegida vuelve a verificar el rol en el servidor.
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const path = request.nextUrl.pathname;
  const open = ["/admin/acceso", "/admin/recuperar", "/admin/confirmar"];
  const recovery = path === "/admin/nueva-clave";
  const purpose = recovery ? "recovery" : "panel";
  const prefix = cookieName(purpose);
  const hasCookie = request.cookies
    .getAll()
    .some((c) => c.name === prefix || c.name.startsWith(prefix + "."));
  const read = request.method === "GET" || request.method === "HEAD";
  if (read && !open.includes(path) && !hasCookie) {
    const location = recovery ? "/admin/recuperar?estado=invalido" : "/admin/acceso";
    response = NextResponse.redirect(new URL(location, request.url));
  } else if (read && !open.includes(path) && hasCookie) {
    try {
      const client = adminClient(purpose, {
        getAll: () => request.cookies.getAll(),
        setAll(entries, headers) {
          for (const { name, value } of entries) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of entries)
            response.cookies.set(name, value, options);
          for (const [name, value] of Object.entries(headers))
            response.headers.set(name, value);
        },
      });
      await client.auth.getClaims();
    } catch {
      /* La capa de acceso rechaza las sesiones que no se puedan validar. */
    }
  }
  response.headers.set("Cache-Control", "private, no-store, max-age=0, must-revalidate");
  response.headers.set("Referrer-Policy", "no-referrer");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set(
    "Content-Security-Policy",
    "frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
  );
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}
export const config = { matcher: ["/admin/:path*"] };
