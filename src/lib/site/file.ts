import "server-only";
import { adminClient, type AdminClient } from "@/lib/admin/client";
export const bucket = "tragolandia-assets";
export async function file(name: string, client?: AdminClient) {
  const deny = () =>
    new Response(null, { status: 404, headers: { "Cache-Control": "private, no-store" } });
  if (!/^[a-f0-9]{64}\.(webp|mp3|mp4)$/.test(name)) return deny();
  const db = client ?? adminClient("panel", { getAll: () => [], setAll: () => {} });
  const { data, error } = await db.storage.from(bucket).createSignedUrl(name, 120);
  if (error || !data) return deny();
  return new Response(null, {
    status: 307,
    headers: {
      Location: data.signedUrl,
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}
