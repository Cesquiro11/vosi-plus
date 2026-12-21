import { useEffect, useRef, useState } from 'react';
import { useRouterState } from '@tanstack/react-router';
import { createPortal } from 'react-dom';
import { useQuery } from '@tanstack/react-query';
import { MoreHorizontal,Flag,Ban,ShieldCheck,X,Heart,Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { imageUrl,type Person } from '@/lib/heylo-data';
import { reportReasons,guidelines } from '@/lib/heylo-rules';
import type { EffectiveUserIdentity } from '@/lib/heylo.functions';
import { useSession } from './session';
export function SignedPhoto({photo,name,width,height,className='',bucket='avatars'}:{photo:string|null;name:string;width:number;height:number;className?:string;bucket?:string}){
 const {active}=useSession();const url=imageUrl(photo);const privatePhoto=!!photo&&url===photo&&!photo.startsWith('https://')&&!photo.startsWith('/__l5e/');
 const signed=useQuery({queryKey:['photo',bucket,photo],enabled:privatePhoto&&active,queryFn:async()=>{const {data,error}=await supabase.storage.from(bucket).createSignedUrl(photo!,1800);if(error)throw error;return data.signedUrl},staleTime:20*60*1000});
 const src=privatePhoto?signed.data:url;
 return src?<img src={src} alt={name} width={width} height={height} loading="lazy" className={className}/>:<div className={`photo-placeholder ${className}`} aria-label={name}>{name.slice(0,1)}</div>;
}
export function Avatar({person,size=44,blur=false}:{person:Pick<Person,'name'|'photo'>;size?:number;blur?:boolean}){return <div className={`avatar ${blur?'visitor-blur':''}`} style={{width:size,height:size}}><SignedPhoto photo={person.photo} name={person.name} width={size} height={size}/></div>}
export function EffectiveIdentityAvatar({identity,name,size=36,className=''}:{identity:EffectiveUserIdentity;name:string;size?:number;className?:string}){
 const classes=`effective-identity-avatar ${className}`.trim();
 if(identity?.type==='avatar'){
  const isImage=/^(https?:|data:image\/|\/)/.test(identity.value);
  return <span className={classes} style={{width:size,height:size}} aria-label={`Avatar de ${name}`}>
   {isImage?<img src={identity.value} alt="" width={size} height={size}/>:identity.value}
  </span>;
 }
 return <span className={classes} style={{width:size,height:size}} aria-label={`Foto de ${name}`}>
  {identity?.value
   ? <SignedPhoto photo={identity.value} name={name} width={size} height={size} className="effective-identity-photo"/>
   : name.slice(0,1)}
 </span>;
}
export const inspirationalQuotes=[
 {text:'Una amistad sincera hace más livianos los días difíciles y más grandes las alegrías.',author:'Francis Bacon · adaptación libre'},
 {text:'Compartir una charla con alguien que nos comprende puede cambiar el rumbo del día.',author:'Elbert Hubbard · adaptación libre'},
 {text:'A veces, un paso acompañado nos lleva más lejos que muchos pasos en soledad.',author:'Helen Keller · adaptación libre'},
 {text:'La amistad empieza cuando descubrimos que no somos los únicos mirando el mismo horizonte.',author:'C. S. Lewis · reflexión inspirada'},
 {text:'Escuchar con respeto también es una forma de ofrecer compañía.',author:'Carl Rogers · reflexión inspirada'},
 {text:'Una palabra amable puede quedarse en el corazón mucho después de la conversación.',author:'Maya Angelou · reflexión inspirada'},
 {text:'Un buen café se disfruta más cuando hay una historia para compartir.',author:'Proverbio popular'},
 {text:'La mesa se vuelve encuentro cuando cada persona tiene lugar para hablar.',author:'Proverbio popular'},
 {text:'La compañía no siempre resuelve todo, pero puede hacer que nada pese tanto.',author:'Vosi+'},
 {text:'Cada conversación amable puede ser el comienzo de una amistad inesperada.',author:'Vosi+'},
] as const;
function nextQuoteIndex(current:number){
 const offset=1+Math.floor(Math.random()*(inspirationalQuotes.length-1));
 return (current+offset)%inspirationalQuotes.length;
}
export function useInspirationalQuote(){
 const route=useRouterState({select:(state)=>state.location.href});
 const [index,setIndex]=useState(()=>Math.floor(Math.random()*inspirationalQuotes.length));
 const previousRoute=useRef(route);
 useEffect(()=>{
  if(previousRoute.current!==route)setIndex((current)=>nextQuoteIndex(current));
  previousRoute.current=route;
  const timer=window.setInterval(()=>setIndex((current)=>nextQuoteIndex(current)),30_000);
  return()=>window.clearInterval(timer);
 },[route]);
 return inspirationalQuotes[index]!;
}
export function InspirationalQuoteCard({className=''}:{className?:string}){
 const quote=useInspirationalQuote();
 return <div className={`daily-card ${className}`.trim()}>
  <span className="eyebrow"><Sparkles size={14} /> UN RESPIRO PARA TU DÍA</span>
  <span className="quote-mark" aria-hidden="true">“</span>
  <blockquote>{quote.text}</blockquote>
  <div className="quote-line" />
  <small className="quote-author">{quote.author}</small>
  <p>Y acá, siempre hay alguien. <Heart size={12} /></p>
 </div>;
}
export function Verified(){return <ShieldCheck size={15} className="verified-icon" aria-label="Perfil verificado"/>}
export function GuidelinesDialog({onClose}:{onClose:()=>void}){return <div className="modal-backdrop" onClick={onClose}><section role="dialog" aria-modal="true" aria-labelledby="guidelines-title" className="auth-dialog" onClick={e=>e.stopPropagation()}><button className="icon-button close-dialog" onClick={onClose} aria-label="Cerrar pautas"><X size={20}/></button><div className="dialog-icon"><ShieldCheck size={30}/></div><h2 id="guidelines-title">Un lugar seguro para todos</h2><p>Las buenas conversaciones empiezan con respeto.</p>{guidelines.map((g,i)=><div className="guideline-item" key={g}><span>{i+1}</span><p>{g}</p></div>)}<p>Solo para mayores de 18 años. Tres reportes de personas distintas activan una suspensión preventiva. La insignia de verificación no se obtiene automáticamente.</p><button className="primary-button full" onClick={onClose}>Entendido, nos cuidamos</button></section></div>}
export function SafetyMenu({
  targetId,
  name,
  messageId,
  onDelete,
  deleteLabel = '🗑️ Eliminar',
  mobileCentered = false,
}: {
  targetId: string;
  name: string;
  messageId?: string;
  onDelete?: () => void;
  deleteLabel?: string;
  mobileCentered?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [report, setReport] = useState(false);
  const { session, requireMember } = useSession();
  const demo = !targetId.includes('-');

  async function block() {
    if (demo) {
      toast.info('Este es un perfil de ejemplo. No es una cuenta real.');
      return;
    }
    const { error } = await supabase.from('blocks').insert({ user_id: session!.user.id, blocked_id: targetId });
    if (error) toast.error('No se pudo bloquear este perfil.');
    else {
      toast.success('Perfil bloqueado. Ya no podrán enviarse mensajes.');
      setOpen(false);
    }
  }

  async function sendReport(reason: string) {
    if (demo) {
      toast.info('Este es un perfil de ejemplo. No se generan reportes reales.');
      setReport(false);
      return;
    }
    const { error } = await supabase.from('reports').insert({
      reporter_id: session!.user.id,
      target_id: targetId,
      reason,
      ...(messageId ? { message_id: messageId } : {}),
    });
    if (error) {
      toast.error(error.code === '23505' ? 'Ya reportaste esta cuenta.' : 'No se pudo enviar el reporte.');
      return;
    }
    const { data } = await supabase.from('reports').select('reporter_id,reason').eq('target_id', targetId);
    const relevant = (data ?? []).filter((row) => row.reason === reason);
    const distinct = new Set(relevant.map((row) => row.reporter_id)).size;
    const shouldSuspend =
      (reason === 'Posible menor de edad' && distinct >= 1) ||
      (reason === 'Contenido sexual / íntimo' && distinct >= 2);
    if (shouldSuspend) {
      await supabase.from('suspensions').insert({ user_id: targetId }).catch(() => undefined);
      try {
        const saved = JSON.parse(localStorage.getItem('vosi-suspended-ids') ?? '[]') as string[];
        localStorage.setItem('vosi-suspended-ids', JSON.stringify([...new Set([...saved, targetId])]));
      } catch {}
      toast.error('Cuenta suspendida preventivamente por el reporte.');
    } else {
      toast.success('Reporte recibido. Gracias por cuidar la comunidad.');
    }
    setReport(false);
    setOpen(false);
  }

  const actions = (
    <>
      {onDelete && (
        <button type="button" onClick={() => { setOpen(false); onDelete(); }}>
          {deleteLabel}
        </button>
      )}
      <button type="button" onClick={() => { setOpen(false); requireMember(() => void block()); }}>
        <Ban size={15} />Bloquear
      </button>
      <button type="button" onClick={() => { setOpen(false); requireMember(() => setReport(true)); }}>
        <Flag size={15} />Reportar
      </button>
      <button type="button" onClick={() => setOpen(false)}>Cerrar</button>
    </>
  );
  const menuClass =
    'menu-panel left-auto right-0 sm:left-0 min-w-[175px] max-w-[calc(100vw-2rem)] z-50';
    const mobileMenu =
    mobileCentered && open && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            role="presentation"
            onClick={() => setOpen(false)}
          >
            <div
              className="w-[240px] max-w-[calc(100vw-2rem)] rounded-2xl border bg-white dark:bg-zinc-900 p-2 shadow-2xl flex flex-col gap-1 [&>button]:w-full [&>button]:flex [&>button]:items-center [&>button]:gap-2.5 [&>button]:px-3 [&>button]:py-2.5 [&>button]:rounded-xl [&>button]:text-left [&>button]:text-sm [&>button]:font-medium hover:[&>button]:bg-muted"
              role="menu"
              aria-label={`Acciones de ${name}`}
              onClick={(event) => event.stopPropagation()}
            >
              {actions}
            </div>
          </div>,
          document.body,
        )
      : null;


  return (
    <div className="safety-menu">
      <button className="icon-button" aria-label={`Opciones de ${name}`} onClick={() => setOpen(!open)}>
        <MoreHorizontal size={20} />
      </button>
      {mobileCentered ? (
        mobileMenu
      ) : (
        open && <div className={menuClass}>{actions}</div>
      )}
      {report && (
        <div className="modal-backdrop" onClick={() => setReport(false)}>
          <section className="auth-dialog" role="dialog" aria-modal="true" aria-label="Reportar cuenta" onClick={(event) => event.stopPropagation()}>
            <h2>¿Qué pasó?</h2>
            <p>Elegí el motivo de tu reporte. Tu identidad no se comparte con esta persona.</p>
            {reportReasons.map((reason) => (
              <button className="report-reason" key={reason} onClick={() => void sendReport(reason)}>
                {reason}
              </button>
            ))}
            <button className="text-button" onClick={() => setReport(false)}>Cancelar</button>
          </section>
        </div>
      )}
    </div>
  );
}
export function PageError(){return <div className="empty-state"><h2>No pudimos cargar este espacio</h2><p>Probá recargar la página en unos instantes.</p><button className="primary-button" onClick={()=>window.location.reload()}>Volver a intentar</button></div>}
