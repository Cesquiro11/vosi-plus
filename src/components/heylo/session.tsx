import { createContext,useContext,useState,useEffect,type ReactNode } from 'react';
import { useQuery,useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { AuthDialog } from './auth-dialog';
type SessionContext = { session:Session|null; profile:{id:string;name:string;city:string;bio:string;intention:string;photo:string|null;age:number|null;verified:boolean}|null; ready:boolean; active:boolean; suspended:boolean; openAuth:()=>void; requireMember:(action:()=>void)=>void; signOut:()=>Promise<void> };
const Context = createContext<SessionContext|null>(null);
export function SessionProvider({children}:{children:ReactNode}) {
 const [session,setSession]=useState<Session|null>(null);const [ready,setReady]=useState(false);const [auth,setAuth]=useState(false);
 const qc=useQueryClient();const router=useRouter();const uid=session?.user.id;
 useEffect(()=>{
  supabase.auth.getSession().then(({data})=>{setSession(data.session);setReady(true)});
  const {data}=supabase.auth.onAuthStateChange((event,next)=>{
   if(event==='INITIAL_SESSION'){setSession(next);setReady(true);return;}
   if(!['SIGNED_IN','SIGNED_OUT','USER_UPDATED'].includes(event))return;
   setSession(next);router.invalidate();
   if(event!=='SIGNED_OUT')qc.invalidateQueries();
  });return()=>data.subscription.unsubscribe();
 },[qc,router]);
 const account=useQuery({queryKey:['account',uid],enabled:!!uid,queryFn:async()=>{
  const [profile,reg,susp]=await Promise.all([supabase.from('profiles').select('*').eq('id',uid!).maybeSingle(),supabase.from('registrations').select('user_id').eq('user_id',uid!).maybeSingle(),supabase.from('suspensions').select('user_id').eq('user_id',uid!).maybeSingle()]);
  if(profile.error||reg.error||susp.error)throw new Error('No pudimos cargar tu perfil');
  return {profile:profile.data,active:!!reg.data&&!susp.data,suspended:!!susp.data};
 }});
 const active=account.data?.active??false;
 const signOut=async()=>{await qc.cancelQueries();qc.clear();await supabase.auth.signOut();setAuth(false);await router.navigate({to:'/',replace:true})};
 return <Context.Provider value={{session,profile:account.data?.profile??null,active,suspended:account.data?.suspended??false,ready,openAuth:()=>setAuth(true),requireMember:(action)=>active?action():setAuth(true),signOut}}>{children}{auth&&<AuthDialog onClose={()=>setAuth(false)} />}</Context.Provider>;
}
export function useSession(){const value=useContext(Context);if(!value)throw new Error('Missing Vosi+ session');return value;}
