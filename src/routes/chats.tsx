import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect, useRef } from "react";
import { z } from "zod";
import {
  MessagesSquare,
  Users,
  LockKeyhole,
  ArrowLeft,
  Send,
  Smile,
  ImagePlus,
  ShieldCheck,
  Music2,
  Plus,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { communityOptions, pageHead } from "@/lib/heylo-data";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/components/heylo/session";
import { Avatar, EffectiveIdentityAvatar, PageError, SafetyMenu, SignedPhoto } from "@/components/heylo/common";
import { getChatIdentity, isFounder } from "@/lib/chat-identity";
import { getEffectiveUserIdentity } from "@/lib/heylo.functions";

const fixedRooms = [
  { id: "fixed-cafe", name: "☕ Café y charla libre", description: "Charlas abiertas para conocerse sin apuro.", age_group: null, emoji: "☕" },
  { id: "fixed-salidas", name: "🧭 ¿Qué sale hoy? (Salidas y planes)", description: "Ideas de actividades y planes para compartir.", age_group: null, emoji: "🧭" },
  { id: "fixed-historias", name: "💬 Historias y anécdotas", description: "Un espacio amable para escuchar y acompañar.", age_group: null, emoji: "💬" },
  { id: "fixed-musica", name: "🎶 Música, recuerdos y recomendaciones", description: "Canciones, recuerdos y recomendaciones para compartir.", age_group: null, emoji: "🎶" },
  { id: "fixed-18-35", name: "18 a 35 años", description: "Sala habilitada para usuarios de 18 a 35 años.", age_group: "young", emoji: "18" },
  { id: "fixed-35-50", name: "35 a 50 años", description: "Sala habilitada para usuarios de 35 a 50 años.", age_group: "middle", emoji: "35" },
  { id: "fixed-50-plus", name: "50 años en adelante", description: "Sala habilitada para usuarios de 50 años en adelante.", age_group: "senior", emoji: "50" },
];
const fixedRoomMessageIds: Record<string,string> = {
  "fixed-cafe":"fixed-cafe",
  "fixed-salidas":"fixed-salidas",
  "fixed-historias":"fixed-historias",
  "fixed-musica":"fixed-musica",
  "fixed-18-35":"fixed-18-35",
  "fixed-35-50":"fixed-35-50",
  "fixed-50-plus":"fixed-50-plus",
};

export const Route = createFileRoute("/chats")({
  validateSearch: z.object({
    tab: z.string().optional(),
    room: z.string().optional(),
    peer: z.string().optional(),
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(communityOptions),
  head: () =>
    pageHead(
      "Chats y Salas",
      "Hay alguien del otro lado. Compartí conversaciones privadas o sumate a las salas de Vosi+.",
    ),
  component: Chats,
  errorComponent: PageError,
  notFoundComponent: PageError,
});
function Chats() {
  const { data } = useSuspenseQuery(communityOptions);
  const { tab, room: roomId, peer } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { active, profile, session, openAuth, requireMember } = useSession();
  const qc = useQueryClient();
  const [draft, setDraft] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [roomTitle, setRoomTitle] = useState("");
  const [roomSuggestion, setRoomSuggestion] = useState("");
  const [roomAudience, setRoomAudience] = useState<"all" | "young" | "middle" | "senior">("all");
  const [customRooms, setCustomRooms] = useState<
    Array<{
      id: string;
      name: string;
      description: string;
      age_group: string | null;
      emoji: string;
      owner_id?: string;
    }>
  >(() => {
    if (typeof window === "undefined") return [];
    try {
      return (JSON.parse(localStorage.getItem("vosi-custom-rooms") ?? "[]") as Array<{id:string;name:string;description:string;age_group:string|null;emoji:string;owner_id?:string}>)
        .filter((room) => !["A tomar algo","Boliche"].includes(room.name))
        .filter((room, index, rooms) => rooms.findIndex((item) => item.name.trim().toLowerCase() === room.name.trim().toLowerCase()) === index);
    } catch {
      return [];
    }
  });
  const [customMessages, setCustomMessages] = useState<
    Record<string, Array<{ id: string; body: string; user_id: string }>>
  >({});
  const photoInput = useRef<HTMLInputElement>(null);
  const messageEnd = useRef<HTMLDivElement>(null);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const uid = session?.user.id;
  const chatIdentity = getChatIdentity(uid);
  const effectiveIdentity = profile ? getEffectiveUserIdentity({
    ...profile,
    avatar: chatIdentity.avatar || profile.avatar,
  }) : null;
  const roomsTab = tab !== "directos";
  const fixedIds = new Set(fixedRooms.map((room) => room.id));
  const allRooms = [
    ...customRooms,
    ...fixedRooms,
    ...data.rooms.filter((room) => !fixedIds.has(room.id) && !["cafe","historias","aliento","musica","young","middle","senior"].includes(room.id)),
  ].filter((room, index, rooms) => rooms.findIndex((item) => item.name.replace(/^[^ ]+ /,"").trim().toLowerCase() === room.name.replace(/^[^ ]+ /,"").trim().toLowerCase()) === index);
  useEffect(() => {
    if (typeof window === "undefined") return;
    localStorage.setItem("vosi-custom-rooms", JSON.stringify(customRooms));
  }, [customRooms]);
  const room = allRooms.find((r) => r.id === roomId);
  const birthDate = typeof session?.user.user_metadata?.birth_date === "string" ? session.user.user_metadata.birth_date : "";
  const birth = birthDate ? new Date(`${birthDate}T12:00:00`) : null;
  const today = new Date();
  let userAge = profile?.age ?? 0;
  if (birth && !Number.isNaN(birth.getTime())) {
    userAge = today.getFullYear() - birth.getFullYear();
    if (today.getMonth() < birth.getMonth() || (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate())) userAge--;
  }
  const birthAgeGroup = userAge <= 35 ? "young" : userAge <= 50 ? "middle" : "senior";
  const allowed =
    !!room && (room.age_group === null || room.age_group === birthAgeGroup);
  const selectedPeer = data.profiles.find((p) => p.id === peer);
  const roomsMessages = useQuery({
    queryKey: ["room-messages", roomId, uid],
    enabled: active && allowed && roomsTab && !roomId?.startsWith("custom-"),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("room_messages")
        .select("*")
        .eq("room_id", fixedRoomMessageIds[roomId!] ?? roomId!)
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data.reverse();
    },
  });
  const direct = useQuery({
    queryKey: ["direct-messages", uid],
    enabled: active && !roomsTab,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("direct_messages")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data.reverse();
    },
  });
  const photos = useQuery({
    queryKey: ["photos-allowed", uid, peer],
    enabled: active && !!selectedPeer && !roomsTab,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("heylo_photos_allowed", { a: uid!, b: peer! });
      if (error) throw error;
      return data;
    },
  });
  const directMessages =
    direct.data?.filter(
      (m) =>
        (m.sender_id === uid && m.recipient_id === peer) ||
        (m.sender_id === peer && m.recipient_id === uid),
    ) ?? [];
  useEffect(() => {
    if (!active) return;
    const key = roomsTab ? ["room-messages", roomId, uid] : ["direct-messages", uid];
    if (roomsTab && (!allowed || !roomId)) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        qc.invalidateQueries({ queryKey: key });
        qc.invalidateQueries({ queryKey: ["photos-allowed"] });
      }, 100);
    };
    let channel = supabase.channel(
      `heylo-${roomsTab ? "room" : "direct"}-${roomId ?? uid}-${Math.random().toString(36).slice(2)}`,
    );
    if (roomsTab)
      channel = channel.on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "room_messages",
          filter: `room_id=eq.${fixedRoomMessageIds[roomId!] ?? roomId}`,
        },
        refresh,
      );
    else
      channel = channel
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "direct_messages",
            filter: `recipient_id=eq.${uid}`,
          },
          refresh,
        )
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "direct_messages",
            filter: `sender_id=eq.${uid}`,
          },
          refresh,
        );
    let subscribed = false;
    channel.subscribe((status) => {
      if (status === "SUBSCRIBED") {
        if (subscribed) refresh();
        subscribed = true;
      }
    });
    return () => {
      clearTimeout(timer);
      supabase.removeChannel(channel);
    };
  }, [active, roomId, roomsTab, allowed, qc, uid]);
  useEffect(() => {
    messageEnd.current?.scrollIntoView({ block: "nearest" });
  }, [roomsMessages.data, direct.data]);
  const send = useMutation({
    mutationFn: async () => {
      if (!draft.trim()) return;
      if (roomsTab) {
        if (!allowed) throw new Error("Solo podés entrar a tu sala de edad.");
        if (roomId?.startsWith("custom-")) {
          setCustomMessages((prev) => ({
            ...prev,
            [roomId]: [
              ...(prev[roomId] ?? []),
              { id: crypto.randomUUID(), body: draft.trim(), user_id: uid! },
            ],
          }));
          return;
        }
        const realRoomId = fixedRoomMessageIds[roomId!] ?? roomId!;
        const messageId = crypto.randomUUID();
        const body = draft.trim();
        const optimisticMessage = { id: messageId, body, user_id: uid! };
        setCustomMessages((prev) => ({
          ...prev,
          [realRoomId]: [...(prev[realRoomId] ?? []), optimisticMessage],
        }));
        const existing = await supabase.from("rooms").select("id").eq("id", realRoomId).maybeSingle();
        let roomError = existing.error;
        if (!existing.data) {
          const fallbackRoom = fixedRooms.find((item) => item.id === roomId) ?? allRooms.find((item) => item.id === roomId);
          const created = await supabase.from("rooms").upsert({
            id: realRoomId,
            name: fallbackRoom?.name ?? "Sala Vosi+",
            description: fallbackRoom?.description ?? "Sala abierta de la comunidad.",
            age_group: fallbackRoom?.age_group ?? null,
            emoji: fallbackRoom?.emoji ?? "💬",
            demo_members: 0,
          } as never, { onConflict: "id" });
          roomError = created.error;
        }
        const inserted = roomError
          ? { error: roomError }
          : await supabase
              .from("room_messages")
              .insert({ id: messageId, room_id: realRoomId, user_id: uid!, body });
        if (inserted.error) {
          try {
            const key = `vosi-room-backup-${realRoomId}`;
            const backup = JSON.parse(localStorage.getItem(key) ?? "[]") as typeof optimisticMessage[];
            if (!backup.some((message) => message.id === messageId)) {
              localStorage.setItem(key, JSON.stringify([...backup, optimisticMessage]));
            }
          } catch (backupError) {
            console.error("[Vosi+] No se pudo guardar el respaldo local del mensaje:", backupError);
          }
          console.error("[Vosi+] Mensaje fijo no persistió en Supabase; respaldo local activado:", inserted.error);
        }
      } else {
        if (!selectedPeer) throw new Error("Elegí una persona para conversar.");
        const { error } = await supabase
          .from("direct_messages")
          .insert({ sender_id: uid!, recipient_id: peer!, body: draft.trim() });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      setDraft("");
      qc.invalidateQueries({ queryKey: roomsTab ? ["room-messages"] : ["direct-messages"] });
      qc.invalidateQueries({ queryKey: ["photos-allowed"] });
    },
    onError: () =>
      toast.error("No pudimos enviar el mensaje. Revisá tu acceso e intentá de nuevo."),
  });
  const upload = useMutation({
    mutationFn: async (file: File) => {
      if (!photos.data || !peer) throw new Error("Las fotos todavía están bloqueadas.");
      const path = `${uid}/${peer}/${crypto.randomUUID()}`;
      const { error } = await supabase.storage
        .from("chat-photos")
        .upload(path, file, { contentType: file.type });
      if (error) throw error;
      const { error: msgError } = await supabase
        .from("direct_messages")
        .insert({ sender_id: uid!, recipient_id: peer, photo_path: path });
      if (msgError) throw msgError;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["direct-messages"] }),
    onError: () => toast.error("No pudimos enviar la foto. Usá JPG, PNG o WebP, de hasta 5 MB."),
  });
  const deleteMessage = useMutation({
    mutationFn: async ({ id, kind }: { id: string; kind: "room" | "direct" }) => {
      if (!uid) throw new Error("Iniciá sesión para eliminar mensajes.");
      if (kind === "room") {
        if (roomId?.startsWith("custom-")) {
          setCustomMessages((prev) => ({
            ...prev,
            [roomId]: (prev[roomId] ?? []).filter((message) => message.id !== id),
          }));
        } else {
          const existsInSupabase = roomsMessages.data?.some((message) => message.id === id) ?? false;
          const key = `vosi-room-backup-${roomId}`;
          try {
            const backup = JSON.parse(localStorage.getItem(key) ?? "[]") as Array<{ id: string }>;
            localStorage.setItem(key, JSON.stringify(backup.filter((message) => message.id !== id)));
          } catch (error) {
            console.error("[Vosi+] No se pudo actualizar el respaldo local del chat:", error);
          }
          setCustomMessages((prev) => ({
            ...prev,
            [roomId ?? ""]: (prev[roomId ?? ""] ?? []).filter((message) => message.id !== id),
          }));
          const queryKey = ["room-messages", roomId, uid];
          qc.setQueryData<Array<{ id: string }>>(queryKey, (messages) =>
            messages?.filter((message) => message.id !== id),
          );
          const { data: deleted, error } = await supabase
            .from("room_messages")
            .delete()
            .eq("id", id)
            .eq("user_id", uid)
            .select("id");
          if (error) throw error;
          if (existsInSupabase && !deleted?.length) {
            throw new Error("Supabase no confirmó la eliminación del mensaje.");
          }
        }
      } else {
        const existsInSupabase = direct.data?.some((message) => message.id === id) ?? false;
        const queryKey = ["direct-messages", uid];
        qc.setQueryData<Array<{ id: string }>>(queryKey, (messages) =>
          messages?.filter((message) => message.id !== id),
        );
        const { data: deleted, error } = await supabase
          .from("direct_messages")
          .delete()
          .eq("id", id)
          .eq("sender_id", uid)
          .select("id");
        if (error) throw error;
        if (existsInSupabase && !deleted?.length) {
          throw new Error("Supabase no confirmó la eliminación del mensaje.");
        }
      }
    },
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: variables.kind === "room" ? ["room-messages"] : ["direct-messages"] });
      toast.success("Mensaje eliminado.");
    },
    onError: (_error, variables) => {
      qc.invalidateQueries({ queryKey: variables.kind === "room" ? ["room-messages"] : ["direct-messages"] });
      toast.error("No se pudo eliminar el mensaje en Supabase.");
    },
  });
  const isConversation = active && ((roomsTab && allowed) || (!roomsTab && !!selectedPeer));
  const peers = [
    ...new Set(direct.data?.map((m) => (m.sender_id === uid ? m.recipient_id : m.sender_id)) ?? []),
  ];
  const roomBackup = roomId && typeof window !== "undefined"
    ? (() => { try { return JSON.parse(localStorage.getItem(`vosi-room-backup-${roomId}`) ?? "[]"); } catch { return []; } })()
    : [];
  const roomMessages = roomId?.startsWith("custom-")
    ? (customMessages[roomId] ?? [])
    : [...(roomsMessages.data ?? []), ...((customMessages[roomId ?? ""] ?? [])), ...roomBackup].filter((m, index, rows) => rows.findIndex((item) => item.id === m.id) === index);
  const createRoom = () => {
    if (!active) {
      openAuth();
      return;
    }
    if (!roomTitle.trim()) {
      toast.error("Poné un título para la sala o propuesta.");
      return;
    }
    const audienceAge = roomAudience === "all" ? null : roomAudience;
    const id = `custom-${Date.now()}`;
    const next = {
      id,
      name: roomTitle.trim(),
      description: roomSuggestion.trim() || roomTitle.trim(),
      age_group: audienceAge,
      owner_id: uid!,
      emoji: roomSuggestion.includes("camin")
        ? "🌿"
        : roomSuggestion.includes("Bicic")
          ? "🚲"
          : roomSuggestion.includes("Mate")
            ? "🧉"
            : roomSuggestion.includes("¿Dónde")
              ? "📍"
              : "💬",
    };
    const updated = [...customRooms, next];
    setCustomRooms(updated);
    localStorage.setItem("vosi-custom-rooms", JSON.stringify(updated));
    setCreateOpen(false);
    setRoomTitle("");
    setRoomSuggestion("");
    setRoomAudience("all");
    navigate({ search: { tab: "salas", room: id } });
    toast.success("Tu sala quedó creada.");
  };
  return (
    <>
      {roomsTab ? (
        <section className="chats-photo-banner h-auto min-h-[165px] py-5">
          <img
            src="https://images.unsplash.com/photo-1543269865-cbf427effbad?auto=format&fit=crop&w=1200&q=80"
            alt="Ronda de amigos compartiendo café"
          />
          <div className="chats-photo-copy">
            <span className="eyebrow"><MessagesSquare size={13} /> SIEMPRE HAY ALGUIEN</span>
            <h1>Hay una charla esperándote.</h1>
            <p>A tu ritmo, con tu gente. Encontrá un espacio donde sentirte bien.</p>
          </div>
        </section>
      ) : (
        <div className="page-heading">
          <span className="eyebrow"><MessagesSquare size={13} /> SIEMPRE HAY ALGUIEN</span>
          <h1>Hay una charla esperándote.</h1>
          <p>A tu ritmo, con tu gente. Encontrá un espacio donde sentirte bien.</p>
        </div>
      )}
      <div className="sub-tabs">
        <Link to="/chats" search={{ tab: "directos" }} className={!roomsTab ? "active" : ""}>
          <MessagesSquare size={17} />
          Mensajes Directos
        </Link>
        <Link to="/chats" search={{ tab: "salas" }} className={roomsTab ? "active" : ""}>
          <Users size={17} />
          Salas Grupales
        </Link>
      </div>
      {isConversation ? (
        <section className="conversation card">
          <header className="conversation-header">
            <button
              className="icon-button"
              aria-label="Volver a las conversaciones"
              onClick={() => navigate({ search: { tab: roomsTab ? "salas" : "directos" } })}
            >
              <ArrowLeft size={19} />
            </button>
            {roomsTab ? (
              <span className="room-emoji">{room?.emoji}</span>
            ) : (
              selectedPeer && <Avatar person={selectedPeer} />
            )}
            <div>
              <h3>{roomsTab ? room?.name : selectedPeer?.name}</h3>
              <p>
                {roomsTab
                  ? "Solo texto, emojis y enlaces de canciones"
                  : "Una conversación privada, entre ustedes"}
              </p>
            </div>
          </header>
          <div className="messages-area">
            {roomsTab && !roomId?.startsWith("custom-") && roomsMessages.isPending && (
              <p className="muted-copy">Cargando la charla…</p>
            )}
            {roomsTab &&
              roomMessages.map((m) => {
                const demoProfileId = "demo_profile_id" in m ? m.demo_profile_id : undefined;
                const author =
                  data.people.find((p) => p.id === demoProfileId) ??
                  data.profiles.find((p) => p.id === m.user_id) ??
                  profile;
                const mine = m.user_id === uid;
                const messageIdentity = getEffectiveUserIdentity(mine && profile
                  ? { ...profile, avatar: chatIdentity.avatar || profile.avatar }
                  : author ?? {});
                return (
                  <div className={`message-row ${mine ? "mine" : ""}`} key={m.id}>
                    {author && <EffectiveIdentityAvatar identity={messageIdentity} name={author.name} size={31} />}
                    <div className="message-bubble">
                      <strong>
                        {roomsTab && chatIdentity.nickname
                          ? (mine ? chatIdentity.nickname : author?.name ?? "Una amistad")
                          : mine
                            ? "Vos"
                            : (author?.name.split(" ")[0] ?? "Una amistad")}
                        {roomsTab && isFounder(mine ? uid : m.user_id ?? undefined) && <small className="founder-inline">🏅 Miembro Fundador</small>}
                        {demoProfileId && <small> · ejemplo</small>}
                      </strong>
                      <p>{m.body}</p>
                    </div>
                    <SafetyMenu
                      targetId={m.user_id ?? demoProfileId ?? "example"}
                      name="mensaje"
                      messageId={m.id}
                      deleteLabel="🗑️ Eliminar mensaje"
                      onDelete={mine ? () => deleteMessage.mutate({ id: m.id, kind: "room" }) : undefined}
                    />
                  </div>
                );
              })}
            {!roomsTab &&
              directMessages.map((m) => {
                const mine = m.sender_id === uid;
                const author = mine ? profile : data.profiles.find((person) => person.id === m.sender_id);
                const messageIdentity = getEffectiveUserIdentity(mine && profile
                  ? { ...profile, avatar: chatIdentity.avatar || profile.avatar }
                  : author ?? {});
                return (
                <div className={`message-row ${m.sender_id === uid ? "mine" : ""}`} key={m.id}>
                  {author && <EffectiveIdentityAvatar identity={messageIdentity} name={author.name} size={31} />}
                  <div className="message-bubble">
                    {m.body && <p>{m.body}</p>}
                    {m.photo_path && (
                      <SignedPhoto
                        photo={m.photo_path}
                        name="Foto compartida en privado"
                        width={240}
                        height={180}
                        bucket="chat-photos"
                        className="chat-photo"
                      />
                    )}
                  </div>
                  <SafetyMenu targetId={m.sender_id} name="mensaje" messageId={m.id} deleteLabel="🗑️ Eliminar mensaje" onDelete={mine ? () => deleteMessage.mutate({ id: m.id, kind: "direct" }) : undefined} />
                </div>
                );
              })}
            {!roomsTab && directMessages.length === 0 && (
              <div className="empty-state">
                <span>👋</span>
                <h3>Todo empieza con un hola</h3>
                <p>Presentate y dejá que la conversación fluya.</p>
              </div>
            )}
            <div ref={messageEnd} />
          </div>
          {!roomsTab && !photos.data && (
            <div className="chat-security">
              <LockKeyhole size={14} />
              Las fotos se habilitan cuando cada persona envía 5 mensajes de texto.
            </div>
          )}
          <form
            className="message-composer"
            onSubmit={(e) => {
              e.preventDefault();
              send.mutate();
            }}
          >
            <div className="emoji-picker-wrap">
              <button
                type="button"
                className="icon-button"
                aria-label="Abrir selector de emojis"
                onClick={() => setEmojiOpen((open) => !open)}
              >
                <Smile size={21} />
              </button>
              {emojiOpen && (
                <div className="emoji-picker" role="menu" aria-label="Emojis rápidos">
                  {[
                    "😀","😂","🥰","😍","😎","🤔","😅","😢","🙌","👏","🙏","🤝",
                    "❤️","🧡","💛","💚","💙","💜","✨","🔥","💯","🎉","🥂","🌹",
                    "☕","🧉","🎶","🎸","🚶‍♂️","🚴‍♀️","🍕","🍰","🌞","🌙","🐶","🐱","😊","👍","👋","💪","🎵","🫶"
                  ].map((emoji) => (
                    <button
                      type="button"
                      role="menuitem"
                      key={emoji}
                      onClick={() => {
                        setDraft((value) => value + ` ${emoji}`);
                        setEmojiOpen(false);
                      }}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {!roomsTab && (
              <>
                <button
                  type="button"
                  className="icon-button"
                  aria-label="Enviar foto privada"
                  disabled={!photos.data || upload.isPending}
                  onClick={() => photoInput.current?.click()}
                >
                  <ImagePlus size={21} />
                </button>
                <input
                  ref={photoInput}
                  type="file"
                  className="file-input"
                  accept="image/jpeg,image/png,image/webp"
                  aria-label="Seleccionar foto privada"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) upload.mutate(f);
                  }}
                />
              </>
            )}
            <input
              aria-label="Escribí tu mensaje"
              placeholder={roomsTab ? "Sumá tu voz a la charla…" : "Escribí un hola…"}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={2000}
              required
            />
            <button
              className="primary-button"
              aria-label="Enviar mensaje"
              disabled={!draft.trim() || send.isPending}
            >
              <Send size={18} />
            </button>
          </form>
        </section>
      ) : roomsTab ? (
        <>
          <div className="rooms-section-title">
            <div className="rooms-create-heading">
              <h2>Un espacio para cada charla</h2>
              <p>Salas generales · Para todas las edades</p>
              <p>7 salas permanentes disponibles para la comunidad.</p>
              <button
                className="primary-button create-room-button"
                onClick={() => (active ? setCreateOpen(true) : openAuth())}
              >
                <Plus size={17} />+ Crear sala o propuesta
              </button>
            </div>
          </div>
          <div className="rooms-grid">
            {allRooms
              .filter((r) => r.id.startsWith("custom-") || r.id.startsWith("fixed-"))
              .map((r) => (
                <div className="room-card card" key={r.id}>
                  <button
                    type="button"
                    className="room-card-open"
                    disabled={active && r.age_group !== null && r.age_group !== birthAgeGroup}
                    onClick={() =>
                      requireMember(() => navigate({ search: { tab: "salas", room: r.id } }))
                    }
                  >
                  <span className={`room-emoji emoji-${r.id}`}>{r.emoji}</span>
                  <h3>{r.name}</h3>
                  <p>{r.description}</p>
                  {r.age_group && active && r.age_group !== birthAgeGroup && (
                    <span className="room-members"><LockKeyhole size={14}/> Sala bloqueada por rango de edad</span>
                  )}
                  <span className="room-members">
                    <span className="live-dot" />
                    Sala abierta · +18
                  </span>
                  <span className="text-link">Entrar a la charla →</span>
                  </button>
                  {r.id.startsWith("custom-") && "owner_id" in r && r.owner_id === uid && (
                    <button
                      type="button"
                      className="room-delete-button"
                      onClick={() => {
                        const updated = customRooms.filter((room) => room.id !== r.id);
                        setCustomRooms(updated);
                        localStorage.setItem("vosi-custom-rooms", JSON.stringify(updated));
                        toast.success("Sala eliminada.");
                      }}
                    >
                      🗑️ Eliminar
                    </button>
                  )}
                </div>
              ))}
          </div>
          <div className="chat-security">
            <ShieldCheck size={17} />
            Nos cuidamos: las salas públicas no permiten fotos ni archivos.
          </div>
        </>
      ) : !active ? (
        <div className="empty-state card">
          <div className="dialog-icon">
            <MessagesSquare size={28} />
          </div>
          <h2>Una conversación, solo para ustedes.</h2>
          <p>Sumate gratis para iniciar chats privados y encontrar nuevas amistades.</p>
          <button className="primary-button" onClick={openAuth}>
            Crear mi cuenta gratis
          </button>
        </div>
      ) : (
        <div className="direct-list card">
          {peers.length ? (
            peers.map((id) => {
              const p = data.profiles.find((p) => p.id === id);
              return p ? (
                <Link
                  to="/chats"
                  search={{ tab: "directos", peer: id }}
                  className="direct-person"
                  key={id}
                >
                  <Avatar person={p} />
                  <div>
                    <strong>{p.name}</strong>
                    <p>Continuar la conversación</p>
                  </div>
                  <MessagesSquare size={19} />
                </Link>
              ) : null;
            })
          ) : (
            <div className="empty-state">
              <h3>Tus próximas charlas están por empezar</h3>
              <p>Encontrá una persona que comparta tus intereses en Explorar.</p>
              <Link className="primary-button" to="/explorar">
                Encontrar nuevas amistades
              </Link>
            </div>
          )}
        </div>
      )}
      {!active && roomsTab && (
        <div className="visitor-note">
          <LockKeyhole size={17} />
          <p>Para entrar a una sala necesitás registrarte. Es gratis y nos ayuda a cuidarnos.</p>
        </div>
      )}
      {createOpen && (
        <div className="modal-backdrop" role="presentation" onClick={() => setCreateOpen(false)}>
          <section
            className="auth-dialog create-room-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-room-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="icon-button close-dialog"
              aria-label="Cerrar"
              onClick={() => setCreateOpen(false)}
            >
              <X size={20} />
            </button>
            <div className="dialog-icon">
              <Plus size={28} />
            </div>
            <h2 id="create-room-title">Crear sala o propuesta</h2>
            <p>Proponé un plan y encontrá personas con ganas de sumarse.</p>
            <label>
              Título libre
              <input
                value={roomTitle}
                onChange={(event) => setRoomTitle(event.target.value)}
                placeholder="Ej. Caminata por el parque"
                maxLength={80}
              />
            </label>
            <label>
              Categoría o sugerencia rápida
              <select
                value={roomSuggestion}
                onChange={(event) => setRoomSuggestion(event.target.value)}
              >
                <option value="">Elegí una categoría</option>
                <option>¿Dónde salir hoy?</option>
                <option>Sale caminata</option>
                <option>Bicicleteada</option>
                <option>Mate y charla</option>
                <option>Música y recuerdos</option>
              </select>
            </label>
            <fieldset className="room-audience">
              <legend>¿Para quién es?</legend>
              <label>
                <input
                  type="radio"
                  name="room-audience"
                  checked={roomAudience === "all"}
                  onChange={() => setRoomAudience("all")}
                />
                Todas las edades (+18)
              </label>
              <label>
                <input
                  type="radio"
                  name="room-audience"
                  checked={roomAudience === "young"}
                  onChange={() => setRoomAudience("young")}
                />
                18 a 35 años
              </label>
              <label>
                <input
                  type="radio"
                  name="room-audience"
                  checked={roomAudience === "middle"}
                  onChange={() => setRoomAudience("middle")}
                />
                36 a 50 años
              </label>
              <label>
                <input
                  type="radio"
                  name="room-audience"
                  checked={roomAudience === "senior"}
                  onChange={() => setRoomAudience("senior")}
                />
                50 años en adelante
              </label>
            </fieldset>
            <button className="primary-button full" onClick={createRoom}>
              <Plus size={17} />
              Crear sala
            </button>
          </section>
        </div>
      )}
    </>
  );
}
