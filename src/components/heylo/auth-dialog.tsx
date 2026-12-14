import { useState,type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { X,Heart,ShieldCheck } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { lovable } from '@/integrations/lovable';
import { ageFromBirth,guidelines } from '@/lib/heylo-rules';
import { getVosiRegistrationFields } from '@/lib/heylo.functions';
import { useSession } from './session';
import { chatAvatars, saveChatIdentity } from '@/lib/chat-identity';

function nicknameChatName(chatName:string,name:string){
 return chatName.trim() || name.trim();
}
async function saveSafeProfile(userId:string,name:string,nick:string,avatar:string,birthDate:string,age:number,ageGroup:string){
 const richProfile={id:userId,full_name:name.trim(),nick:nick.trim(),avatar_url:avatar,birth_date:birthDate,age_group:ageGroup};
 const richResult=await supabase.from('profiles').upsert(richProfile as never,{onConflict:'id'});
 if(!richResult.error)return;
 console.error('[Vosi+] Error detallado del upsert extendido; reintentando con columnas básicas:',richResult.error);
 const fallbackResult=await supabase.from('profiles').upsert({id:userId,name:name.trim(),photo:avatar,age},{onConflict:'id'});
 if(fallbackResult.error)console.error('[Vosi+] Error detallado del upsert básico:',fallbackResult.error);
}
export function AuthDialog({onClose}:{onClose:()=>void}) {
 const {session,suspended}=useSession();const qc=useQueryClient();const [login,setLogin]=useState(true);const [name,setName]=useState('');const [chatName,setChatName]=useState('');const [chatAvatar,setChatAvatar]=useState(chatAvatars[0]?.url??'');const [dob,setDob]=useState('');const [email,setEmail]=useState('');const [password,setPassword]=useState('');const [ageAccepted,setAgeAccepted]=useState(false);const [sexualAccepted,setSexualAccepted]=useState(false);const [pautasAccepted,setPautasAccepted]=useState(false);const [notice,setNotice]=useState('');const [busy,setBusy]=useState(false);
 async function submit(e:FormEvent){e.preventDefault();setNotice('');
  if(!login){
   const lockUntil=Number(localStorage.getItem('vosi-under18-lock')??'0');
   if(lockUntil>Date.now()){setNotice('El registro está bloqueado temporalmente por intentar registrarte siendo menor de 18 años.');return;}
   const age=ageFromBirth(dob);
   if(age<18){const until=Date.now()+24*60*60*1000;localStorage.setItem('vosi-under18-lock',String(until));setNotice('Debés tener 18 años o más para crear una cuenta. El registro quedó bloqueado temporalmente.');return;}
   if(!ageAccepted||!sexualAccepted||!pautasAccepted){setNotice('Debés aceptar manualmente las tres declaraciones obligatorias.');return;}
  }
  setBusy(true);
  try{
   if(session){
    const acceptedAt=new Date().toISOString();
    const fields=getVosiRegistrationFields(dob,chatAvatar);
    const {error:registrationError}=await supabase.rpc('complete_registration',{dob,display_name:name,accepted:pautasAccepted&&ageAccepted&&sexualAccepted});
    if(registrationError)console.error('[Vosi+] Error detallado al completar registration:',registrationError);
    await saveSafeProfile(session.user.id,name,nicknameChatName(chatName,name),chatAvatar,dob,fields.age,fields.ageGroup);
    const {error:updateError}=await supabase.auth.updateUser({data:{name:name.trim(),nickname:nicknameChatName(chatName,name),birth_date:dob,age_group:fields.ageGroup,avatar:chatAvatar,age_declaration_accepted_at:acceptedAt,sexual_content_acceptance_at:acceptedAt,legal_acceptance_accepted:true}});
    if(updateError)console.error('[Vosi+] Error detallado al actualizar Auth:',updateError);
    saveChatIdentity(session.user.id,{nickname:nicknameChatName(chatName,name),avatar:chatAvatar});
    await qc.invalidateQueries({queryKey:['account']});
    onClose();
   }
   else if(login){
    const {data:loginData,error}=await supabase.auth.signInWithPassword({email,password});
    if(error){
     const duplicate=/already|registered|registrad/i.test(error.message);
     setNotice(duplicate?'Este correo ya está registrado. Tocá en Iniciar sesión.':error.message);return;
    }
    if(loginData.user){
     await saveSafeProfile(loginData.user.id,
      typeof loginData.user.user_metadata?.name==='string'?loginData.user.user_metadata.name:'Nueva amistad',
      typeof loginData.user.user_metadata?.nickname==='string'?loginData.user.user_metadata.nickname:'',
      typeof loginData.user.user_metadata?.avatar==='string'?loginData.user.user_metadata.avatar:chatAvatars[0]?.url??'',
      typeof loginData.user.user_metadata?.birth_date==='string'?loginData.user.user_metadata.birth_date:'',
      18,
      typeof loginData.user.user_metadata?.age_group==='string'?loginData.user.user_metadata.age_group:'young');
    }
    await qc.invalidateQueries();
    onClose();
   }
   else {
    const acceptedAt=new Date().toISOString();
    const fields=getVosiRegistrationFields(dob,chatAvatar);
    const {data,error}=await supabase.auth.signUp({email,password,options:{emailRedirectTo:window.location.origin,data:{name:name.trim(),nickname:nicknameChatName(chatName,name),birth_date:dob,age_group:fields.ageGroup,avatar:chatAvatar,accepted:true,age_declaration_accepted_at:acceptedAt,sexual_content_acceptance_at:acceptedAt,legal_acceptance_accepted:true}}});
    if(error){
     const duplicate=/already|registered|registrad/i.test(error.message);
     setNotice(duplicate?'Este correo ya está registrado. Tocá en Iniciar sesión.':error.message);return;
    }
    if(data.user?.identities && data.user.identities.length===0){setNotice('Este correo ya está registrado. Tocá en Iniciar sesión.');return;}
    let activeSession=data.session;
     if(!activeSession){
      const loginResult=await supabase.auth.signInWithPassword({email,password});
      activeSession=loginResult.data.session;
      if(loginResult.error){
       const duplicate=/already|registered|registrad/i.test(loginResult.error.message);
       setNotice(duplicate?'Este correo ya está registrado. Tocá en Iniciar sesión.':loginResult.error.message);return;
      }
     }
     if(!activeSession?.user)throw new Error('No pudimos iniciar tu sesión directamente. Intentá ingresar nuevamente.');
     const {error:registrationError}=await supabase.rpc('complete_registration',{dob,display_name:name,accepted:true});
     if(registrationError)console.error('[Vosi+] Error detallado al completar registration:',registrationError);
     await saveSafeProfile(activeSession.user.id,name,nicknameChatName(chatName,name),chatAvatar,dob,fields.age,fields.ageGroup);
     await supabase.auth.updateUser({data:{name:name.trim(),nickname:nicknameChatName(chatName,name),birth_date:dob,age_group:fields.ageGroup,avatar:chatAvatar,age_declaration_accepted_at:acceptedAt,sexual_content_acceptance_at:acceptedAt,legal_acceptance_accepted:true}});
    saveChatIdentity(activeSession.user.id,{nickname:nicknameChatName(chatName,name),avatar:chatAvatar});await qc.invalidateQueries({queryKey:['account']});onClose();
   }
  }catch(err){setNotice(err instanceof Error?err.message:'No pudimos continuar. Intentá nuevamente.');}finally{setBusy(false)}
 }
 async function social(){setBusy(true);const result=await lovable.auth.signInWithOAuth('google',{redirect_uri:window.location.origin});if(result.error)setNotice(result.error.message);else if(!result.redirected)setNotice('Ya ingresaste. Completá tu fecha de nacimiento y aceptá las pautas para participar.');setBusy(false)}
 return <div className="modal-backdrop" onClick={onClose}><section role="dialog" aria-modal="true" aria-labelledby="auth-title" className="auth-dialog" onClick={e=>e.stopPropagation()}><button className="icon-button close-dialog" aria-label="Cerrar registro" onClick={onClose}><X size={20}/></button><div className="dialog-icon"><Heart size={28}/></div> <h2 id="auth-title">{suspended?'Tu cuenta está en revisión':login?'Qué lindo verte de nuevo':session?'Un último paso para conectar':'Tu próxima amistad empieza acá'}</h2>{!suspended&&!session&&<div className="auth-mode-tabs" role="tablist" aria-label="Modo de acceso"><button type="button" role="tab" aria-selected={login} className={login?'active':''} onClick={()=>{setLogin(true);setNotice('')}}>Iniciar sesión</button><button type="button" role="tab" aria-selected={!login} className={!login?'active':''} onClick={()=>{setLogin(false);setNotice('')}}>Crear cuenta gratis</button></div>}<p>{suspended?'Tu cuenta recibió tres reportes de personas distintas y fue suspendida preventivamente.':'Vosi+ es gratis. Un espacio para ser vos y encontrar a otros.'}</p>{!suspended&&<><form onSubmit={submit}>{!login&&<><label>Tu nombre<input required minLength={2} maxLength={60} value={name} onChange={e=>setName(e.target.value)} placeholder="¿Cómo te llamás?" /></label><label>Seudónimo / Nick para las salas<input minLength={2} maxLength={30} value={chatName} onChange={e=>setChatName(e.target.value)} placeholder="Opcional · Ej. CaféConVos" /></label><label>Fecha de nacimiento<input type="date" required value={dob} onChange={e=>setDob(e.target.value)} /></label><small>Solo para mayores de 18 años. Tu fecha de nacimiento es privada.</small></>}{!session&&<><label>Correo electrónico<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="vos@ejemplo.com" /></label><label>Contraseña<input type="password" required minLength={8} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Al menos 8 caracteres" /></label></>}{!login&&<> <div className="chat-avatar-registration"><strong>Elegí tu avatar para las salas</strong><button type="button" className="secondary-button full" onClick={()=>setChatAvatar('')}>📷 Usar mi foto de perfil (sin avatar)</button> <div className="chat-avatar-grid grid grid-cols-4 sm:grid-cols-6 gap-2">{chatAvatars.map(avatar=><button type="button" key={avatar.name}  className={`text-black dark:text-white text-2xl flex items-center justify-center leading-none select-none opacity-100 ${chatAvatar===avatar.url?'active':''}`} onClick={()=>setChatAvatar(avatar.url)} aria-label={`Elegir avatar ${avatar.name}`}>  <span aria-hidden="true" style={{fontSize:"24px",lineHeight:"1",color:"#111827",opacity:1,display:"inline-block"}}>{avatar.emoji}</span></button>)}</div></div><div className="guideline-checks"><strong><ShieldCheck size={16}/> Declaraciones obligatorias</strong> <label><input type="checkbox" checked={ageAccepted} onChange={e=>setAgeAccepted(e.target.checked)} /><span>Declaro bajo juramento que soy mayor de 18 años.</span></label><label><input type="checkbox" checked={sexualAccepted} onChange={e=>setSexualAccepted(e.target.checked)} /><span>Acepto la prohibición absoluta de enviar o solicitar contenido sexual o íntimo.</span></label><label><input type="checkbox" checked={pautasAccepted} onChange={e=>setPautasAccepted(e.target.checked)} /><span>{guidelines.join(' ')}</span></label></div></>}{notice&&<p className="form-notice" role="status">{notice}</p>}<button className="primary-button full" disabled={busy}>{busy?'Un momento…':login?'Ingresar':session?'Completar mi registro':'Crear mi cuenta gratis'}</button></form>{!session&&<><div className="divider-label">o continuá con</div><div className="social-buttons"> <button className="secondary-button" disabled={busy} onClick={()=>social()}><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg> Continuar con Google</button></div></>}</>}<button className="text-button continue-visitor" onClick={onClose}>Seguir explorando como visitante</button></section></div>;
}
