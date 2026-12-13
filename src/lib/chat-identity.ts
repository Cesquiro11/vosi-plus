export type ChatIdentity = {
  nickname: string;
  avatar: string;
};

export const chatAvatars = [
  { name: "Sofia", url: "https://api.dicebear.com/7.x/avataaars/svg?seed=Sofia" },
  { name: "Mateo", url: "https://api.dicebear.com/7.x/avataaars/svg?seed=Mateo" },
  { name: "Valentina", url: "https://api.dicebear.com/7.x/avataaars/svg?seed=Valentina" },
  { name: "Lucas", url: "https://api.dicebear.com/7.x/avataaars/svg?seed=Lucas" },
  { name: "Camila", url: "https://api.dicebear.com/7.x/avataaars/svg?seed=Camila" },
  { name: "Julian", url: "https://api.dicebear.com/7.x/avataaars/svg?seed=Julian" },
  { name: "Martina", url: "https://api.dicebear.com/7.x/avataaars/svg?seed=Martina" },
  { name: "Tomas", url: "https://api.dicebear.com/7.x/avataaars/svg?seed=Tomas" },
  { name: "Lucia", url: "https://api.dicebear.com/7.x/avataaars/svg?seed=Lucia" },
  { name: "Diego", url: "https://api.dicebear.com/7.x/avataaars/svg?seed=Diego" },
  { name: "Elena", url: "https://api.dicebear.com/7.x/avataaars/svg?seed=Elena" },
  { name: "Bruno", url: "https://api.dicebear.com/7.x/avataaars/svg?seed=Bruno" },
];

export function getChatIdentity(userId?: string): ChatIdentity {
  if (typeof window === "undefined" || !userId) return { nickname: "", avatar: "" };
  try {
    const saved = JSON.parse(localStorage.getItem(`vosi-chat-identity-${userId}`) ?? "{}");
    return {
      nickname: typeof saved.nickname === "string" ? saved.nickname : "",
      avatar: typeof saved.avatar === "string" ? saved.avatar : "",
    };
  } catch {
    return { nickname: "", avatar: "" };
  }
}

export function saveChatIdentity(userId: string, identity: ChatIdentity) {
  localStorage.setItem(`vosi-chat-identity-${userId}`, JSON.stringify(identity));
}

export function isFounder(userId?: string) {
  if (typeof window === "undefined" || !userId) return false;
  try {
    const founders = JSON.parse(localStorage.getItem("vosi-founders") ?? "[]") as string[];
    if (founders.includes(userId)) return true;
    if (founders.length >= 500) return false;
    founders.push(userId);
    localStorage.setItem("vosi-founders", JSON.stringify(founders));
    return true;
  } catch {
    return false;
  }
}

export async function shareVosi() {
  const url = "https://vosi-plus.vercel.app";
  const shareData = {
    title: "Vosi+",
    text: "💬 Te invito a Vosi+, una comunidad 100% gratuita (+18) para charlar, conocer gente nueva y compartir buenas historias. ¡Sumate acá!",
    url,
  };
  if (navigator.share) {
    await navigator.share(shareData);
  } else {
    await navigator.clipboard.writeText(`${shareData.text} ${url}`);
  }
}
