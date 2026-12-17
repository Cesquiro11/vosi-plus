import { useEffect, useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  House,
  Compass,
  MessagesSquare,
  MapPin,
  ArrowUpRight,
  Heart,
  ShieldCheck,
  ChevronRight,
  Sparkles,
  LogOut,
  UserRound,
  Store,
} from "lucide-react";
import { communityOptions, imageUrl } from "@/lib/heylo-data";
import { useSession } from "./session";
import { Radio } from "./radio";
import { EffectiveIdentityAvatar, GuidelinesDialog, inspirationalQuotes } from "./common";
import { getChatIdentity, isFounder } from "@/lib/chat-identity";
import { getEffectiveUserIdentity } from "@/lib/heylo.functions";
const nav = [
  { to: "/" as const, label: "Muro", subtitle: "Historias que nos conectan", icon: House },
  {
    to: "/explorar" as const,
    label: "Explorar",
    subtitle: "Encontrá nuevas amistades",
    icon: Compass,
  },
  {
    to: "/chats" as const,
    label: "Chats y Salas",
    subtitle: "Siempre hay alguien",
    icon: MessagesSquare,
  },
  {
    to: "/encuentros" as const,
    label: "Encuentros y Perfil",
    subtitle: "Conectá, también en persona",
    icon: MapPin,
  },
];
export function Shell({ children }: { children: ReactNode }) {
  const { data } = useSuspenseQuery(communityOptions);
  const { session, profile, active, openAuth, signOut, ready } = useSession();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const routeSearch = useRouterState({ select: (s) => s.location.search }) as { section?: string };
  const [pautas, setPautas] = useState(false);
  const venue = data.venues[0];
  const chatIdentity = getChatIdentity(session?.user.id);
  const [liveProfilePhoto,setLiveProfilePhoto]=useState<string|null>(profile?.photo ?? null);
  const [quoteIndex,setQuoteIndex]=useState(0);
  const [,setIdentityRevision]=useState(0);
  const quote=inspirationalQuotes[quoteIndex]!;
  useEffect(()=>{
    setQuoteIndex(Math.floor(Math.random()*inspirationalQuotes.length));
  },[]);
  useEffect(()=>{
    setLiveProfilePhoto((session?.user.user_metadata as {photo_url?:string})?.photo_url ?? profile?.photo ?? null);
  },[session?.user.id,session?.user.user_metadata,profile?.photo]);
  useEffect(()=>{
    const update=(event:Event)=>{
      const detail=(event as CustomEvent<{userId:string;photo:string}>).detail;
      if(detail.userId===session?.user.id)setLiveProfilePhoto(detail.photo);
    };
    window.addEventListener("vosi-profile-photo-updated",update);
    const refreshIdentity=()=>setIdentityRevision((value)=>value+1);
    window.addEventListener("vosi-profile-updated",refreshIdentity);
    return()=>{
      window.removeEventListener("vosi-profile-photo-updated",update);
      window.removeEventListener("vosi-profile-updated",refreshIdentity);
    };
  },[session?.user.id]);
  const effectiveIdentity=profile?getEffectiveUserIdentity({
    ...profile,
    avatar:chatIdentity.avatar || profile.avatar,
    photo_url:liveProfilePhoto ?? profile.photo,
  }):null;
  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="wordmark" aria-label="Vosi+, inicio">
            <span className="brand-logo-crop" aria-hidden="true">
              <img src="/logo-vosi.png" alt="" />
            </span>
            <span className="brand-name">
              Vosi<span>+</span>
            </span>
          </Link>
          <span className="brand-tagline">Buenas charlas. Nuevas conexiones.</span>
          <Radio />
          <div className="topbar-account">
            {active && profile ? (
              <Link className="topbar-profile-link flex items-center gap-2.5 shrink-0" to="/encuentros" search={{ section: "perfil" }}>
                <EffectiveIdentityAvatar identity={effectiveIdentity} name={profile.name} size={32} className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center overflow-hidden" />
                <span className="topbar-profile-name">
                  {chatIdentity.nickname || profile.name}
                  {isFounder(session?.user.id) && <small>🏅 Miembro Fundador</small>}
                </span>
              </Link>
            ) : (
              <button className="secondary-button" onClick={openAuth}>
                Ingresar <ArrowUpRight size={15} />
              </button>
            )}
          </div>
        </div>
      </header>
      <div className="app-grid">
        <aside className="left-sidebar">
          <div className="welcome-mini">
            <span className="wave">👋</span>
            <div>
              <strong>
                {active ? `¡Hola, ${profile?.name.split(" ")[0]}!` : "¡Qué bueno que estés acá!"}
              </strong>
              {active && isFounder(session?.user.id) && (
                <small className="founder-inline">🏅 Miembro Fundador</small>
              )}
              <p>
                {active
                  ? "Este es tu lugar para conectar."
                  : "Sentite parte, desde el primer hola."}
              </p>
            </div>
          </div>
          <nav aria-label="Navegación principal" className="desktop-nav">
            {nav.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`nav-item ${pathname === item.to ? "selected" : ""}`}
              >
                <item.icon size={21} />
                <span>
                  <strong>{item.label}</strong>
                  <small>{item.subtitle}</small>
                </span>
                {pathname === item.to && <span className="nav-dot" />}
              </Link>
            ))}
          </nav>
          <div className="sidebar-join">
            <span className="tiny-hearts">♡ ♡</span>
            <h3>
              Hay un mundo de personas
              <br />
              por conocer.
            </h3>
            <p>
              {active
                ? "Una conversación puede ser el comienzo de algo lindo."
                : "Sumate a una comunidad donde cada historia importa. La tuya también."}
            </p>
            <button
              className="primary-button full"
              onClick={
                active
                  ? () => {
                      window.location.href = "/explorar";
                    }
                  : openAuth
              }
            >
              {active ? "Encontrar amistades" : "Crear mi cuenta gratis"}
              <ArrowUpRight size={16} />
            </button>
            <small>
              <ShieldCheck size={12} /> Para mayores de 18 años
            </small>
          </div>
          <div className="sidebar-bottom">
            <button className="text-button" onClick={() => setPautas(true)}>
              <ShieldCheck size={15} />
              Pautas de convivencia
            </button>
            <Link className="text-button merchant-sidebar-link" to="/comercios">
              <Store size={15} />
              ¿Tenés un comercio? Sumá tu local
            </Link>
            <p>Hecho para conectar, con respeto.</p>
            <small>
              © {new Date().getFullYear()} Vosi+ <span>·</span> 100% gratis
            </small>
            {session && (
              <button className="text-button logout-button" onClick={signOut}>
                <LogOut size={14} />
                Cerrar sesión
              </button>
            )}
          </div>
        </aside>
        <main className="main-content" data-testid={ready ? "heylo-ready" : "heylo-loading"}>
          {children}
        </main>
        <aside className="right-sidebar">
          <div className="daily-card">
            <span className="eyebrow">
              <Sparkles size={14} /> UN RESPIRO PARA TU DÍA
            </span>
            <span className="quote-mark">“</span>
            <blockquote>{quote.text}</blockquote>
            <div className="quote-line" />
            <small className="quote-author">{quote.author}</small>
            <p>
              Y acá, siempre hay alguien. <Heart size={12} />
            </p>
          </div>
          <section className="side-section">
            <div className="side-heading">
              <h3>Una charla te espera</h3>
              <span className="live-dot" />
            </div>
            <p>Encontrá tu lugar en nuestras salas.</p>
            {data.rooms
              .filter((r) => r.age_group === null)
              .slice(0, 3)
              .map((room) => (
                <Link
                  to="/chats"
                  search={{ tab: "salas", room: room.id }}
                  className="mini-room"
                  key={room.id}
                >
                  <span className={`room-emoji emoji-${room.id}`}>{room.emoji}</span>
                  <span>
                    <strong>{room.name}</strong>
                    <small>Sala abierta · +18</small>
                  </span>
                  <ChevronRight size={15} />
                </Link>
              ))}
            <Link to="/chats" search={{ tab: "salas" }} className="text-link">
              Ver todas las salas
              <ArrowUpRight size={14} />
            </Link>
          </section>
          {venue && (
            <section className="local-card">
              <div className="local-image">
                <img
                  src={imageUrl(venue.image)}
                  alt={venue.name}
                  width={300}
                  height={200}
                  loading="lazy"
                />
                <span>ESPACIO PATROCINADO</span>
              </div>
              <div className="local-body">
                <span className="eyebrow">
                  <MapPin size={12} /> PUNTOS DE ENCUENTRO
                </span>
                <h3>{venue.name}</h3>
                <p>
                  Un café, una charla y un lugar
                  <br />
                  para encontrarse.
                </p>
                <div className="discount-badge">{venue.discount} con Vosi+</div>
                <Link to="/encuentros" className="text-link">
                  Conocer este lugar
                  <ArrowUpRight size={14} />
                </Link>
              </div>
            </section>
          )}
          <div className="safe-community">
            <span>
              <ShieldCheck size={22} />
            </span>
            <div>
              <strong>Una comunidad que se cuida</strong>
              <p>
                Respeto, empatía y buenas intenciones.
                <br />
                Así nos gusta conectar.
              </p>
              <button className="text-link" onClick={() => setPautas(true)}>
                Conocé nuestras pautas
                <ArrowUpRight size={12} />
              </button>
            </div>
          </div>
        </aside>
      </div>
      <nav aria-label="Navegación móvil" className="bottom-nav">
        {nav.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className={
              pathname === item.to && !(item.to === "/encuentros" && routeSearch.section === "perfil")
                ? "selected"
                : ""
            }
          >
            <item.icon size={22} />
            <span>{item.label === "Encuentros y Perfil" ? "Encuentros" : item.label}</span>
          </Link>
        ))}
        {active && profile ? (
          <Link
            to="/encuentros"
            search={{ section: "perfil" }}
            className={pathname === "/encuentros" && routeSearch.section === "perfil" ? "selected" : ""}
          >
            <EffectiveIdentityAvatar identity={effectiveIdentity} name={profile.name} size={24} />
            <span>Mi Perfil</span>
          </Link>
        ) : (
          <button type="button" onClick={openAuth}>
            <UserRound size={22} />
            <span>Ingresar</span>
          </button>
        )}
      </nav>
      {pautas && <GuidelinesDialog onClose={() => setPautas(false)} />}
    </>
  );
}
