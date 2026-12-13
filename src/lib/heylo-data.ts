import { queryOptions } from "@tanstack/react-query";
import { getCommunity } from "./heylo.functions";
export const communityOptions = queryOptions({
  queryKey: ["community"],
  queryFn: async () => {
    try {
      return await getCommunity();
    } catch (error) {
      console.error("[Community] No se pudo cargar el muro; se usa el estado vacío.", error);
      return { people: [], profiles: [], stories: [], venues: [], rooms: [] };
    }
  },
  staleTime: 30_000,
});
export type Community = Awaited<ReturnType<typeof getCommunity>>;
export type Person = {
  id: string;
  name: string;
  age: number | null;
  city: string;
  bio: string;
  intention: string;
  photo: string | null;
  verified: boolean;
};
export const media: Record<string, string> = {
  lucia:
    "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=800&q=85",
  marcos:
    "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=85",
  elena:
    "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=800&q=85",
  diego:
    "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=800&q=85",
  ana: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=800&q=85",
  roberto:
    "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=800&q=85",
  cafe: "https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1000&q=85",
  coffee:
    "https://images.unsplash.com/photo-1445116572660-236099ec97a0?auto=format&fit=crop&w=1000&q=85",
  park: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1000&q=85",
};
export const imageUrl = (key: string | null) => (key ? (media[key] ?? key) : undefined);

type LocalAvatar = { name: string; url: string };

const avatarData: [string, string, string, string, "long" | "curly" | "bob" | "short", boolean][] = [
  ["Sofía", "#f8cfb4", "#7b3f28", "#c96c84", "long", false],
  ["Mateo", "#b9785b", "#3d291f", "#77a7d5", "short", false],
  ["Valentina", "#e6b08d", "#6b3a28", "#d96c73", "curly", true],
  ["Lucas", "#8f5a3c", "#171a20", "#62a47a", "short", false],
  ["Camila", "#fad2ad", "#a55a32", "#9b82d1", "bob", true],
  ["Julián", "#c98e69", "#24202a", "#e2a43b", "curly", true],
  ["Martina", "#f2c09f", "#5a3528", "#65b4b0", "long", false],
  ["Tomás", "#9a6547", "#1f1d1c", "#75a8b9", "short", false],
  ["Lucía", "#e9b690", "#8b4d31", "#dc7d64", "bob", true],
  ["Diego", "#6f4a32", "#12161b", "#b786d1", "curly", false],
  ["Elena", "#f6c7a6", "#c7a06b", "#6b8fd8", "long", true],
  ["Bruno", "#ad7958", "#382319", "#83a95c", "short", false],
];

