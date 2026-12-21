import { LoaderCircle } from "lucide-react";
export default function Loading() {
  return (
    <main className="grid min-h-svh place-items-center">
      <p role="status" className="flex items-center gap-3">
        <LoaderCircle aria-hidden className="motion-safe:animate-spin text-sun" />
        Cargando el panel…
      </p>
    </main>
  );
}
