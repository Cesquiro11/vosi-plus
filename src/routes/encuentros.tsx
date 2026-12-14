import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect, useRef } from "react";
import { z } from "zod";
import { MapPin, Ticket, ShieldCheck, Camera, Save, UserRound, Store, Share2 } from "lucide-react";
import { toast } from "sonner";
import { argentinaLocations, communityOptions, imageUrl, pageHead } from "@/lib/heylo-data";
import { intentions } from "@/lib/heylo-rules";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/components/heylo/session";
import { Avatar, PageError, GuidelinesDialog, Verified } from "@/components/heylo/common";
import { chatAvatars, getChatIdentity, isFounder, saveChatIdentity, shareVosi } from "@/lib/chat-identity";
export const Route = createFileRoute("/encuentros")({
  validateSearch: z.object({ section: z.string().optional() }),
  loader: ({ context }) => context.queryClient.ensureQueryData(communityOptions),
  head: () =>
    pageHead(
      "Encuentros y Perfil",
      "Descubrí cafeterías, bares y espacios culturales con descuentos para la comunidad Vosi+.",
    ),
  component: Meetups,
  errorComponent: PageError,
  notFoundComponent: PageError,
});

const parseLocalDate = (value: string) => (value ? new Date(`${value}T00:00:00`) : null);

const formatCouponDate = (value: string) => {
  const date = parseLocalDate(value);
  return date
    ? `${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}/${date.getFullYear()}`
    : "";
};

const formatShortCouponDate = (value: string) => {
  const date = parseLocalDate(value);
  return date
    ? `${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}`
    : "";
};

