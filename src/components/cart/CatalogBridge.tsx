import { commerce } from "@/lib/site/model";
import { legacySite } from "@/lib/site/defaults";
import type { PublicCatalog } from "@/types/menu";
import { CatalogStatus } from "./CatalogStatus";

// El layout persiste al navegar. Cada página sincroniza su carta con el mismo carrito.
export function CatalogBridge({ catalog }: { catalog: PublicCatalog }) {
  const products = catalog.products.map(
    ({
      id,
      name,
      presentation,
      image,
      priceMXN,
      containsAlcohol,
      variants,
      variantDetails,
      presentations,
      categoryId,
      active,
      availability,
    }) => ({
      id,
      name,
      presentation,
      image,
      priceMXN,
      containsAlcohol,
      variants,
      variantDetails,
      presentations,
      categoryId,
      active,
      availability,
    }),
  );
  return (
    <CatalogStatus
      source={{
        products,
        online: catalog.source === "supabase",
        song: catalog.song,
        commerce: commerce(catalog.site ?? legacySite),
        sections: (catalog.site ?? legacySite).inicio.sections,
        music: catalog.site?.musica ?? legacySite.musica,
        logo: catalog.photos.logo ?? "/images/tragolandia.png",
      }}
    />
  );
}
