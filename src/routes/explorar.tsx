import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod";
import {
  Search,
  MapPin,
  MessageCircle,
  SlidersHorizontal,
  X,
  Heart,
  LockKeyhole,
} from "lucide-react";
import {
  argentinaLocations,
  communityOptions,
  imageUrl,
  pageHead,
  type Person,
} from "@/lib/heylo-data";
import { intentions } from "@/lib/heylo-rules";
import { useSession } from "@/components/heylo/session";
import { PageError, SafetyMenu, Verified, SignedPhoto } from "@/components/heylo/common";
export const Route = createFileRoute("/explorar")({
  validateSearch: z.object({
    province: z.string().optional(),
    city: z.string().optional(),
    intention: z.string().optional(),
    min: z.number().optional(),
    max: z.number().optional(),
    q: z.string().optional(),
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(communityOptions),
  head: () =>
    pageHead(
      "Explorar",
      "Encontrá personas para charlar, hacer amigos y compartir salidas. Conectá con gente de tu ciudad.",
    ),
  component: Explore,
  errorComponent: PageError,
  notFoundComponent: PageError,
});
function Explore() {
  const { data } = useSuspenseQuery(communityOptions);
  const filters = Route.useSearch();
  const navigate = Route.useNavigate();
  const { active, openAuth, requireMember } = useSession();
  const [selected, setSelected] = useState<Person | null>(null);
  const people = [...data.people, ...data.profiles];
  const provinceCities = filters.province ? (argentinaLocations[filters.province] ?? []) : [];
  const cityProvince = (city: string) =>
    Object.entries(argentinaLocations).find(([, cities]) => cities.includes(city))?.[0];
  const list = people.filter(
    (p) =>
      (!filters.city || p.city === filters.city) &&
      (!filters.province || cityProvince(p.city) === filters.province) &&
      (!filters.intention || p.intention === filters.intention) &&
      (p.age ?? 18) >= (filters.min ?? 18) &&
      (p.age ?? 18) <= (filters.max ?? 99) &&
      (!filters.q || p.name.toLowerCase().includes(filters.q.toLowerCase())),
  );
  const cities = filters.province
    ? provinceCities
    : [...new Set(people.map((p) => p.city).filter(Boolean))];
  return (
    <>
      <section className="explore-photo-banner">
        <img
          src="https://images.unsplash.com/photo-1511632765486-a01980e01a18?w=1200&q=80"
          alt="Personas sonriendo y conversando en un café al aire libre"
        />
        <div>
          <span className="eyebrow">
            <Heart size={13} /> TU GENTE ESTÁ POR ACÁ
          </span>
          <h1>Un hola puede cambiar tu día.</h1>
          <p>Personas reales, intereses compartidos y nuevas historias por empezar.</p>
        </div>
      </section>
      {!active && (
        <div className="visitor-note">
          <LockKeyhole size={18} />
          <p>
            Estás explorando como visitante.{" "}
            <button onClick={openAuth}>Creá tu cuenta gratis</button> para ver las fotos y
            conversar.
          </p>
        </div>
      )}
      <div className="explore-filters card">
        <label className="search-field">
          <Search size={17} />
          <input
            aria-label="Buscar personas"
            placeholder="Encontrá a tu próxima amistad…"
            value={filters.q ?? ""}
            onChange={(e) =>
              navigate({ search: (prev) => ({ ...prev, q: e.target.value || undefined }) })
            }
          />
        </label>
        <div className="filters-row">
          <label>
            Provincia
            <select
              aria-label="Filtrar por provincia"
              value={filters.province ?? ""}
              onChange={(e) =>
                navigate({
                  search: (prev) => ({
                    ...prev,
                    province: e.target.value || undefined,
                    city: undefined,
                  }),
                })
              }
            >
              <option value="">Todas las provincias</option>
              {Object.keys(argentinaLocations).map((province) => (
                <option key={province}>{province}</option>
              ))}
            </select>
          </label>
          <label>
            Ciudad
            <select
              aria-label="Filtrar por ciudad"
              value={filters.city ?? ""}
              onChange={(e) =>
                navigate({ search: (prev) => ({ ...prev, city: e.target.value || undefined }) })
              }
            >
              <option value="">Todas las ciudades</option>
              {cities.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            Intención
            <select
              aria-label="Filtrar por intención"
              value={filters.intention ?? ""}
              onChange={(e) =>
                navigate({
                  search: (prev) => ({ ...prev, intention: e.target.value || undefined }),
                })
              }
            >
              <option value="">Todas las intenciones</option>
              {intentions.map((i) => (
                <option key={i}>{i}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="age-filters">
          <SlidersHorizontal size={15} />
          <span>Edad</span>
          <input
            aria-label="Edad mínima"
            type="number"
            min="18"
            max="99"
            value={filters.min ?? 18}
            onChange={(e) =>
              navigate({ search: (prev) => ({ ...prev, min: Number(e.target.value) }) })
            }
          />
          <span>a</span>
          <input
            aria-label="Edad máxima"
            type="number"
            min="18"
            max="99"
            value={filters.max ?? 65}
            onChange={(e) =>
              navigate({ search: (prev) => ({ ...prev, max: Number(e.target.value) }) })
            }
          />
          <span>años</span>
          <button className="text-link" onClick={() => navigate({ search: {} })}>
            Limpiar filtros
          </button>
        </div>
      </div>
      <div className="section-caption">
        <span>{list.length} personas para conocer</span>
      </div>
      <div className="people-grid">
        {list.map((p) => (
          <article className="person-card card" key={p.id}>
            <button
              className="person-photo"
              onClick={() => setSelected(p)}
              aria-label={`Ver perfil de ${p.name}`}
            >
              {p.photo ? (
                <SignedPhoto
                  photo={p.photo}
                  className={!active ? "visitor-blur-photo" : ""}
                  name={p.name}
                  width={400}
                  height={360}
                />
              ) : (
                <div className="person-fallback">{p.name.slice(0, 1)}</div>
              )}
              <span className="intention-pill">
                {p.intention === "Amistad"
                  ? "🌿"
                  : p.intention === "Solo charlar"
                    ? "☕"
                    : p.intention === "Citas"
                      ? "♡"
                      : "🌞"}{" "}
                {p.intention}
              </span>
            </button>
            <div className="person-info">
              <div>
                <h3>
                  {p.name.split(" ")[0]}, {p.age}
                  {p.verified && <Verified />}
                </h3>
                <SafetyMenu targetId={p.id} name={p.name} />
              </div>
              <p className="person-city">
                <MapPin size={12} />
                {p.city || "Sin ciudad"}
              </p>
              <p className="person-bio">{p.bio || "Cada amistad empieza con una buena charla."}</p>
              <button
                className="secondary-button full"
                onClick={() => requireMember(() => setSelected(p))}
              >
                <MessageCircle size={15} />
                Decir hola
              </button>
            </div>
          </article>
        ))}
      </div>
      {list.length === 0 && (
        <div className="empty-state">
          <h3>Todavía no encontramos a tu gente</h3>
          <p>Probá con otra ciudad o una intención diferente.</p>
          <button className="primary-button" onClick={() => navigate({ search: {} })}>
            Ver todas las personas
          </button>
        </div>
      )}
      {selected && (
        <div className="modal-backdrop" onClick={() => setSelected(null)}>
          <section
            className="auth-dialog profile-dialog"
            role="dialog"
            aria-modal="true"
            aria-label={`Perfil de ${selected.name}`}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="icon-button close-dialog"
              aria-label="Cerrar perfil"
              onClick={() => setSelected(null)}
            >
              <X size={20} />
            </button>
            {selected.photo && (
              <SignedPhoto
                className={`profile-dialog-photo ${!active ? "visitor-blur-photo" : ""}`}
                photo={selected.photo}
                name={selected.name}
                width={150}
                height={150}
              />
            )}
            <h2>
              {selected.name}, {selected.age}
            </h2>
            <p>
              {selected.city} · {selected.intention}
            </p>
            <p>{selected.bio}</p>
            <div className="explore-profile-gallery">
              {(() => {
                try {
                  const gallery = JSON.parse(localStorage.getItem(`vosi-gallery-${selected.id}`) ?? "[]") as string[];
                  return gallery.slice(0,5).map((path) => (
                    <SignedPhoto key={path} photo={path} name={`Galería de ${selected.name}`} width={180} height={180} bucket="avatars"/>
                  ));
                } catch { return null; }
              })()}
            </div>
            {selected.id.includes("-") ? (
              <Link
                className="primary-button full"
                to="/chats"
                search={{ tab: "directos", peer: selected.id }}
                onClick={(e) => {
                  if (!active) {
                    e.preventDefault();
                    openAuth();
                  }
                }}
              >
                Iniciar una conversación
              </Link>
            ) : (
              <>
                <p className="form-notice">
                  Este perfil es de ejemplo. Podrás conversar con las personas que se registren en
                  Vosi+.
                </p>
                <button
                  className="primary-button full"
                  onClick={active ? () => setSelected(null) : openAuth}
                >
                  {active ? "Seguir explorando" : "Sumarme a Vosi+ gratis"}
                </button>
              </>
            )}
          </section>
        </div>
      )}
    </>
  );
}
