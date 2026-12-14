import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import {
  CheckCircle2,
  PauseCircle,
  ShieldCheck,
  UserRound,
  Store,
  Trash2,
  TicketPercent,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/heylo-data";

type Merchant = {
  id: string;
  name: string;
  province: string;
  city: string;
  status: "pendiente" | "activo" | "pausado";
  plan: string;
  paymentMode: string;
  address?: string;
  category?: string;
  image?: string;
  discount?: string;
  conditions?: string;
  fecha_inicio?: string;
  fecha_fin?: string;
  views?: number;
  redemptions?: number;
};

type ReportRow = {
  id: string;
  reporter_id: string;
  target_id: string;
  reason: string;
  created_at: string;
};

export const Route = createFileRoute("/gestion-vosi-94")({
  head: () => pageHead("Gestión Vosi+", "Panel privado de gestión."),
  component: Admin,
});

function readMerchants(): Merchant[] {
  try {
    return JSON.parse(localStorage.getItem("vosi-merchants") ?? "[]");
  } catch {
    return [];
  }
}

function Admin() {
  const passwordRequired = "Vosi#Rgd2026!Control";
  const [password, setPassword] = useState("");
  const [unlocked, setUnlocked] = useState(() =>
    typeof window !== "undefined" ? sessionStorage.getItem("vosi-admin") === "true" : false,
  );
  const [merchants, setMerchants] = useState<Merchant[]>(readMerchants);
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [suspendedIds, setSuspendedIds] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      return JSON.parse(localStorage.getItem("vosi-suspended-ids") ?? "[]") as string[];
    } catch {
      return [];
    }
  });
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"comercios" | "reportes" | "contenido" | "verificaciones">("comercios");
  const [stories, setStories] = useState<Array<{ id:string; body:string; tag:string; user_id:string|null }>>([]);
  const [adminRooms, setAdminRooms] = useState<Array<{ id:string; name:string }>>([]);
  const [customRooms,setCustomRooms]=useState<Array<{id:string;name:string}>>([]);
  const [verifications,setVerifications]=useState<Array<{userId:string;name:string;nick:string;photoUrl:string;path:string;createdAt:string;status:string}>>([]);
  const [failedAttempts, setFailedAttempts] = useState(() =>
    typeof window === "undefined" ? 0 : Number(sessionStorage.getItem("vosi-admin-fails") ?? "0"),
  );
  const [lockUntil, setLockUntil] = useState(() =>
    typeof window === "undefined" ? 0 : Number(sessionStorage.getItem("vosi-admin-lock") ?? "0"),
  );

  useEffect(() => {
    if (!unlocked) return;
    supabase
      .from("reports")
      .select("id,reporter_id,target_id,reason,created_at")
      .order("created_at", { ascending: false })
      .then(({ data }) => setReports((data as ReportRow[] | null) ?? []))
      .catch(() => setReports([]));
    supabase
      .from("suspensions")
      .select("user_id")
      .then(({ data }) => setSuspendedIds((ids) => {
        const remote = (data ?? []).map((row) => row.user_id);
        return [...new Set([...ids, ...remote])];
      }));
    supabase.from("stories").select("id,body,tag,user_id").order("created_at",{ascending:false}).then(({data})=>setStories((data as Array<{id:string;body:string;tag:string;user_id:string|null}>|null)??[]));
    supabase.from("rooms").select("id,name").then(({data})=>setAdminRooms((data as Array<{id:string;name:string}>|null)??[]));
    try{setCustomRooms(JSON.parse(localStorage.getItem("vosi-custom-rooms")??"[]"));}catch{setCustomRooms([]);}
    try{setVerifications(JSON.parse(localStorage.getItem("vosi-verification-requests")??"[]"));}catch{setVerifications([]);}
  }, [unlocked]);

  useEffect(() => {
    if (lockUntil <= Date.now()) return;
    const timer = window.setInterval(() => {
      if (lockUntil <= Date.now()) {
        setLockUntil(0);
        setFailedAttempts(0);
        sessionStorage.removeItem("vosi-admin-lock");
        sessionStorage.removeItem("vosi-admin-fails");
        window.clearInterval(timer);
      }
    }, 500);
    return () => window.clearInterval(timer);
  }, [lockUntil]);

  const unlock = (event: FormEvent) => {
    event.preventDefault();
    if (lockUntil > Date.now()) {
      setError("Acceso bloqueado temporalmente. Esperá 30 segundos.");
      return;
    }
    if (password === passwordRequired) {
      sessionStorage.setItem("vosi-admin", "true");
      sessionStorage.removeItem("vosi-admin-fails");
      sessionStorage.removeItem("vosi-admin-lock");
      setFailedAttempts(0);
      setUnlocked(true);
      setError("");
      return;
    }
    const attempts = failedAttempts + 1;
    setFailedAttempts(attempts);
    sessionStorage.setItem("vosi-admin-fails", String(attempts));
    if (attempts >= 3) {
      const until = Date.now() + 30_000;
      setLockUntil(until);
      sessionStorage.setItem("vosi-admin-lock", String(until));
      setError("Demasiados intentos. Acceso bloqueado por 30 segundos.");
    } else {
      setError(`Contraseña incorrecta. Intento ${attempts} de 3.`);
    }
  };

  const updateMerchant = (id: string, status: Merchant["status"]) => {
    const updated = merchants.map((merchant) =>
      merchant.id === id ? { ...merchant, status } : merchant,
    );
    setMerchants(updated);
    localStorage.setItem("vosi-merchants", JSON.stringify(updated));
    window.dispatchEvent(new Event("vosi-merchants-updated"));
  };

  const deleteMerchant = (id: string) => {
    const updated = merchants.filter((merchant) => merchant.id !== id);
    setMerchants(updated);
    localStorage.setItem("vosi-merchants", JSON.stringify(updated));
    window.dispatchEvent(new Event("vosi-merchants-updated"));
  };

  const suspendUser = async (targetId: string) => {
    await supabase.from("suspensions").insert({ user_id: targetId });
    setSuspendedIds((ids) => {
      const next = [...new Set([...ids, targetId])];
      localStorage.setItem("vosi-suspended-ids", JSON.stringify(next));
      return next;
    });
  };

  const reactivateUser = async (targetId: string) => {
    await supabase.from("suspensions").delete().eq("user_id", targetId);
    setSuspendedIds((ids) => {
      const next = ids.filter((id) => id !== targetId);
      localStorage.setItem("vosi-suspended-ids", JSON.stringify(next));
      return next;
    });
  };
  const deleteStory = async (id:string) => {
    const {error}=await supabase.from("stories").delete().eq("id",id);
    if(error){setError(error.message);return;}
    setStories((items)=>items.filter((item)=>item.id!==id));
  };
  const deleteRemoteRoom = async (id:string) => {
    const {error}=await supabase.from("rooms").delete().eq("id",id);
    if(error){setError(error.message);return;}
    setAdminRooms((items)=>items.filter((item)=>item.id!==id));
  };
  const deleteCustomRoom=(id:string)=>{
    const next=customRooms.filter((room)=>room.id!==id);
    setCustomRooms(next);
    localStorage.setItem("vosi-custom-rooms",JSON.stringify(next));
  };
  const approveVerification=async (request:{userId:string;name:string;nick:string;photoUrl:string;path:string;createdAt:string;status:string})=>{
    const {error}=await supabase.from("profiles").update({verified:true}).eq("id",request.userId);
    if(error){setError(error.message);return;}
    const next=verifications.map((item)=>item.userId===request.userId?{...item,status:"aprobada"}:item);
    setVerifications(next);
    localStorage.setItem("vosi-verification-requests",JSON.stringify(next));
  };

  if (!unlocked) {
    return (
      <main className="admin-login">
        <section className="auth-dialog card">
          <ShieldCheck size={34} />
          <h1>Acceso protegido</h1>
          <form onSubmit={unlock}>
            <label>
              Contraseña
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                disabled={lockUntil > Date.now()}
              />
            </label>
            {error && <p className="admin-error">{error}</p>}
            <button className="primary-button full" type="submit" disabled={lockUntil > Date.now()}>
              Ingresar
            </button>
          </form>
        </section>
      </main>
    );
  }

  const pending = merchants.filter((merchant) => merchant.status === "pendiente");
  const active = merchants.filter((merchant) => merchant.status === "activo");

  return (
    <main className="admin-page">
      <header className="admin-heading">
        <div>
          <span className="eyebrow">
            <ShieldCheck size={13} /> GESTIÓN VOSI+
          </span>
          <h1>Administración</h1>
        </div>
        <button
          className="secondary-button"
          onClick={() => {
            sessionStorage.removeItem("vosi-admin");
            setUnlocked(false);
          }}
        >
          Cerrar acceso
        </button>
      </header>
      <div className="admin-tabs">
        <button className={tab === "comercios" ? "active" : ""} onClick={() => setTab("comercios")}>
          <Store size={16} /> Comercios y Cupones
        </button>
        <button className={tab === "reportes" ? "active" : ""} onClick={() => setTab("reportes")}>
          <UserRound size={16} /> Reportes de Usuarios
        </button>
        <button className={tab === "contenido" ? "active" : ""} onClick={() => setTab("contenido")}>
          <Trash2 size={16} /> Contenido
        </button>
        <button className={tab === "verificaciones" ? "active" : ""} onClick={() => setTab("verificaciones")}>
          <CheckCircle2 size={16} /> Verificaciones de Perfil
        </button>
      </div>
      {tab === "comercios" && (
        <>
          <section className="admin-section card">
            <div className="admin-section-title">
              <Store size={20} />
              <h2>Pendientes de aprobación</h2>
              <span>{pending.length}</span>
            </div>
            {pending.length === 0 ? (
              <p className="muted-copy">No hay solicitudes pendientes.</p>
            ) : (
              pending.map((merchant) => (
                <article className="admin-row" key={merchant.id}>
                  <div>
                    <strong>{merchant.name}</strong>
                    <p>
                      {merchant.city}, {merchant.province} · {merchant.plan}
                    </p>
                    {merchant.discount && (
                      <p className="merchant-coupon">
                        <TicketPercent size={14} /> {merchant.discount}
                      </p>
                    )}
                    {merchant.fecha_inicio && merchant.fecha_fin && (
                      <small>
                        Validez: {merchant.fecha_inicio} al {merchant.fecha_fin}
                      </small>
                    )}
                    <small>{merchant.paymentMode}</small>
                  </div>
                  <div className="admin-actions">
                    <button
                      className="primary-button"
                      onClick={() => updateMerchant(merchant.id, "activo")}
                    >
                      <CheckCircle2 size={16} />
                      Aprobar y Publicar
                    </button>
                    <button
                      className="secondary-button"
                      onClick={() => updateMerchant(merchant.id, "pausado")}
                    >
                      <PauseCircle size={16} />
                      Pausar
                    </button>
                    <button className="admin-delete" onClick={() => deleteMerchant(merchant.id)}>
                      <Trash2 size={16} />
                      Eliminar
                    </button>
                  </div>
                </article>
              ))
            )}
          </section>
          <section className="admin-section card">
            <div className="admin-section-title">
              <CheckCircle2 size={20} />
              <h2>Activos</h2>
              <span>{active.length}</span>
            </div>
            {active.length === 0 ? (
              <p className="muted-copy">Todavía no hay comercios publicados.</p>
            ) : (
              active.map((merchant) => (
                <article className="admin-row" key={merchant.id}>
                  <div>
                    <strong>{merchant.name}</strong>
                    <p>
                      {merchant.city}, {merchant.province} · {merchant.plan}
                    </p>
                    {merchant.discount && (
                      <p className="merchant-coupon">
                        <TicketPercent size={14} /> {merchant.discount}
                      </p>
                    )}
                    {merchant.fecha_inicio && merchant.fecha_fin && (
                      <small>
                        Validez: {merchant.fecha_inicio} al {merchant.fecha_fin}
                      </small>
                    )}
                  </div>
                  <div className="admin-actions">
                    <button
                      className="secondary-button"
                      onClick={() => updateMerchant(merchant.id, "pausado")}
                    >
                      <PauseCircle size={16} />
                      Pausar
                    </button>
                    <button className="admin-delete" onClick={() => deleteMerchant(merchant.id)}>
                      <Trash2 size={16} />
                      Eliminar
                    </button>
                  </div>
                </article>
              ))
            )}
          </section>
        </>
      )}
      {tab === "reportes" && (
        <section className="admin-section card">
          <div className="admin-section-title">
            <UserRound size={20} />
            <h2>Usuarios reportados</h2>
            <span>{reports.length}</span>
          </div>
          {reports.length === 0 ? (
            <p className="muted-copy">No hay mensajes o usuarios reportados.</p>
          ) : (
            reports.map((report) => (
              <article className={`admin-row ${suspendedIds.includes(report.target_id) ? "suspended-highlight" : ""}`} key={report.id}>
                <div>
                  <strong>Usuario: {report.target_id}</strong>
                  <p>{report.reason}</p>
                  <small>Reporte: {new Date(report.created_at).toLocaleString("es-AR")}</small>
                </div>
                <div className="admin-actions">
                  {suspendedIds.includes(report.target_id) ? (
                    <button
                      className="secondary-button"
                      onClick={() => reactivateUser(report.target_id)}
                    >
                      Reactivar cuenta
                    </button>
                  ) : (
                    <button
                      className="primary-button"
                      onClick={() => suspendUser(report.target_id)}
                    >
                      Suspender cuenta
                    </button>
                  )}
                </div>
              </article>
            ))
          )}
        </section>
      )}
      {tab === "contenido" && (
        <>
          <section className="admin-section card">
            <div className="admin-section-title"><Trash2 size={20}/><h2>Publicaciones y frases</h2><span>{stories.length}</span></div>
            {stories.map((story)=>(
              <article className="admin-row" key={story.id}>
                <div><strong>{story.tag}</strong><p>{story.body.slice(0,180)}</p></div>
                <button className="admin-delete" onClick={()=>deleteStory(story.id)}><Trash2 size={16}/>🗑️ Eliminar</button>
              </article>
            ))}
            {stories.length===0&&<p className="muted-copy">No hay publicaciones remotas.</p>}
          </section>
          <section className="admin-section card">
            <div className="admin-section-title"><Trash2 size={20}/><h2>Salas</h2><span>{adminRooms.length}</span></div>
            {adminRooms.map((room)=>(
              <article className="admin-row" key={room.id}>
                <strong>{room.name}</strong>
                <button className="admin-delete" onClick={()=>deleteRemoteRoom(room.id)}><Trash2 size={16}/>🗑️ Eliminar</button>
              </article>
            ))}
            {customRooms.map((room)=>(
              <article className="admin-row" key={room.id}>
                <strong>{room.name}</strong>
                <button className="admin-delete" onClick={()=>deleteCustomRoom(room.id)}><Trash2 size={16}/>🗑️ Eliminar sala</button>
              </article>
            ))}
            {adminRooms.length===0&&<p className="muted-copy">No hay salas remotas.</p>}
          </section>
        </>
      )}
      {tab === "verificaciones" && (
        <section className="admin-section card">
          <div className="admin-section-title"><CheckCircle2 size={20}/><h2>Verificaciones de Perfil</h2><span>{verifications.filter((item)=>item.status==="pendiente").length}</span></div>
          {verifications.map((item)=>(
            <article className="admin-row" key={item.userId}>
              <div>
                <strong>{item.name||item.nick||item.userId}</strong>
                <p>Enviada: {new Date(item.createdAt).toLocaleString("es-AR")}</p>
                {item.photoUrl && <img src={item.photoUrl} alt={`Selfie de verificación de ${item.name}`} className="verification-admin-photo"/>}
              </div>
              {item.status==="aprobada" ? (
                <span className="verified-status">✓ Perfil Verificado</span>
              ) : (
                <button className="primary-button" onClick={()=>approveVerification(item)}><CheckCircle2 size={16}/> Aprobar Verificación ✓</button>
              )}
            </article>
          ))}
          {verifications.length===0&&<p className="muted-copy">No hay solicitudes de verificación.</p>}
        </section>
      )}
    </main>
  );
}
