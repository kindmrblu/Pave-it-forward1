"use client";

import Link from "next/link";
import { type FormEvent, useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Invitation = { id:string; email:string; created_at:string; expires_at:string; accepted_at:string|null; revoked_at:string|null };

export default function InvitationsPage(){
 const [isAdmin,setIsAdmin]=useState(false),[checked,setChecked]=useState(false);
 const [email,setEmail]=useState(""),[items,setItems]=useState<Invitation[]>([]);
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 const load=useCallback(async()=>{
  if(!supabase)return;
  const {data,error:loadError}=await supabase.rpc("list_paver_invitations");
  if(loadError){setError(loadError.message);return;}
  setItems((data||[]) as Invitation[]);
 },[]);
 useEffect(()=>{
  const client=supabase;
  if(!client){setChecked(true);return;}
  client.auth.getUser().then(async({data})=>{
   const admin=data.user?.app_metadata?.role==="admin";setIsAdmin(admin);setChecked(true);if(admin)await load();
  });
  const {data:{subscription}}=client.auth.onAuthStateChange((_event,session)=>{
   const admin=session?.user?.app_metadata?.role==="admin";setIsAdmin(admin);setChecked(true);if(admin)void load();else setItems([]);
  });
  return()=>subscription.unsubscribe();
 },[load]);
 async function invite(e:FormEvent){
  e.preventDefault();if(!supabase||!isAdmin)return;
  setBusy(true);setError("");setNotice("");
  const {data,error:inviteError}=await supabase.rpc("create_paver_invitation",{p_email:email});
  setBusy(false);if(inviteError){setError(inviteError.message);return;}
  const invited=(data||[])[0] as Invitation|undefined;setEmail("");
  setNotice(invited?"Invitation reserved for "+invited.email+". Ask them to sign in using this exact email address within 30 days.":"Invitation created.");
  await load();
 }
 async function revoke(id:string){
  if(!supabase||!isAdmin)return;
  setBusy(true);setError("");setNotice("");
  const {data,error:revokeError}=await supabase.rpc("revoke_paver_invitation",{p_invitation_id:id});
  setBusy(false);if(revokeError){setError(revokeError.message);return;}
  if(!data){setError("That invitation could not be revoked. It may already have been accepted.");return;}
  setNotice("Pending invitation revoked.");await load();
 }
 function status(item:Invitation){
  if(item.accepted_at)return "Accepted";
  if(item.revoked_at)return "Revoked";
  if(new Date(item.expires_at).getTime()<Date.now())return "Expired";
  return "Pending";
 }
 return <main style={{minHeight:"100vh",background:"#F5F8FC",color:"#102A43",padding:"0 max(18px,calc((100vw - 900px)/2))",fontFamily:"Arial,sans-serif"}}>
  <header style={{height:70,display:"flex",alignItems:"center",justifyContent:"space-between",borderBottom:"1px solid #DCE6F1"}}>
   <Link href="/" style={{fontWeight:900,color:"#102A43",textDecoration:"none"}}>✳ PAVE IT FORWARD</Link>
   <nav style={{display:"flex",gap:18}}><Link href="/admin">Moderation</Link><Link href="/">Community</Link></nav>
  </header>
  <section style={{padding:"42px 0 24px"}}><span style={{fontSize:10,letterSpacing:".16em",fontWeight:900,color:"#2563EB"}}>PRIVATE FIRST RELEASE</span><h1 style={{fontSize:48,letterSpacing:"-.05em",margin:"10px 0"}}>Member invitations</h1><p>After the Supabase Auth Hook is enabled, only email addresses you approve can create new Pave It Forward accounts.</p></section>
  {!checked?<p>Checking administrator access…</p>:!isAdmin?<section style={{background:"white",border:"1px solid #DCE6F1",borderRadius:15,padding:22}}><h2>Administrator access required</h2><p>Only the trusted project administrator can create or revoke invitations. The signup restriction still requires the Supabase Auth Hook to be enabled in the project dashboard.</p><Link href="/">Return to community</Link></section>:<>
   {notice&&<p role="status" style={{padding:12,background:"#EAF3FF",color:"#17436B",borderRadius:9}}>{notice}</p>}
   {error&&<p role="alert" style={{padding:12,background:"#FFF0ED",color:"#A33E2D",borderRadius:9}}>{error}</p>}
   <section style={{background:"white",border:"1px solid #DCE6F1",borderRadius:15,padding:22,margin:"12px 0"}}>
    <h2>Invite a member</h2><p>Enter the exact email address the person will use to sign in. Invitations expire after 30 days and can only be accepted once.</p>
    <form onSubmit={invite}><label htmlFor="invite-email">Email address</label><div style={{display:"flex",gap:10,flexWrap:"wrap"}}><input id="invite-email" type="email" required maxLength={254} value={email} onChange={e=>setEmail(e.target.value)} placeholder="person@example.com" style={{flex:"1 1 240px",padding:12,border:"1px solid #DCE6F1",borderRadius:9}}/><button disabled={busy} style={{padding:"12px 16px",background:"#2563EB",color:"white",border:0,borderRadius:9,fontWeight:800}}>{busy?"Saving…":"Create invitation"}</button></div></form>
   </section>
   <section style={{marginTop:30}}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><h2>Invitation history</h2><button onClick={load}>Refresh</button></div>
    {items.length===0?<p>No invitations have been created yet.</p>:items.map(item=><article key={item.id} style={{background:"white",border:"1px solid #DCE6F1",borderRadius:12,padding:18,margin:"10px 0",display:"flex",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}>
     <div><strong>{item.email}</strong><p>Created {new Date(item.created_at).toLocaleDateString()} · Expires {new Date(item.expires_at).toLocaleDateString()}</p></div>
     <div><strong>{status(item)}</strong>{status(item)==="Pending"&&<button disabled={busy} onClick={()=>revoke(item.id)} style={{marginLeft:12}}>Revoke</button>}</div>
    </article>)}
   </section>
   <p style={{fontSize:12,color:"#718096",lineHeight:1.6}}>An invitation authorizes account creation for that email address. It does not grant moderator or administrator privileges.</p>
  </>}
  <footer style={{borderTop:"1px solid #DCE6F1",textAlign:"center",padding:"26px 0 40px",color:"#526579",fontSize:12}}>Goodness has a destination. Every deed leaves a footprint.</footer>
 </main>;
}
