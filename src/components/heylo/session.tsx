import { createContext,useContext,useState,useEffect,type ReactNode } from 'react';
import { useQuery,useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { AuthDialog } from './auth-dialog';
type SessionContext = { session:Session|null; profile:{id:string;name:string;city:string;bio:string;intention:string;photo:string|null;avatar:string|null;age:number|null;verified:boolean}|null; ready:boolean; active:boolean; suspended:boolean; openAuth:()=>void; requireMember:(action:()=>void)=>void; signOut:()=>Promise<void> };
const Context = createContext<SessionContext|null>(null);

async function ensureBasicProfile(user:Session['user']){
 const metadata=user.user_metadata ?? {};
 const name=typeof metadata.name==='string'&&metadata.name.trim()?metadata.name.trim():'Nueva amistad';
 const nickname=typeof metadata.nickname==='string'&&metadata.nickname.trim()?metadata.nickname.trim():name;
 const avatar=typeof metadata.avatar==='string'?metadata.avatar:null;
 const birthDate=typeof metadata.birth_date==='string'?metadata.birth_date:null;
 const ageGroup=typeof metadata.age_group==='string'?metadata.age_group:null;
 if(birthDate){
  const {error:registrationError}=await supabase.rpc('complete_registration',{dob:birthDate,display_name:name,accepted:true});
  if(registrationError)console.error('[Vosi+] Error al completar la registration:',registrationError);
 }
 const rich=await supabase.from('profiles').upsert({
  id:user.id,
  full_name:name,
  nick:nickname,
  avatar_url:avatar,
  birth_date:birthDate,
  age_group:ageGroup,
 } as never,{onConflict:'id'});
 if(!rich.error)return;
 console.error('[Vosi+] No se pudo crear el perfil con columnas extendidas; usando columnas básicas:',rich.error);
 const fallback=await supabase.from('profiles').upsert({
  id:user.id,
  name,
  photo:avatar,
 } as never,{onConflict:'id'});
 if(fallback.error)console.error('[Vosi+] Error al crear el perfil básico:',fallback.error);
}

export function SessionProvider({children}:{children:ReactNode}) {
 const [session,setSession]=useState<Session|null>(null);const [ready,setReady]=useState(false);const [auth,setAuth]=useState(false);
 const qc=useQueryClient();const router=useRouter();const uid=session?.user.id;
 useEffect(()=>{
  const refreshProfile=()=>{void qc.invalidateQueries({queryKey:['account',uid]});};
  window.addEventListener('vosi-profile-updated',refreshProfile);
  return()=>window.removeEventListener('vosi-profile-updated',refreshProfile);
 },[qc,uid]);
 useEffect(()=>{
  supabase.auth.getSession().then(async ({data})=>{
   setSession(data.session);
   if(data.session?.user)await ensureBasicProfile(data.session.user);
   setReady(true);
   await qc.invalidateQueries();
   router.invalidate();
  });
  const {data}=supabase.auth.onAuthStateChange((event,next)=>{
   if(event==='INITIAL_SESSION'){
    setSession(next);
    setReady(true);
    if(next?.user)void ensureBasicProfile(next.user).finally(()=>{qc.invalidateQueries();router.invalidate();});
    return;
   }
   if(!['SIGNED_IN','SIGNED_OUT','USER_UPDATED'].includes(event))return;
   setSession(next);router.invalidate();
   if(event!=='SIGNED_OUT'){
    if(next?.user)void ensureBasicProfile(next.user).finally(()=>qc.invalidateQueries());
    else qc.invalidateQueries();
   }
  });return()=>data.subscription.unsubscribe();
 },[qc,router]);
 const account=useQuery({queryKey:['account',uid],enabled:!!uid,queryFn:async()=>{
  if(session?.user)await ensureBasicProfile(session.user);
  const [profile,susp]=await Promise.all([supabase.from('profiles').select('*').eq('id',uid!).maybeSingle(),supabase.from('suspensions').select('user_id').eq('user_id',uid!).maybeSingle()]);
  if(profile.error)console.error('[Vosi+] Error al cargar el perfil:',profile.error);
  if(susp.error)throw new Error('No pudimos cargar tu perfil');
  const metadata=session?.user.user_metadata ?? {};
  const normalizedProfile={
   id:uid!,
   name:profile.data?.name ?? (typeof metadata.name==='string'?metadata.name:'Nueva amistad'),
   city:profile.data?.city ?? '',
   bio:profile.data?.bio ?? '',
   intention:profile.data?.intention ?? 'Amistad',
   photo:(typeof metadata.photo_url==='string'?metadata.photo_url:null) ?? profile.data?.photo ?? null,
   avatar:typeof metadata.avatar==='string'?metadata.avatar:(profile.data as {avatar_url?:string|null}|null)?.avatar_url??null,
   age:profile.data?.age ?? null,
   verified:profile.data?.verified ?? false,
  };
  return {profile:normalizedProfile,active:!!session?.user&&!susp.data,suspended:!!susp.data};
 }});
 const active=account.data?.active??false;
 const signOut=async()=>{await qc.cancelQueries();qc.clear();await supabase.auth.signOut();setAuth(false);await router.navigate({to:'/',replace:true})};
 return <Context.Provider value={{session,profile:account.data?.profile??null,active,suspended:account.data?.suspended??false,ready,openAuth:()=>setAuth(true),requireMember:(action)=>active?action():setAuth(true),signOut}}>{children}{auth&&<AuthDialog onClose={()=>setAuth(false)} />}</Context.Provider>;
}
export function useSession(){const value=useContext(Context);if(!value)throw new Error('Missing Vosi+ session');return value;}
