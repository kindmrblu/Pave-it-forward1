"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Connection={id:string;requester_id:string;recipient_id:string;intro_message:string;status:"pending"|"accepted"|"declined"|"blocked";created_at:string;responded_at:string|null};
type Message={id:string;connection_id:string;sender_id:string;body:string;created_at:string;read_at:string|null};
type Profile={user_id:string;display_name:string;headline:string|null;city:string|null;state_region:string|null;country:string|null};

export default function ConnectionsPage(){
 const [user,setUser]=useState<any>(null);
 const [connections,setConnections]=useState<Connection[]>([]);
 const [profiles,setProfiles]=useState<Record<string,Profile>>({});
 const [selected,setSelected]=useState<Connection|null>(null);
 const [messages,setMessages]=useState<Message[]>([]);
 const [draft,setDraft]=useState("");
 const [busy,setBusy]=useState(false);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");

 const loadConnections=useCallback(async()=>{
  const client=supabase;
  if(!client||!user)return;
  setLoading(true);setError("");
  const {data,error:loadError}=await client.from("paver_pal_connections")
   .select("id,requester_id,recipient_id,intro_message,status,created_at,responded_at")
   .or("requester_id.eq."+user.id+",recipient_id.eq."+user.id)
   .order("created_at",{ascending:false});
  if(loadError){setError(loadError.message);setLoading(false);return;}
  const rows=(data||[]) as Connection[];
  setConnections(rows);
  const ids=Array.from(new Set(rows.map(c=>c.requester_id===user.id?c.recipient_id:c.requester_id)));
  if(ids.length){
   const {data:people,error:peopleError}=await client.from("paver_profiles")
    .select("user_id,display_name,headline,city,state_region,country").in("user_id",ids);
   if(!peopleError){
    const map:Record<string,Profile>={};
    for(const p of (people||[]) as Profile[])map[p.user_id]=p;
    setProfiles(map);
   }
  }
  setLoading(false);
 },[user?.id]);

 useEffect(()=>{
  const client=supabase;
  if(!client)return;
  client.auth.getUser().then(({data})=>setUser(data.user||null));
  const {data:{subscription}}=client.auth.onAuthStateChange((_event,session)=>setUser(session?.user||null));
  return()=>subscription.unsubscribe();
 },[]);

 useEffect(()=>{if(user)void loadConnections();else{setConnections([]);setLoading(false);}},[user?.id,loadConnections]);

 async function openConversation(connection:Connection){
  if(!supabase||!user||connection.status!=="accepted")return;
  setSelected(connection);setDraft("");setError("");setNotice("");
  const {data,error:messageError}=await supabase.from("paver_pal_messages")
   .select("id,connection_id,sender_id,body,created_at,read_at")
   .eq("connection_id",connection.id).order("created_at",{ascending:true});
  if(messageError){setError(messageError.message);return;}
  const rows=(data||[]) as Message[];
  setMessages(rows);
  const unread=rows.filter(m=>m.sender_id!==user.id&&!m.read_at).map(m=>m.id);
  if(unread.length){
   await supabase.from("paver_pal_messages").update({read_at:new Date().toISOString()}).in("id",unread);
   setMessages(current=>current.map(m=>unread.includes(m.id)?{...m,read_at:new Date().toISOString()}:m));
  }
 }

 async function respond(connection:Connection,decision:"accepted"|"declined"){
  if(!supabase||!user)return;
  setBusy(true);setError("");setNotice("");
  const {data:updated,error:responseError}=await supabase.from("paver_pal_connections")
   .update({status:decision,responded_at:new Date().toISOString()})
   .eq("id",connection.id).eq("status","pending").select("id").maybeSingle();
  setBusy(false);
  if(responseError){setError(responseError.message);return;}
  if(!updated){setError("This request was already answered. Refresh your connections.");await loadConnections();return;}
  setNotice(decision==="accepted"?"Connection accepted. You can now message this Paver.":"Connection request declined.");
  await loadConnections();
 }

 async function sendMessage(e:React.FormEvent){
  e.preventDefault();
  if(!supabase||!user||!selected||!draft.trim())return;
  setBusy(true);setError("");
  const {error:sendError}=await supabase.from("paver_pal_messages").insert({
   connection_id:selected.id,sender_id:user.id,body:draft.trim()
  });
  setBusy(false);
  if(sendError){setError(sendError.message);return;}
  setDraft("");
  const {data}=await supabase.from("paver_pal_messages")
   .select("id,connection_id,sender_id,body,created_at,read_at")
   .eq("connection_id",selected.id).order("created_at",{ascending:true});
  setMessages((data||[]) as Message[]);
 }

 function personName(c:Connection){
  const id=c.requester_id===user?.id?c.recipient_id:c.requester_id;
  return profiles[id]?.display_name||"Community Paver";
 }
 function personPlace(c:Connection){
  const id=c.requester_id===user?.id?c.recipient_id:c.requester_id;
  const p=profiles[id];
  return [p?.city,p?.state_region,p?.country].filter(Boolean).join(", ");
 }

 return <main className="connections-shell">
  <header><Link href="/">✳ PAVE IT FORWARD</Link><nav><Link href="/world">Paver Network</Link><Link href="/university">Paver University</Link><Link href="/profile">My profile</Link></nav></header>
  <section className="intro"><span>PEER-TO-PEER SUPPORT</span><h1>Pavers helping Pavers.</h1><p>Build trusted connections, share knowledge and resources, and keep the good moving forward.</p></section>
  {!user?<section className="empty"><h2>Sign in to view your connections.</h2><p>Connection requests and messages are private to the people involved.</p><Link href="/">Go to sign in</Link></section>:<div className="workspace">
   <section className="requests"><div className="section-head"><h2>My connections</h2><button onClick={loadConnections} disabled={loading}>Refresh</button></div>
   {loading?<p className="muted">Loading your connections…</p>:connections.length===0?<p className="muted">No connections yet. Find discoverable Pavers in the network and send a connection request.</p>:connections.map(c=><article key={c.id} className={"connection "+(selected?.id===c.id?"chosen":"")}>
    <div className="person-mark">✳</div><div className="person-info"><b>{personName(c)}</b><small>{personPlace(c)}</small><p>{c.intro_message}</p><span className={"status "+c.status}>{c.status==="pending"?(c.recipient_id===user.id?"INCOMING REQUEST":"REQUEST SENT"):c.status.toUpperCase()}</span></div>
    <div className="connection-actions">{c.status==="pending"&&c.recipient_id===user.id?<><button disabled={busy} onClick={()=>respond(c,"accepted")}>Accept</button><button className="secondary" disabled={busy} onClick={()=>respond(c,"declined")}>Decline</button></>:c.status==="accepted"?<button onClick={()=>openConversation(c)}>Message</button>:null}</div>
   </article>)}</section>
   <section className="chat"><div className="chat-head"><div><span>PRIVATE CONVERSATION</span><h2>{selected?personName(selected):"Choose an accepted connection"}</h2></div>{selected&&<button className="secondary" onClick={()=>{setSelected(null);setMessages([]);}}>Close</button>}</div>
    {selected?<><div className="messages">{messages.length===0?<p className="muted">This connection is open. Send a respectful first message to start coordinating support.</p>:messages.map(m=><div key={m.id} className={"message "+(m.sender_id===user.id?"mine":"theirs")}><p>{m.body}</p><small>{new Date(m.created_at).toLocaleString()}</small></div>)}</div><form onSubmit={sendMessage}><textarea value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Write a message…" maxLength={2000} required/><button disabled={busy||!draft.trim()}>{busy?"Sending…":"Send message"}</button></form></>:<div className="chat-placeholder"><span>✳</span><p>Accept a request or choose an accepted Paver connection to begin a private conversation.</p></div>}
   </section>
  </div>}
  {notice&&<p className="notice" role="status">{notice}</p>}{error&&<p className="error" role="alert">{error}</p>}
  <footer>Goodness has a destination. Every deed leaves a footprint.</footer>
  <style jsx>{`
   .connections-shell{min-height:100vh;background:#F5F8FC;color:#102A43;padding:0 max(18px,calc((100vw - 1120px)/2));font-family:Arial,sans-serif}
   header{height:72px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #DCE6F1}header a{color:#102A43;text-decoration:none;font-size:13px;font-weight:900}nav{display:flex;gap:18px}nav a{color:#526579;font-weight:700}
   .intro{padding:40px 0 25px}.intro span,.chat-head span{font-size:10px;letter-spacing:.16em;font-weight:900;color:#2563EB}.intro h1{font-size:clamp(36px,5vw,56px);letter-spacing:-.05em;margin:10px 0}.intro p{color:#526579;line-height:1.6}
   .workspace{display:grid;grid-template-columns:.9fr 1.1fr;gap:18px}.requests,.chat,.empty{background:white;border:1px solid #DCE6F1;border-radius:16px;padding:20px;min-height:420px}.section-head,.chat-head{display:flex;align-items:center;justify-content:space-between;gap:12px}.section-head h2,.chat-head h2{font-size:20px;margin:0}.section-head button,.chat-head button,.connection-actions button,.chat form button{border:0;background:#2563EB;color:white;border-radius:9px;padding:10px 13px;font-weight:800;cursor:pointer}.connection{display:flex;gap:12px;align-items:flex-start;padding:16px 0;border-top:1px solid #EAF3FF;margin-top:13px}.connection.chosen{background:#F5F8FC;margin-left:-8px;margin-right:-8px;padding:14px 8px;border-radius:10px}.person-mark{width:38px;height:38px;flex:0 0 38px;display:grid;place-items:center;background:#EAF3FF;color:#2563EB;border-radius:11px}.person-info{min-width:0;flex:1}.person-info b{font-size:14px}.person-info small{display:block;color:#718096;font-size:10px;margin:4px 0}.person-info p{font-size:12px;line-height:1.5;color:#526579;margin:7px 0}.status{font-size:9px;font-weight:900;letter-spacing:.1em}.status.pending{color:#A36A00}.status.accepted{color:#16734B}.status.declined,.status.blocked{color:#718096}.connection-actions{display:flex;flex-direction:column;gap:6px}.connection-actions button{font-size:10px;padding:8px 10px}.connection-actions .secondary,.chat-head .secondary{background:#EAF3FF;color:#17436B}.chat{display:flex;flex-direction:column}.chat-head{padding-bottom:15px;border-bottom:1px solid #EAF3FF}.chat-head h2{margin-top:6px}.messages{flex:1;overflow:auto;max-height:440px;padding:14px 0;display:flex;flex-direction:column;gap:10px}.message{max-width:82%;padding:11px 13px;border-radius:13px}.message p{font-size:13px;line-height:1.55;margin:0}.message small{display:block;font-size:9px;margin-top:6px;opacity:.7}.message.mine{align-self:flex-end;background:#102A43;color:white}.message.theirs{align-self:flex-start;background:#EAF3FF;color:#102A43}.chat form{display:flex;gap:8px;align-items:flex-end}.chat form textarea{flex:1;min-height:64px;resize:vertical;border:1px solid #DCE6F1;border-radius:10px;padding:10px;font:inherit;font-size:13px}.chat form button{min-height:42px}.chat-placeholder{flex:1;display:grid;place-content:center;text-align:center;color:#718096;max-width:350px;margin:auto;line-height:1.6}.chat-placeholder span{font-size:30px;color:#2563EB}.muted{font-size:13px;color:#718096;line-height:1.6}.notice,.error{padding:12px 14px;border-radius:9px;font-size:13px;margin-top:15px}.notice{background:#EAF3FF;color:#17436B}.error{background:#FFF0ED;color:#A33E2D}.empty{min-height:200px}.empty p{color:#526579;font-size:13px}.empty a{color:#2563EB;font-weight:800}footer{border-top:1px solid #DCE6F1;text-align:center;margin-top:35px;padding:25px 0 40px;color:#526579;font-size:12px}
   @media(max-width:780px){.connections-shell{padding:0 14px}header{height:auto;min-height:65px;align-items:flex-start;flex-direction:column;justify-content:center;gap:12px}nav{gap:12px;flex-wrap:wrap}.workspace{grid-template-columns:1fr}.requests,.chat{min-height:330px}.connection{flex-wrap:wrap}.connection-actions{flex-direction:row;margin-left:50px}}
  `}</style>
 </main>;
}
