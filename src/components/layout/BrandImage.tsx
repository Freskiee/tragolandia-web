import Image from "next/image";

const brandPath = "/brand/tragolandia.svg";

// El catálogo conserva el recurso histórico. Respetamos cualquier otra selección del panel.
export function BrandImage({ src, sizes }: { src?: string; sizes: string }) {
  const original = !src || src === "/images/tragolandia.png" || src === brandPath;
  return (
    <Image
      src={original ? brandPath : src}
      unoptimized={original}
      width={1000}
      height={446}
      alt="Tragolandia"
      sizes={sizes}
      loading="eager"
    />
  );
}
