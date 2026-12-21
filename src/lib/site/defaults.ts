import { business, mapUrl } from "@/data/business";
import { defaultHome, defaultService, defaultMusic, period, type Site } from "./model";
export const legacySite: Site = {
  revision: "",
  multimedia: [],
  slots: [],
  promociones: [],
  inicio: defaultHome,
  musica: defaultMusic,
  servicio: defaultService,
  negocio: {
    name: "Tragolandia",
    phone: business.phone,
    whatsapp: business.whatsapp,
    facebook: business.facebook,
    address: business.address,
    tiktok: business.tiktok,
    instagram: business.instagram,
    facebook_url: business.facebookUrl,
    map_url: mapUrl,
    manual: "auto",
    contact: "",
    special: [],
    closure: { ...period, message: "" },
    hours: Array.from({ length: 7 }, (_, i) =>
      i === 0
        ? { opens: null, closes: null }
        : [4, 5].includes(i)
          ? { opens: "13:00", closes: "01:00" }
          : { opens: "15:00", closes: "22:00" },
    ),
  },
};
