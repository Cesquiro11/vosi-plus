export type ChatIdentity = {
  nickname: string;
  avatar: string;
};

export const chatAvatars = ["🌞", "🌿", "☕", "🎵", "🦋", "⭐", "🌙", "🌻"];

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
  const shareData = {
    title: "Vosi+",
    text: "Sumate a Vosi+, un lugar para conectar y compartir buenas charlas: https://vosi-plus.vercel.app",
    url: "https://vosi-plus.vercel.app",
  };
  if (navigator.share) {
    await navigator.share(shareData);
  } else {
    await navigator.clipboard.writeText(`${shareData.text} ${shareData.url}`);
  }
}