function Meetups() {
  const { data } = useSuspenseQuery(communityOptions);
  const { section } = Route.useSearch();
  const profileTab = section === "perfil";
  const { active, session, profile, openAuth, requireMember } = useSession();
  const qc = useQueryClient();
  const uid = session?.user.id;
  const [pautas, setPautas] = useState(false);
  const [province, setProvince] = useState("");
  const [city, setCity] = useState("");
  const [merchantVenues, setMerchantVenues] = useState<any[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      return JSON.parse(localStorage.getItem("vosi-merchants") ?? "[]");
    } catch {
      return [];
    }
  });
  useEffect(() => {
    if (merchantVenues.length === 0) return;
    const updated = merchantVenues.map((v) =>
      v.status === "activo" ? { ...v, views: (v.views ?? 0) + 1 } : v,
    );
    setMerchantVenues(updated);
    localStorage.setItem("vosi-merchants", JSON.stringify(updated));
  }, []);
  useEffect(() => {
    const sync = () => {
      try {
        setMerchantVenues(JSON.parse(localStorage.getItem("vosi-merchants") ?? "[]"));
      } catch {
        setMerchantVenues([]);
      }
    };
    window.addEventListener("storage", sync);
    window.addEventListener("vosi-merchants-updated", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("vosi-merchants-updated", sync);
    };
  }, []);
  const coupons = useQuery({
    queryKey: ["coupons", uid],
    enabled: active,
    queryFn: async () => {
      const { data, error } = await supabase.from("coupon_redemptions").select("*").limit(50);
      if (error) throw error;
      return data;
    },
  });
  const redeem = useMutation({
    mutationFn: async (venue_id: string) => {
      const { error } = await supabase
        .from("coupon_redemptions")
        .insert({ user_id: uid!, venue_id });
      if (error && error.code !== "23505") throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["coupons"] });
      toast.success("¡Cupón listo! Mostralo en el local.");
    },
    onError: () => toast.error("No pudimos generar el cupón."),
  });
  const redeemMerchant = (venueId: string) => {
    if (!active) {
      openAuth();
      return;
    }
    const updated = merchantVenues.map((v) =>
      v.id === venueId ? { ...v, redemptions: (v.redemptions ?? 0) + 1 } : v,
    );
    setMerchantVenues(updated);
    localStorage.setItem("vosi-merchants", JSON.stringify(updated));
    toast.success("¡Cupón listo! Mostralo en el local.");
  };
  return (
    <>
      <section className="meetups-photo-banner">
        <img
          src="https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1200&q=80"
          alt="Cafetería cálida con mesas listas para encontrarse"
        />
        <div>
          <span className="eyebrow">
            <MapPin size={13} /> CONECTÁ, TAMBIÉN EN PERSONA
          </span>
          <h1>{profileTab ? "Tu perfil, tu esencia." : "Lugares para encontrarse."}</h1>
          <p>
            {profileTab
              ? "Contá quién sos y qué estás buscando."
              : "Comercios locales que apoyan a Vosi+ y te esperan con beneficios."}
          </p>
        </div>
      </section>
      <div className="sub-tabs">
        <Link to="/encuentros" className={!profileTab ? "active" : ""}>
          <Store size={17} />
          Puntos de Encuentro
        </Link>
        <Link
          to="/encuentros"
          search={{ section: "perfil" }}
          className={profileTab ? "active" : ""}
        >
          <UserRound size={17} />
          Mi Perfil
        </Link>
      </div>
      {profileTab ? (
        active && profile ? (
          <ProfileEditor key={profile.id} />
        ) : (
          <div className="empty-state card">
            <div className="dialog-icon">
              <UserRound size={28} />
            </div>
            <h2>Tu lugar en Vosi+ te espera</h2>
            <p>Creá tu cuenta gratis para armar tu perfil.</p>
            <button className="primary-button" onClick={openAuth}>
              Crear mi cuenta gratis
            </button>
          </div>
        )
      ) : (
        <>
          <div className="meetup-tools card">
            <label>
              Provincia
              <select
                value={province}
                onChange={(e) => {
                  setProvince(e.target.value);
                  setCity("");
                }}
              >
                <option value="">Todas las provincias</option>
                {Object.keys(argentinaLocations).map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
            <label>
              Ciudad
              <select value={city} onChange={(e) => setCity(e.target.value)} disabled={!province}>
                <option value="">Todas las ciudades</option>
                {(argentinaLocations[province] ?? []).map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <Link className="primary-button merchant-cta" to="/comercios">
              <Store size={16} /> ¿Tenés un comercio? Sumá tu local
            </Link>
          </div>
          <div className="venues-list">
            {[
              ...data.venues
                .filter((v) => !city || v.city === city)
                .map((v) => ({ ...v, merchant: false })),
              ...merchantVenues
                .filter((v) => v.status === "activo")
                .filter((v) => (!province || v.province === province) && (!city || v.city === city))
                .map((v) => ({ ...v, merchant: true })),
            ].map((v) => {
              const coupon = coupons.data?.find((c) => c.venue_id === v.id);
              const start = v.merchant ? parseLocalDate(v.fecha_inicio) : null;
              const end = v.merchant ? parseLocalDate(v.fecha_fin) : null;
              const now = new Date();
              const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
              const expired = !!end && today > end;
              const upcoming = !!start && today < start;
              const unavailable = expired || upcoming;
              return (
                <article className="venue-card card" key={v.id}>
                  <img
                    src={imageUrl(v.image)}
                    alt={v.name}
                    width={700}
                    height={300}
                    loading="lazy"
                  />
                  <div className="venue-body">
                    <span className="eyebrow">PATROCINADO · {v.category.toUpperCase()}</span>
                    <h3>{v.name}</h3>
                    <p className="person-city">
                      <MapPin size={12} />
                      {v.address}, {v.city}
                    </p>
                    <p>{v.description}</p>
                    <div className="discount-badge">{v.discount} con Vosi+</div>
                    {v.merchant && v.fecha_inicio && v.fecha_fin && (
                      <div className="coupon-validity">
                        <span>
                          Válido del {formatCouponDate(v.fecha_inicio)} al{" "}
                          {formatCouponDate(v.fecha_fin)}
                        </span>
                        {upcoming && (
                          <strong className="coupon-status upcoming">
                            Próximamente (inicia el {formatShortCouponDate(v.fecha_inicio)})
                          </strong>
                        )}
                        {expired && <strong className="coupon-status expired">Vencido</strong>}
                      </div>
                    )}
                    {coupon ? (
                      <div className="coupon-code">
                        <Ticket size={16} />
                        Tu código: <strong>{coupon.code}</strong>
                      </div>
                    ) : (
                      <button
                        className="primary-button"
                        disabled={redeem.isPending || unavailable}
                        onClick={() =>
                          v.merchant
                            ? redeemMerchant(v.id)
                            : requireMember(() => redeem.mutate(v.id))
                        }
                      >
                        <Ticket size={15} />
                        {expired
                          ? "Cupón Vencido"
                          : upcoming
                            ? "Cupón Próximamente"
                            : "Canjear Cupón de Descuento"}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
            <p className="muted-copy center">Comercios de ejemplo para probar la app.</p>
          </div>
          {(province || city) &&
            [
              ...data.venues.filter((v) => !city || v.city === city),
              ...merchantVenues
                .filter((v) => v.status === "activo")
                .filter(
                  (v) => (!province || v.province === province) && (!city || v.city === city),
                ),
            ].length === 0 && (
              <div className="soon-card card">
                <span className="soon-icon">🌱</span>
                <div>
                  <h2>¡Próximamente en tu ciudad!</h2>
                  <p>
                    Muy pronto se sumarán cafeterías, bares y espacios culturales locales con
                    cupones y beneficios exclusivos para encuentros de la comunidad Vosi+.
                  </p>
                </div>
              </div>
            )}
        </>
      )}
      <button className="text-button guidelines-link" onClick={() => setPautas(true)}>
        <ShieldCheck size={15} />
        Pautas de Convivencia
      </button>
      {pautas && <GuidelinesDialog onClose={() => setPautas(false)} />}
    </>
  );
}
function ProfileEditor() {
  const { profile, session } = useSession();
  const qc = useQueryClient();
  const p = profile!;
  const chatIdentity = getChatIdentity(p.id);
  const founder = isFounder(p.id);
  const [chatName, setChatName] = useState(chatIdentity.nickname);
  const [chatAvatar, setChatAvatar] = useState(chatIdentity.avatar || chatAvatars[0]?.url || "");
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: p.name,
    city: p.city,
    bio: p.bio,
    intention: p.intention,
  });
  const file = useRef<HTMLInputElement>(null);
  const save = useMutation({
    mutationFn: async (extra?: { photo: string }) => {
      const { error } = await supabase
        .from("profiles")
        .update({ ...form, ...extra })
        .eq("id", p.id);
      if (error) throw error;
    },
    onSuccess: () => {
      saveChatIdentity(p.id, { nickname: chatName.trim(), avatar: chatAvatar });
      qc.invalidateQueries({ queryKey: ["account"] });
      qc.invalidateQueries({ queryKey: ["community"] });
      toast.success("Perfil actualizado.");
    },
    onError: () => toast.error("No pudimos guardar tu perfil."),
  });
  const upload = useMutation({
    mutationFn: async (f: File) => {
      if (f.size > 5 * 1024 * 1024) throw new Error("La imagen supera 5 MB.");
      const path = `${session!.user.id}/${crypto.randomUUID()}`;
      const { error } = await supabase.storage
        .from("avatars")
        .upload(path, f, { contentType: f.type });
      if (error) throw error;
      await save.mutateAsync({ photo: path });
    },
    onError: () => toast.error("Usá una imagen JPG, PNG o WebP de hasta 5 MB."),
  });
  return (
    <section className="profile-editor card">
      <div className="profile-photo-row">
        {photoPreview ? <img className="profile-photo-preview" src={photoPreview} alt="Vista previa de tu foto" /> : <Avatar person={p} size={88} />}
        <div>
          <h3>
            {p.name}
            {p.verified && <Verified />}
          </h3>
          {founder && <span className="founder-badge">🏅 Miembro Fundador</span>}
          <p className="muted-copy">
            {p.age} años · {p.verified ? "Perfil Verificado" : "Perfil sin verificar"}
          </p>
          <button
            className="secondary-button"
            onClick={() => file.current?.click()}
            disabled={upload.isPending}
          >
            <Camera size={15} />
            Cambiar foto
          </button>
          <input
            ref={file}
            type="file"
            className="file-input"
            accept="image/jpeg,image/png,image/webp"
            aria-label="Seleccionar foto de perfil"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) {
                setPhotoPreview(URL.createObjectURL(f));
                upload.mutate(f);
              }
            }}
          />
        </div>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate(undefined);
        }}
      >
        <label>
          Nombre público
          <input
            value={form.name}
            minLength={2}
            maxLength={60}
            required
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </label>
        <label>
          Ciudad
          <input
            value={form.city}
            maxLength={60}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
          />
        </label>
        <label>
          Biografía
          <textarea
            rows={4}
            value={form.bio}
            maxLength={400}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
          />
        </label>
        <label>
          Estado de ánimo / intención
          <select
            value={form.intention}
            onChange={(e) => setForm({ ...form, intention: e.target.value })}
          >
            {intentions.map((i) => (
              <option key={i}>{i}</option>
            ))}
          </select>
        </label>
        <div className="chat-identity-fields">
          <label>
            Seudónimo / Nick para las salas
            <input
              value={chatName}
              maxLength={30}
              placeholder="Ej. CaféConVos"
              onChange={(e) => setChatName(e.target.value)}
            />
          </label>
          <div>
            <span>Avatar de chat opcional</span>
            <div className="chat-avatar-options">
              {chatAvatars.map((avatar) => (
                <button type="button" className={chatAvatar === avatar.url ? "active" : ""} key={avatar.name} onClick={() => setChatAvatar(avatar.url)} aria-label={`Elegir avatar ${avatar.name}`}>
                  <img src={avatar.url} alt={avatar.name} />
                </button>
              ))}
            </div>
          </div>
        </div>
        <button className="primary-button" disabled={save.isPending}>
          <Save size={15} />
          Guardar cambios
        </button>
        <button
          type="button"
          className="secondary-button invite-button px-4 py-2.5 text-xs sm:text-sm"
          onClick={async () => {
            try {
              await shareVosi();
              toast.success("Compartí Vosi+ con tus amistades.");
            } catch {
              toast.error("No pudimos abrir el menú para compartir.");
            }
          }}
        >
          <Share2 size={15} /> Invitá a tus amigos · Hacé crecer nuestra comunidad
        </button>
      </form>
    </section>
  );
}
