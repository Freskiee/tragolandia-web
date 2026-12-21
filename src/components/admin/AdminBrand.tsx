import Image from "next/image";
import header from "@/components/layout/Header.module.css";

// El logotipo aprobado conserva el mismo recorte visual que en la tienda.
export function AdminBrand({ className }: { className: string }) {
  return (
    <div className={className}>
      <span className={header.brand} style={{ width: "100%" }}>
        <Image
          src="/images/tragolandia.png"
          width={1536}
          height={1024}
          alt="Tragolandia"
          sizes="(min-width: 864px) 400px, 210px"
          loading="eager"
        />
      </span>
    </div>
  );
}
