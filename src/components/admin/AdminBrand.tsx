import { BrandImage } from "@/components/layout/BrandImage";
import header from "@/components/layout/Header.module.css";

export function AdminBrand({ className }: { className: string }) {
  return (
    <div className={className}>
      <span className={header.brand} style={{ width: "100%" }}>
        <BrandImage sizes="(min-width: 864px) 400px, 210px" />
      </span>
    </div>
  );
}
