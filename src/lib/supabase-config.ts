import "server-only";

export function supabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (
    !url ||
    !/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(url) ||
    !key?.startsWith("sb_publishable_")
  )
    throw Error("Supabase configuration missing");
  return { url, key };
}
