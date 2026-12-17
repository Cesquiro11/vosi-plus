import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect, useRef } from "react";
import { z } from "zod";
import { MapPin, Ticket, ShieldCheck, Camera, Save, UserRound, Store, Share2, LogOut } from "lucide-react";
import { toast } from "sonner";
import { argentinaLocations, communityOptions, imageUrl, pageHead } from "@/lib/heylo-data";
import { intentions } from "@/lib/heylo-rules";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/components/heylo/session";
import { Avatar, EffectiveIdentityAvatar, PageError, GuidelinesDialog, SignedPhoto, Verified } from "@/components/heylo/common";
import { chatAvatars, getChatIdentity, isFounder, saveChatIdentity, shareVosi } from "@/lib/chat-identity";
import { getEffectiveUserIdentity } from "@/lib/heylo.functions";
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
          src="https://images.unsplash.com/photo-1521017432531-fbd92d768814?w=1200&q=80"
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
  const { profile, session, signOut } = useSession();
  const qc = useQueryClient();
  const p = profile!;
  const chatIdentity = getChatIdentity(p.id);
  const metadataAvatar = typeof session?.user.user_metadata?.avatar === "string" ? session.user.user_metadata.avatar : "";
  const founder = isFounder(p.id);
  const [chatName, setChatName] = useState(chatIdentity.nickname);
  const [chatAvatar, setChatAvatar] = useState(chatIdentity.avatar || metadataAvatar);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const verificationInput = useRef<HTMLInputElement>(null);
  const [verificationPreview, setVerificationPreview] = useState<string | null>(null);
  const [savedPhoto, setSavedPhoto] = useState<string | null>(p.photo);
  const effectiveIdentity = getEffectiveUserIdentity({
    ...p,
    avatar: chatAvatar,
    photo_url: savedPhoto ?? p.photo,
  });
  const [gallery, setGallery] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(`vosi-gallery-${p.id}`) ?? "[]").slice(0,5); } catch { return []; }
  });
  const galleryInput = useRef<HTMLInputElement>(null);
  const metadataProvince = typeof session?.user.user_metadata?.province === "string" ? session.user.user_metadata.province : "";
  const cityProvince = Object.entries(argentinaLocations).find(([, cities]) => cities.includes(p.city))?.[0] ?? metadataProvince;
  const [province, setProvince] = useState(cityProvince);
  const [form, setForm] = useState({
    name: p.name,
    city: p.city,
    bio: p.bio,
    intention: p.intention,
  });
  const file = useRef<HTMLInputElement>(null);
  const save = useMutation({
    mutationFn: async (extra?: { photo: string; avatar?: string }) => {
      const photo = extra?.photo ?? savedPhoto;
      const avatar = extra?.avatar ?? chatAvatar;
      const { error } = await supabase
        .from("profiles")
        .update({ ...form, ...(photo ? { photo } : {}) })
        .eq("id", p.id);
      if (error) throw error;
      const { error: identityError } = await supabase
        .from("profiles")
        .update({
          full_name: form.name,
          nick: chatName.trim() || form.name,
          avatar_url: avatar || null,
        } as never)
        .eq("id", p.id);
      if (identityError) {
        console.warn("[Vosi+] El perfil se guardó, pero el avatar no se pudo sincronizar en la fila pública:", identityError);
      }
      const { error: metadataError } = await supabase.auth.updateUser({
        data: {
          province,
          city: form.city,
          name: form.name,
          nickname: chatName.trim() || form.name,
          avatar,
          ...(photo ? { photo_url: photo } : {}),
        },
      });
      if (metadataError) throw metadataError;
      if (photo) {
        localStorage.setItem(`vosi-profile-photo-${p.id}`, photo);
        window.dispatchEvent(new CustomEvent("vosi-profile-photo-updated",{detail:{userId:p.id,photo}}));
      }
    },
    onSuccess: (_data, variables) => {
      const avatar = variables?.avatar ?? chatAvatar;
      saveChatIdentity(p.id, { nickname: chatName.trim(), avatar });
      setChatAvatar(avatar);
      qc.invalidateQueries({ queryKey: ["account"] });
      qc.invalidateQueries({ queryKey: ["community"] });
      window.dispatchEvent(new Event("vosi-profile-updated"));
      toast.success("Perfil actualizado.");
    },
    onError: () => toast.error("No pudimos guardar tu perfil."),
  });
  const upload = useMutation({
    mutationFn: async (f: File) => {
      if (f.size > 5 * 1024 * 1024) throw new Error("La imagen supera 5 MB.");
      const path = `${session!.user.id}/${crypto.randomUUID()}`;
      let uploadFile: Blob = f;
      let uploadError: { message: string } | null = null;
      const primary = await supabase.storage.from("avatars").upload(path, uploadFile, { contentType: f.type, upsert: true });
      uploadError = primary.error;
      if (primary.error) {
        try {
          const bitmap = await createImageBitmap(f);
          const canvas = document.createElement("canvas");
          const max = 900;
          const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
          canvas.width = Math.round(bitmap.width * scale);
          canvas.height = Math.round(bitmap.height * scale);
          canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
          uploadFile = await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("No se pudo comprimir")), "image/jpeg", 0.82));
          const fallback = await supabase.storage.from("avatars").upload(path, uploadFile, { contentType: "image/jpeg", upsert: true });
          uploadError = fallback.error;
        } catch (compressionError) {
          console.error("[Vosi+] No se pudo comprimir ni subir la foto:", compressionError);
        }
      }
      if (uploadError) throw new Error(uploadError.message);
      setSavedPhoto(path);
      setPhotoPreview(URL.createObjectURL(uploadFile));
      await supabase.auth.updateUser({ data: { photo_url: path, avatar: "" } });
      localStorage.setItem(`vosi-profile-photo-${p.id}`, path);
      window.dispatchEvent(new CustomEvent("vosi-profile-photo-updated",{detail:{userId:p.id,photo:path}}));
      setChatAvatar("");
      saveChatIdentity(p.id, { nickname: chatName.trim(), avatar: "" });
      window.dispatchEvent(new Event("vosi-profile-updated"));
      await save.mutateAsync({ photo: path, avatar: "" });
    },
    onError: () => toast.error("Usá una imagen JPG, PNG o WebP de hasta 5 MB."),
  });
  const submitVerification = useMutation({
    mutationFn: async (f: File) => {
      if (f.size > 8 * 1024 * 1024) throw new Error("La selfie supera 8 MB.");
      const path = `verifications/${session!.user.id}/${crypto.randomUUID()}.jpg`;
      const upload = await supabase.storage.from("avatars").upload(path, f, { contentType: f.type, upsert: true });
      if (upload.error) throw upload.error;
      const signed = await supabase.storage.from("avatars").createSignedUrl(path, 60 * 60 * 24 * 7);
      const photoUrl = signed.data?.signedUrl ?? path;
      const requests = JSON.parse(localStorage.getItem("vosi-verification-requests") ?? "[]");
      const next = [...requests.filter((item: { userId:string }) => item.userId !== session!.user.id), {
        userId: session!.user.id,
        name: form.name,
        nick: chatName,
        photoUrl,
        path,
        createdAt: new Date().toISOString(),
        status: "pendiente",
      }];
      localStorage.setItem("vosi-verification-requests", JSON.stringify(next));
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["account"] });
      toast.success("Selfie enviada. El equipo revisará tu verificación.");
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "No se pudo enviar la selfie."),
  });
  const addGalleryPhotos = async (files: FileList | null) => {
    if (!files?.length) return;
    const remaining = 5 - gallery.length;
    if (remaining <= 0) { toast.error("La galería puede tener hasta 5 fotos."); return; }
    const uploaded: string[] = [];
    for (const file of Array.from(files).slice(0, remaining)) {
      if (file.size > 8 * 1024 * 1024) { toast.error("Cada foto debe pesar hasta 8 MB."); continue; }
      const path = `${session!.user.id}/gallery/${crypto.randomUUID()}`;
      const result = await supabase.storage.from("avatars").upload(path, file, { contentType: file.type, upsert: true });
      if (!result.error) uploaded.push(path);
    }
    if (!uploaded.length) { toast.error("No se pudieron subir las fotos."); return; }
    const next = [...gallery, ...uploaded].slice(0, 5);
    setGallery(next);
    localStorage.setItem(`vosi-gallery-${p.id}`, JSON.stringify(next));
    toast.success("Fotos agregadas a tu galería.");
  };
  const removeGalleryPhoto = (path: string) => {
    const next = gallery.filter((item) => item !== path);
    setGallery(next);
    localStorage.setItem(`vosi-gallery-${p.id}`, JSON.stringify(next));
    void supabase.storage.from("avatars").remove([path]);
  };
  const setMainPhoto = async (path: string) => {
    const previous = savedPhoto;
    const nextGallery = [...gallery.filter((item) => item !== path)];
    if (previous && previous !== path && !nextGallery.includes(previous)) nextGallery.unshift(previous);
    const bounded = nextGallery.slice(0,5);
    setGallery(bounded);
    localStorage.setItem(`vosi-gallery-${p.id}`, JSON.stringify(bounded));
    setSavedPhoto(path);
    setPhotoPreview(null);
    setChatAvatar("");
    const { error } = await supabase.from("profiles").update({ photo: path }).eq("id", p.id);
    if (error) {
      toast.error("No pudimos actualizar la foto principal.");
      return;
    }
    const { error: identityError } = await supabase.from("profiles").update({ avatar_url: null } as never).eq("id", p.id);
    if (identityError) console.warn("[Vosi+] No se pudo limpiar el avatar en la fila pública:", identityError);
    const { error: metadataError } = await supabase.auth.updateUser({ data: { avatar: "", photo_url: path } });
    if (metadataError) {
      toast.error("No pudimos sincronizar la foto principal.");
      return;
    }
    localStorage.setItem(`vosi-profile-photo-${p.id}`, path);
    window.dispatchEvent(new CustomEvent("vosi-profile-photo-updated",{detail:{userId:p.id,photo:path}}));
    saveChatIdentity(p.id, { nickname: chatName.trim(), avatar: "" });
    window.dispatchEvent(new Event("vosi-profile-updated"));
    qc.invalidateQueries({ queryKey: ["account"] });
    qc.invalidateQueries({ queryKey: ["community"] });
    toast.success("Foto principal actualizada.");
  };
  return (
    <section className="profile-editor card overflow-x-hidden w-full max-w-full box-border">
      <div className="profile-photo-row">
        {photoPreview ? <img className="profile-photo-preview" src={photoPreview} alt="Vista previa de tu foto" /> : <EffectiveIdentityAvatar identity={effectiveIdentity} name={p.name} size={88} />}
        <div>
          <h3>
            {p.name}
            {p.verified && <Verified />}
          </h3>
          {founder && <span className="founder-badge">🏅 Miembro Fundador</span>}
          <p className="muted-copy">
            {(() => {
              const birth = typeof session?.user.user_metadata?.birth_date === "string" ? session.user.user_metadata.birth_date : "";
              if (birth) {
                const date = new Date(`${birth}T12:00:00`);
                const today = new Date();
                let age = today.getFullYear() - date.getFullYear();
                if (today.getMonth() < date.getMonth() || (today.getMonth() === date.getMonth() && today.getDate() < date.getDate())) age--;
                return `${age} años`;
              }
              return p.age ? `${p.age} años` : "Rango +18";
            })()}
            {" · "}{p.verified ? "Perfil Verificado" : "Perfil sin verificar"}
          </p>
          <button
            className="secondary-button"
            onClick={() => file.current?.click()}
            disabled={upload.isPending}
          >
            <Camera size={15} />
            Cambiar foto
          </button>
          <button type="button" className="secondary-button profile-mobile-logout" onClick={signOut}>
            <LogOut size={15} /> Cerrar sesión
          </button>
          <input
            ref={file}
            type="file"
            className="file-input"
            accept="image/*"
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
      <section className="profile-gallery-section w-full max-w-full box-border">
        <h3>Mi Galería de Fotos (hasta 5 fotos)</h3>
        <input
          ref={galleryInput}
          type="file"
          accept="image/*"
          multiple
          className="file-input"
          aria-label="Agregar fotos a la galería"
          onChange={(e) => void addGalleryPhotos(e.target.files)}
        />
        <button type="button" className="secondary-button" onClick={() => galleryInput.current?.click()} disabled={gallery.length >= 5}>
          <Camera size={15}/> Agregar fotos
        </button>
        <div className="profile-gallery-grid grid grid-cols-2 sm:grid-cols-3 gap-3 w-full">
          {gallery.map((path) => (
            <div className="profile-gallery-item" key={path}>
              <SignedPhoto photo={path} name="Foto de mi galería" width={180} height={180} bucket="avatars" className="aspect-square object-cover rounded-xl"/>
              <button type="button" aria-label="Borrar foto" onClick={() => removeGalleryPhoto(path)}>X</button>
              <button type="button" className="gallery-main-button" aria-label="Usar como foto principal" onClick={() => void setMainPhoto(path)}>⭐ Principal</button>
            </div>
          ))}
        </div>
      </section>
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
        <div className="profile-location-fields grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
          <label className="w-full min-w-0">
            Provincia
            <select value={province} onChange={(e) => { setProvince(e.target.value); setForm({ ...form, city: "" }); }}>
              <option value="">Seleccioná una provincia</option>
              {Object.keys(argentinaLocations).map((name) => <option key={name} value={name}>{name}</option>)}
            </select>
          </label>
          <label className="w-full min-w-0">
            Ciudad
            <select value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} disabled={!province}>
              <option value="">Seleccioná una ciudad</option>
              {(argentinaLocations[province] ?? []).map((cityName) => <option key={cityName}>{cityName}</option>)}
            </select>
          </label>
        </div>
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
            <button type="button" className="secondary-button full" onClick={() => { setChatAvatar(""); setPhotoPreview(null); }}>📷 Usar mi foto de perfil (sin avatar)</button>
            <div className="chat-avatar-options grid grid-cols-4 sm:grid-cols-6 gap-2 w-full">
              {chatAvatars.map((avatar) => (
                <button type="button"                 className={`text-black dark:text-white text-2xl flex items-center justify-center leading-none select-none opacity-100 ${chatAvatar === avatar.url ? "active" : ""}`} key={avatar.name} onClick={() => { setChatAvatar(avatar.url); setPhotoPreview(null); }} aria-label={`Elegir avatar ${avatar.name}`}>
                  <span aria-hidden="true" style={{fontSize:"24px",lineHeight:"1",color:"#111827",opacity:1,display:"inline-block"}}>{avatar.emoji}</span>
                </button>
              ))}
            </div>
          </div>
          <section className="verification-card">
            <h3>Verificación de Identidad (Generá más confianza)</h3>
            <p>Subí una selfie sosteniendo un cartelito con <strong>VOSI+</strong> y la fecha de hoy.</p>
            {verificationPreview && <img src={verificationPreview} alt="Vista previa de selfie de verificación" />}
            <input
              ref={verificationInput}
              type="file"
              accept="image/*"
              capture="user"
              className="file-input"
              onChange={(e) => {
                const f=e.target.files?.[0];
                if(!f)return;
                setVerificationPreview(URL.createObjectURL(f));
                submitVerification.mutate(f);
              }}
            />
            <button type="button" className="secondary-button" onClick={() => verificationInput.current?.click()} disabled={submitVerification.isPending}>
              <Camera size={15}/> {submitVerification.isPending ? "Enviando..." : "Enviar selfie de verificación"}
            </button>
          </section>
        </div>
        <button className="primary-button" disabled={save.isPending}>
          <Save size={15} />
          Guardar cambios
        </button>
        <button
          type="button"
          className="secondary-button invite-button w-full h-auto whitespace-normal break-words py-3 px-4 text-xs sm:text-sm leading-snug text-center flex items-center justify-center"
          onClick={async () => {
            try {
              await shareVosi();
              toast.success("Compartí Vosi+ con tus amistades.");
            } catch {
              toast.error("No pudimos abrir el menú para compartir.");
            }
          }}
        >
          <Share2 size={15} />
          <span className="w-full h-auto whitespace-normal break-words py-3 px-4 text-xs sm:text-sm leading-snug text-center flex items-center justify-center">
            Invitá a tus amigos · Hacé crecer nuestra comunidad
          </span>
        </button>
      </form>
    </section>
  );
}