export const chatAvatars: LocalAvatar[] = avatarData.map(([name, skin, hair, background, style, glasses]) => {
  const female = ["Sofía", "Valentina", "Camila", "Martina", "Lucía", "Elena"].includes(name as string);
  const hairShape =
    style === "curly"
      ? `<circle cx="36" cy="37" r="9" fill="${hair}"/><circle cx="64" cy="37" r="9" fill="${hair}"/><circle cx="44" cy="30" r="10" fill="${hair}"/><circle cx="56" cy="30" r="10" fill="${hair}"/>`
      : style === "bob"
        ? `<rect x="29" y="28" width="42" height="38" rx="18" fill="${hair}"/><rect x="34" y="28" width="32" height="18" rx="9" fill="${hair}"/>`
        : style === "long"
          ? `<rect x="27" y="29" width="46" height="54" rx="21" fill="${hair}"/><circle cx="50" cy="39" r="23" fill="${hair}"/>`
          : `<rect x="32" y="27" width="36" height="18" rx="9" fill="${hair}"/><path d="M34 39h32c-2-12-8-18-16-18s-14 6-16 18z" fill="${hair}"/>`;
  const glassesMarkup = glasses
    ? `<circle cx="42" cy="51" r="7" fill="none" stroke="#40352f" stroke-width="2"/><circle cx="58" cy="51" r="7" fill="none" stroke="#40352f" stroke-width="2"/><path d="M49 51h2" stroke="#40352f" stroke-width="2"/>`
    : "";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="18" fill="${background}"/><circle cx="50" cy="50" r="34" fill="#fff" opacity=".18"/>${hairShape}<circle cx="50" cy="52" r="23" fill="${skin}"/><path d="M38 68c3 5 20 5 24 0v10H38z" fill="${skin}"/><path d="M25 100c2-17 12-24 25-24s23 7 25 24z" fill="${female ? "#f5d68a" : "#7d9ed1"}"/><circle cx="42" cy="51" r="2" fill="#332821"/><circle cx="58" cy="51" r="2" fill="#332821"/><path d="M44 62c4 3 8 3 12 0" fill="none" stroke="#9d5b58" stroke-width="2" stroke-linecap="round"/>${glassesMarkup}</svg>`;
  return { name: name as string, url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}` };
});
export const argentinaLocations: Record<string, string[]> = {
  "Tierra del Fuego": ["Río Grande", "Ushuaia", "Tolhuin"],
  CABA: ["CABA"],
  "Buenos Aires": ["La Plata", "Mar del Plata", "Bahía Blanca", "Tandil", "Luján", "San Nicolás"],
  Córdoba: ["Córdoba", "Villa Carlos Paz", "Río Cuarto", "Villa María", "Alta Gracia"],
  "Santa Fe": ["Santa Fe", "Rosario", "Rafaela", "Venado Tuerto", "Reconquista"],
  Mendoza: ["Mendoza", "San Rafael", "Godoy Cruz", "Maipú", "Malargüe"],
  Tucumán: ["San Miguel de Tucumán", "Yerba Buena", "Tafí Viejo", "Concepción"],
  Salta: ["Salta", "San Ramón de la Nueva Orán", "Tartagal", "Metán"],
  "Entre Ríos": ["Paraná", "Concordia", "Gualeguaychú", "Concepción del Uruguay"],
  Misiones: ["Posadas", "Puerto Iguazú", "Oberá", "Eldorado"],
  Chaco: ["Resistencia", "Presidencia Roque Sáenz Peña", "Villa Ángela", "Barranqueras"],
  Corrientes: ["Corrientes", "Goya", "Paso de los Libres", "Curuzú Cuatiá"],
  "Santiago del Estero": ["Santiago del Estero", "La Banda", "Termas de Río Hondo", "Añatuya"],
  "San Juan": ["San Juan", "Rivadavia", "Santa Lucía", "Caucete"],
  Jujuy: ["San Salvador de Jujuy", "Palpalá", "San Pedro", "Libertador General San Martín"],
  "Río Negro": ["Viedma", "Bariloche", "Cipolletti", "General Roca", "San Carlos de Bariloche"],
  Neuquén: ["Neuquén", "San Martín de los Andes", "Zapala", "Cutral Có", "Plottier"],
  Formosa: ["Formosa", "Clorinda", "El Colorado", "Pirané"],
  Chubut: ["Rawson", "Comodoro Rivadavia", "Trelew", "Puerto Madryn", "Esquel"],
  "San Luis": ["San Luis", "Villa Mercedes", "Merlo", "Juana Koslay"],
  Catamarca: ["San Fernando del Valle de Catamarca", "Belén", "Tinogasta", "Andalgalá"],
  "La Rioja": ["La Rioja", "Chilecito", "Aimogasta", "Chamical"],
  "La Pampa": ["Santa Rosa", "General Pico", "Toay", "Eduardo Castex"],
  "Santa Cruz": ["Río Gallegos", "Caleta Olivia", "El Calafate", "Puerto Deseado"],
};
export const pageHead = (title: string, description: string) => ({
  meta: [
    { title: `${title} · Vosi+` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} · Vosi+` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ],
});
