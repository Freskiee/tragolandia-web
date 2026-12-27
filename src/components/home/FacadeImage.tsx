"use client";

import Image from "next/image";
import { useState } from "react";
import { originalFacade } from "@/lib/site/facade";

type Props = Omit<React.ComponentProps<typeof Image>, "src"> & {src:string; fallbackPath?:string; fallbackAlt?:string};

export function ManagedImage({src,alt,fallbackPath,fallbackAlt,...props}:Props){
  const [failed,fail]=useState("");
  const backup=failed===src && fallbackPath;
  return <Image {...props} src={backup||src} alt={backup ? fallbackAlt||alt : alt}
    unoptimized={!!backup||src.startsWith("/media/files/")}
    onError={backup?undefined:()=>fail(src)} />;
}
export function FacadeImage({src,alt}:{src:string;alt:string}){
  return <ManagedImage src={src} alt={alt} fallbackPath={originalFacade.path} fallbackAlt={originalFacade.alt}
    width={800} height={1067} sizes="(min-width: 768px) 31vw, 90vw"/>;
}
