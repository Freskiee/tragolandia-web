import Image from "next/image";
import { CupSoda } from "lucide-react";
import type { Catalog } from "@/lib/admin/catalog/model";
import s from "./Catalog.module.css";
export function Thumbnail({
  catalog,
  id,
  size = 48,
}: {
  catalog: Catalog;
  id: string | null;
  size?: number;
}) {
  const path = catalog.images.find((i) => i.id === id)?.path;
  return path ? (
    <Image
      alt=""
      unoptimized={path.startsWith("/media/files/")}
      src={path.replace("/media/files/", "/admin/archivos/")}
      width={size}
      height={size}
      className={s.thumb}
      style={{ width: size, height: size }}
    />
  ) : (
    <span className={s.emptyPhoto} style={{ width: size, height: size }}>
      <CupSoda size={21} />
    </span>
  );
}
