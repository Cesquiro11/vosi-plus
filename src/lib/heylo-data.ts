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

type LocalAvatar = { name: string; emoji: string; url: string };

const avatarData: [string, string, string][] = [
  ["Sofía", "👩🏻", "#FFD8C2"],
  ["Mateo", "👨🏻", "#CFE8FF"],
  ["Valentina", "👩🏽", "#F8C8D8"],
  ["Lucas", "👨🏽", "#CDE8C5"],
  ["Camila", "👵🏻", "#DDD3FF"],
  ["Julián", "👴🏻", "#FFDFA8"],
  ["Martina", "🧔🏻", "#BFE7DF"],
  ["Tomás", "👩🏻‍🦱", "#C8DCFF"],
  ["Lucía", "👨🏻‍🦰", "#F6C7A9"],
  ["Diego", "👩🏼", "#D9C5ED"],
  ["Elena", "👨🏼", "#FFE2A8"],
  ["Bruno", "😊", "#BFDDB8"],
];

export const chatAvatars: LocalAvatar[] = avatarData.map(([name, emoji, background]) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="50" fill="${background}"/><circle cx="50" cy="50" r="43" fill="#fff" opacity=".18"/><text x="50" y="56" text-anchor="middle" dominant-baseline="middle" font-size="58">${emoji}</text></svg>`;
  return { name, emoji, url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}` };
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
    { name: "twitter:description", content: description },
  ],
});
