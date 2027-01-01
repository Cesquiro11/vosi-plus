import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import {
  Heart,
  MessageCircle,
  ImagePlus,
  Smile,
  Send,
  SlidersHorizontal,
  ArrowUpRight,
  Sparkles,
  ShieldCheck,
  Bookmark,
  Share2,
} from "lucide-react";
import { toast } from "sonner";
import { communityOptions, imageUrl, pageHead, type Community } from "@/lib/heylo-data";
import { sponsoredAfter } from "@/lib/heylo-rules";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/components/heylo/session";
import { Avatar, EffectiveIdentityAvatar, Verified, SafetyMenu, PageError, SignedPhoto } from "@/components/heylo/common";
import { getChatIdentity, isFounder, shareVosi } from "@/lib/chat-identity";
import { getEffectiveUserIdentity } from "@/lib/heylo.functions";
const friendsPhoto =
  "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=1200&q=88";

export const Route = createFileRoute("/")({
  validateSearch: z.object({ tag: z.string().optional(), sort: z.string().optional() }),
  loader: ({ context }) => context.queryClient.ensureQueryData(communityOptions),
  head: () =>
    pageHead(
      "Un lugar para conectar",
      "Compartí · Conectá · Viví. Descubrí historias reales, charlá sin límites y conocé personas que te harán vivir momentos inolvidables. Comunidad 100% gratuita (+18).",
    ),
  component: Feed,
  errorComponent: PageError,
  notFoundComponent: PageError,
});
function Feed() {
  const { data } = useSuspenseQuery(communityOptions);
  const { tag, sort } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { active, profile, openAuth, session, requireMember, signOut } = useSession();
  const chatIdentity = getChatIdentity(session?.user.id);
  const [liveProfilePhoto,setLiveProfilePhoto]=useState<string|null>(
    (session?.user.user_metadata as {photo_url?:string})?.photo_url ?? profile?.photo ?? null
  );
  const effectiveIdentity = profile ? getEffectiveUserIdentity({
    ...profile,
    avatar: chatIdentity.avatar || profile.avatar,
    photo_url: liveProfilePhoto ?? profile.photo,
  }) : null;
  useEffect(()=>{
    setLiveProfilePhoto((session?.user.user_metadata as {photo_url?:string})?.photo_url ?? profile?.photo ?? null);
  },[session?.user.id,session?.user.user_metadata,profile?.photo]);
  useEffect(()=>{
    const update=(event:Event)=>{
      const detail=(event as CustomEvent<{userId:string;photo:string}>).detail;
      if(detail.userId===session?.user.id)setLiveProfilePhoto(detail.photo);
    };
    window.addEventListener("vosi-profile-photo-updated",update);
    return()=>window.removeEventListener("vosi-profile-photo-updated",update);
  },[session?.user.id]);
  useEffect(()=>{
    const refresh=()=>{
      setLiveProfilePhoto((session?.user.user_metadata as {photo_url?:string})?.photo_url ?? profile?.photo ?? null);
    };
    window.addEventListener("vosi-profile-updated",refresh);
    return()=>window.removeEventListener("vosi-profile-updated",refresh);
  },[session?.user.id,session?.user.user_metadata,profile?.photo]);
  const [draft, setDraft] = useState("");
  const [draftTag, setDraftTag] = useState("Charla");
  const [emojiOpen, setEmojiOpen] = useState(false);
  useEffect(() => {
    if (tag === "Frases Célebres") setDraftTag("Frase Célebre / Positiva");
  }, [tag]);
  const [storyPhoto, setStoryPhoto] = useState<File | null>(null);
  const [storyPreview, setStoryPreview] = useState<string | null>(null);
  const storyPhotoInput = useRef<HTMLInputElement>(null);
  const [featuredMerchants, setFeaturedMerchants] = useState<any[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      return JSON.parse(localStorage.getItem("vosi-merchants") ?? "[]");
    } catch {
      return [];
    }
  });
  useEffect(() => {
    const sync = () => {
      try {
        setFeaturedMerchants(JSON.parse(localStorage.getItem("vosi-merchants") ?? "[]"));
      } catch {
        setFeaturedMerchants([]);
      }
    };
    window.addEventListener("storage", sync);
    window.addEventListener("vosi-merchants-updated", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("vosi-merchants-updated", sync);
    };
  }, []);
  const qc = useQueryClient();
  const post = useMutation({
    mutationFn: async () => {
      let image: string | null = null;
      if (storyPhoto) {
        if (storyPhoto.size > 5 * 1024 * 1024) throw new Error("La imagen supera 5 MB.");
        const path = `${session!.user.id}/${crypto.randomUUID()}`;
        const { error: uploadError } = await supabase.storage
          .from("avatars")
          .upload(path, storyPhoto, { contentType: storyPhoto.type });
        if (uploadError) throw uploadError;
        image = path;
      }
      const { error } = await supabase
        .from("stories")
        .insert({ user_id: session!.user.id, body: draft.trim(), tag: draftTag, image });
      if (error) throw error;
    },
    onSuccess: () => {
      setDraft("");
      setStoryPhoto(null);
      setStoryPreview(null);
      qc.invalidateQueries({ queryKey: ["community"] });
      toast.success("Tu historia ya es parte del muro.");
    },
    onError: () => toast.error("No se pudo publicar tu historia. Intentá de nuevo."),
  });
  let stories = data.stories.filter((s) => {
    if (!tag || tag === "Todos" || tag === "Muro") return true;
    if (tag === "Frases Célebres") return s.tag === "Frase Célebre / Positiva";
    return s.tag === tag;
  });
  if (sort === "popular") stories = [...stories].sort((a, b) => b.demo_likes - a.demo_likes);
  return (
    <>
      {active && profile && (
        <div className="mobile-welcome-card md:hidden flex flex-wrap items-center justify-between gap-4 w-full px-4">
          <EffectiveIdentityAvatar identity={effectiveIdentity} name={profile.name} size={36} />
          <strong>¡Hola, {chatIdentity.nickname || profile.name}! {isFounder(session?.user.id) ? "🏅 Miembro Fundador" : ""}</strong>
          <button type="button" onClick={signOut}>Cerrar sesión</button>
        </div>
      )}
      <section className="welcome-banner">
        <div className="banner-copy">
          <span className="eyebrow">
            <span className="small-heart">♡</span> UN LUGAR PARA SER VOS
          </span>
          <h1>
            Buenas charlas.
            <br />
            <span>Nuevas conexiones.</span>
          </h1>
          <p>
            Compartí tu historia, encontrá tu gente
            <br />y sentite un poquito más acompañado.
          </p>
          <div className="banner-foot">
            <span className="stacked-avatars">
              {data.people.slice(0, 3).map((p) => (
                <Avatar key={p.id} person={p} size={25} />
              ))}
            </span>
                      <span>
            Las mejores cosas empiezan con un <strong>hola.</strong>
          </span>
        </div>
        {!active && (
          <div className="mt-4">
            <button
              type="button"
              onClick={openAuth}
              className="primary-button px-5 py-3 text-sm font-semibold shadow-md"
            >
              Crear cuenta gratis · Miembro Fundador 🏅
            </button>
          </div>
        )}
      </div>

          className="banner-art"
          src={friendsPhoto}
          alt="Tres amigos compartiendo una charla"
          width={1536}
          height={1024}
          fetchPriority="high"
        />
      </section>
      <div className="feed-title">
        <div>
          <h2>
            Historias que nos conectan <span>☀️</span>
          </h2>
          <p>Un poquito de tu mundo. Un poquito del de los demás.</p>
        </div>
      </div>
      <div className="feed-title-actions">
          <button
            type="button"
            className="secondary-button invite-button w-full sm:w-auto px-4 py-2.5 text-xs sm:text-sm"
            onClick={async () => {
              try {
                await shareVosi();
                toast.success("El enlace de Vosi+ está listo para compartir.");
              } catch {
                toast.error("No pudimos abrir el menú para compartir.");
              }
            }}
          >
            <Share2 size={15} /> Invitá a tus amigos · Hacé crecer nuestra comunidad
          </button>
          <span className="community-label">
            <span className="live-dot" /> COMUNIDAD ABIERTA
          </span>
      </div>
      <section className="composer card">
        <div className="composer-top">
          <EffectiveIdentityAvatar identity={effectiveIdentity} name={profile?.name ?? "Vos"} size={42} />
          <textarea
            aria-label="Compartí tu historia"
            placeholder="¿Qué te gustaría compartir hoy?"
            readOnly={!active}
            value={draft}
            onClick={() => {
              if (!active) openAuth();
            }}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={3000}
          />
        </div>
        <div className="composer-bottom relative">
          <div className="composer-controls">
            <span className="composer-hint">
              <Heart size={15} /> Tu historia puede hacerle bien a alguien.
            </span>
            <div className="composer-actions">
            <button
              className="icon-button"
              aria-label="Agregar una foto real a la historia"
              onClick={() => requireMember(() => storyPhotoInput.current?.click())}
            >
              <ImagePlus size={19} />
            </button>
            <input
              ref={storyPhotoInput}
              type="file"
              className="file-input"
              accept="image/*"
              aria-label="Seleccionar foto real para la publicación"
              onChange={(e) => {
                const selected = e.target.files?.[0];
                if (!selected) return;
                setStoryPhoto(selected);
                setStoryPreview(URL.createObjectURL(selected));
              }}
            />
            <button
              className="icon-button"
              aria-label="Agregar un emoji"
              onClick={() => requireMember(() => setEmojiOpen((open) => !open))}
            >
              <Smile size={19} />
            </button>
            {active && (
              <select
                aria-label="Etiqueta de tu historia"
                value={draftTag}
                onChange={(e) => setDraftTag(e.target.value)}
              >
                <option value="Charla">Charla</option>
                <option value="Frase Célebre / Positiva">Frases Célebres</option>
              </select>
            )}
            <button
              className="primary-button publish-button"
              disabled={active && (!draft.trim() || post.isPending)}
              onClick={() => requireMember(() => post.mutate())}
            >
              <Send size={14} />
              Publicar
            </button>
            </div>
          </div>
          {emojiOpen && (
            <div className="wall-emoji-picker mt-2 p-3 rounded-xl border bg-background shadow-sm grid grid-cols-6 sm:grid-cols-8 gap-2 w-full" role="menu" aria-label="Elegir emoji">
              {["😀","😂","🥰","😍","😎","🤔","😅","😢","🙌","👏","🙏","🤝","❤️","💛","💚","💙","💜","✨","🔥","💯","🎉","☕","🌞","🫶"].map((emoji)=>(
                <button type="button" role="menuitem" key={emoji} onClick={()=>{setDraft((value)=>value+` ${emoji}`);setEmojiOpen(false);}}>{emoji}</button>
              ))}
            </div>
          )}
        </div>
        {storyPreview && (
          <div className="story-photo-preview">
            <img src={storyPreview} alt="Vista previa de la foto de tu publicación" />
            <button type="button" className="icon-button" aria-label="Quitar foto" onClick={() => { setStoryPhoto(null); setStoryPreview(null); }}>×</button>
          </div>
        )}
      </section>
      <div className="feed-controls">
        <div className="filter-chips" role="group" aria-label="Filtrar historias">
          <Link
            to="/"
            search={(prev) => ({ ...prev, tag: undefined })}
            className={`filter-chip ${!tag || tag === "Muro" ? "active" : ""}`}
          >
            <Sparkles size={13} /> Muro
          </Link>
          <Link
            to="/"
            search={(prev) => ({ ...prev, tag: "Frases Célebres" })}
            className={`filter-chip ${tag === "Frases Célebres" ? "active" : ""}`}
          >
            Frases Célebres
          </Link>
        </div>
        <div className="feed-sort">
          <span>{stories.length} historias para descubrir</span>
          <label>
            <SlidersHorizontal size={13} />
            <select
              aria-label="Ordenar historias"
              value={sort ?? "recientes"}
              onChange={(e) => navigate({ search: (prev) => ({ ...prev, sort: e.target.value }) })}
            >
              <option value="recientes">Más recientes</option>
              <option value="popular">Más populares</option>
            </select>
          </label>
        </div>
      </div>
      {featuredMerchants
        .filter((merchant) => merchant.status === "activo" && merchant.plan === "Destacado en Muro")
        .slice(0, 2)
        .map((merchant) => (
          <Link
            className="feed-sponsor card wall-merchant-feature"
            to="/encuentros"
            key={merchant.id}
          >
            {merchant.image && <img src={merchant.image} alt={merchant.name} />}
            <div>
              <span className="eyebrow">PLAN DESTACADO · PUNTO DE ENCUENTRO</span>
              <h3>{merchant.name}</h3>
              <p>
                {merchant.discount} · {merchant.city}
              </p>
            </div>
            <ArrowUpRight size={22} />
          </Link>
        ))}
      <div className="stories-list">
        {stories.map((story, i) => (
          <div key={story.id}>
            <StoryCard story={story} data={data} />
            {sponsoredAfter(i) && (
              <Link className="feed-sponsor card" to="/encuentros">
                <div>
                  <span className="eyebrow">ESPACIO PATROCINADO · COMERCIO DE EJEMPLO</span>
                  <h3>Las buenas charlas también se comparten con café. ☕</h3>
                  <p>Descubrí El Rincón Café y tu 15% de descuento.</p>
                </div>
                <ArrowUpRight size={22} />
              </Link>
            )}
          </div>
        ))}
        {stories.length === 0 && (
          <div className="empty-state">
            <h3>Todavía no hay historias por acá</h3>
            <p>Podés ser la primera persona en compartir una.</p>
          </div>
        )}
      </div>
      <div className="feed-end">
        <Heart size={16} />
        <p>Cada historia es una oportunidad para conectar.</p>
        <small>Comunidad activa de Vosi+.</small>
      </div>
    </>
  );
}
function StoryCard({ story, data }: { story: Community["stories"][number]; data: Community }) {
  const { session, profile, requireMember } = useSession();
  const qc = useQueryClient();
  const chatIdentity = getChatIdentity(session?.user.id);
  const foundProfile = data.profiles.find((p) => p.id === story.user_id) as
    | (typeof data.profiles[number] & { full_name?: string; nick?: string; avatar_url?: string; photo_url?: string })
    | undefined;
  const author = data.people.find((p) => p.id === story.demo_profile_id) ??
    (foundProfile ? {
      ...foundProfile,
      name: foundProfile.full_name?.trim() || foundProfile.nick?.trim() || foundProfile.name,
      photo: foundProfile.photo_url || foundProfile.avatar_url || foundProfile.photo,
    } : story.user_id === session?.user.id && profile ? profile : null) ?? {
      id: story.user_id ?? "example",
      name: "Usuario de Vosi+",
      photo: null,
      city: "",
      verified: false,
    };
  const authorIdentity = getEffectiveUserIdentity(foundProfile
    ? {
        ...foundProfile,
        avatar: foundProfile.id === session?.user.id ? chatIdentity.avatar || profile?.avatar || foundProfile.avatar_url : foundProfile.avatar_url,
        photo_url: foundProfile.id === session?.user.id ? profile?.photo ?? foundProfile.photo_url : foundProfile.photo_url,
      }
    : author);
  const [expanded, setExpanded] = useState(false);
  const [comment, setComment] = useState("");
  const reactions = useQuery({
    queryKey: ["reactions", story.id, session?.user.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reactions")
        .select("user_id")
        .eq("story_id", story.id)
        .limit(1000);
      if (error) throw error;
      return data;
    },
  });
  const liked = reactions.data?.some((r) => r.user_id === session?.user.id) ?? false;
  const comments = useQuery({
    queryKey: ["comments", story.id],
    enabled: expanded,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("comments")
        .select("*")
        .eq("story_id", story.id)
        .order("created_at")
        .limit(100);
      if (error) throw error;
      return data;
    },
  });
  const like = useMutation({
    mutationFn: async () => {
      const result = liked
        ? await supabase
            .from("reactions")
            .delete()
            .eq("story_id", story.id)
            .eq("user_id", session!.user.id)
        : await supabase
            .from("reactions")
            .insert({ story_id: story.id, user_id: session!.user.id });
      if (result.error) throw result.error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["reactions", story.id] }),
    onError: () => toast.error("No pudimos guardar tu reacción."),
  });
  const reply = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("comments")
        .insert({ story_id: story.id, user_id: session!.user.id, body: comment.trim() });
      if (error) throw error;
    },
    onSuccess: () => {
      setComment("");
      qc.invalidateQueries({ queryKey: ["comments", story.id] });
      toast.success("Comentario compartido.");
    },
    onError: () => toast.error("No pudimos enviar el comentario."),
  });
  const removeStory = useMutation({
    mutationFn: async () => {
      if (!session?.user.id || story.user_id !== session.user.id) throw new Error("Solo el autor puede eliminar esta publicación.");
      const { error } = await supabase.from("stories").delete().eq("id", story.id).eq("user_id", session.user.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["community"] });
      toast.success("Publicación eliminada.");
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "No se pudo eliminar la publicación."),
  });
  return (
    <article className={`story-card card ${story.tag === "Frase Célebre / Positiva" ? "celebrated-quote-card" : ""}`}>
      {story.tag === "Frase Célebre / Positiva" && <span className="quote-mark" aria-hidden="true">“</span>}
            <header className="story-header" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px" }}>
        
        <div className="author-info">
          <strong className="flex flex-wrap items-center gap-1.5">
            {author.name}
            {author.verified && <Verified />}
            {isFounder(story.user_id ?? undefined) && <span className="founder-badge">🏅 Miembro Fundador</span>}
          </strong>
          <span>
            {author.city || "Vosi+"} <b>·</b>{" "}
            {story.demo_profile_id ? "Hace " + (data.stories.indexOf(story) + 2) + " h" : "Recién"}
          </span>
        </div>
        <SafetyMenu
          targetId={author.id}
          name={author.name}
          onDelete={session?.user.id && story.user_id === session.user.id ? () => removeStory.mutate() : undefined}
        />
      </header>
      <span
        className={`story-tag tag-${story.tag === "Vivencias" ? "life" : story.tag === "Palabras de aliento" ? "encouragement" : "chat"}`}
        style={{ position: "static", display: "inline-flex", width: "fit-content", marginBottom: "8px" }}
      >
        {story.tag === "Vivencias"
          ? "🌱"
          : story.tag === "Palabras de aliento"
            ? "☀️"
            : story.tag === "Charla"
              ? "☕"
              : "🌿"}{" "}
        {story.tag}
      </span>
      <p className="story-body">{story.body}</p>
      {story.image && (
        <SignedPhoto
          photo={story.image}
          name={story.image === "coffee" ? "Un café para disfrutar una pausa" : "Foto compartida en el muro"}
          width={700}
          height={320}
          bucket="avatars"
          className="w-full max-h-[500px] object-contain rounded-xl bg-black/5"
        />
      )}
      <footer className="story-footer">
        <button
          className={`story-action ${liked ? "liked" : ""}`}
          aria-label={`Me gusta la historia de ${author.name}`}
          aria-pressed={liked}
          onClick={() => requireMember(() => like.mutate())}
          disabled={like.isPending}
        >
          <Heart size={18} fill={liked ? "currentColor" : "none"} />
          <span>{story.demo_likes + (reactions.data?.length ?? 0)}</span>
          <span className="action-label">Me gusta</span>
        </button>
        <button
          className="story-action"
          onClick={() => requireMember(() => setExpanded(!expanded))}
        >
          <MessageCircle size={18} />
          <span>{story.demo_comments + (comments.data?.length ?? 0)}</span>
          <span className="action-label">Comentarios</span>
        </button>
        <span className="story-footer-spacer" />
        <span className="story-gentle">
          Conectemos con respeto <Heart size={12} />
        </span>
      </footer>
      {expanded && (
        <div className="comments-panel">
          {comments.data?.map((c) => (
            <div className="comment-row" key={c.id}>
              <p>
                <strong>
                  {data.profiles.find((p) => p.id === c.user_id)?.name ?? "Una amistad"}:{" "}
                </strong>
                {c.body}
              </p>
              <SafetyMenu targetId={c.user_id} name="comentario" messageId={c.id} />
            </div>
          ))}
          {comments.data?.length === 0 && (
            <p className="muted-copy">Sé la primera persona en comentar.</p>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              requireMember(() => reply.mutate());
            }}
          >
            <input
              aria-label="Tu comentario"
              placeholder="Sumá una palabra amable…"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              required
              maxLength={1000}
            />
            <button className="primary-button" disabled={reply.isPending || !comment.trim()}>
              <Send size={16} />
            </button>
          </form>
        </div>
      )}
    </article>
  );
}
