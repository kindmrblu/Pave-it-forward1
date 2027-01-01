"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type QueueItem = {
 item_type:"listing"|"deed"|"organization"; id:string; title:string; description:string;
 category:string; price:number|null; created_at:string; submitter_id:string|null; display_name:string|null;
};

export default function AdminModerationPage(){
 const [isAdmin,setIsAdmin]=useState(false);
 const [checked,setChecked]=useState(false);
 const [items,setItems]=useState<QueueItem[]>([]);
 const [busy,setBusy]=useState("");
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");
 const [reasons,setReasons]=useState<Record<string,string>>({});

 const load=useCallback(async()=>{
  if(!supabase)return;
  setError("");
  const {data,error:queryError}=await supabase.rpc("get_pending_moderation_items");
  if(queryError){setError(queryError.message);return;}
  setItems((data||[]) as QueueItem[]);
 },[]);

 useEffect(()=>{
  const client=supabase;
  if(!client){setChecked(true);return;}
  client.auth.getUser().then(async({data})=>{
   const admin=data.user?.app_metadata?.role==="admin";
   setIsAdmin(admin);setChecked(true);
   if(admin)await load();
  });
  const {data:{subscription}}=client.auth.onAuthStateChange((_event,session)=>{
   const admin=session?.user?.app_metadata?.role==="admin";
   setIsAdmin(admin);setChecked(true);
   if(admin)void load();else setItems([]);
  });
  return()=>subscription.unsubscribe();
 },[load]);

 async function review(item:QueueItem,decision:"approved"|"rejected"){
  if(!supabase||!isAdmin)return;
  setBusy(item.id);setError("");setNotice("");
  const {error:reviewError}=await supabase.rpc("review_pending_moderation_item",{
   p_item_type:item.item_type,p_item_id:item.id,p_decision:decision,p_reason:reasons[item.id]||null
  });
  setBusy("");
  if(reviewError){setError(reviewError.message);return;}
  setItems(current=>current.filter(x=>x.id!==item.id));
  setNotice(decision==="approved"?"Submission approved and published.":"Submission rejected.");
 }

 return <main className="admin-shell">
  <header><Link href="/">✳ PAVE IT FORWARD</Link><nav><Link href="/admin/invitations">Manage invitations</Link><Link href="/">Back to community</Link></nav></header>
  <section className="intro"><span>COMMUNITY OPERATIONS</span><h1>Moderation queue</h1><p>Review pending needs and deed submissions before they become public.</p></section>
  {!checked?<p>Checking administrator access…</p>:!isAdmin?<section className="panel"><h2>Administrator access required</h2><p>This area is restricted. Sign in with an account whose trusted Supabase app metadata has the role <code>admin</code>.</p><Link href="/">Return to Pave It Forward</Link></section>:<>
   {notice&&<p className="notice" role="status">{notice}</p>}
   {error&&<p className="error" role="alert">{error}</p>}
   <div className="queue-head"><h2>Waiting for review</h2><span>{items.length} pending</span><button onClick={load}>Refresh</button></div>
   {items.length===0?<section className="panel"><h3>Queue is clear.</h3><p>New submissions awaiting review will appear here.</p></section>:<div className="queue">{items.map(item=><article key={item.item_type+item.id} className="panel">
    <div className="meta"><span>{item.item_type==="listing"?"COMMUNITY NEED":item.item_type==="deed"?"GOOD DEED":"COMMUNITY PARTNER"}</span><span>{new Date(item.created_at).toLocaleString()}</span></div>
    <h2>{item.title}</h2><p className="category">{item.category} · {item.display_name||"Community member"}{item.price!==null?" · $"+Number(item.price).toFixed(2):""}</p>
    <p>{item.description}</p>
    <label className="reason-label">Review note {item.item_type==="deed"||item.item_type==="listing"?"(required for rejection)":""}<textarea value={reasons[item.id]||""} onChange={e=>setReasons(current=>({...current,[item.id]:e.target.value}))} placeholder="Add context for the moderation record or rejection reason…" maxLength={1000}/></label>
    <div className="actions"><button disabled={!!busy} onClick={()=>review(item,"approved")}>{busy===item.id?"Saving…":"Approve"}</button><button className="reject" disabled={!!busy||!(reasons[item.id]||"").trim()} onClick={()=>review(item,"rejected")}>Reject</button></div>
   </article>)}</div>}
  </>}
  <footer>Goodness has a destination. Every deed leaves a footprint.</footer>
  <style jsx>{`
   .admin-shell{min-height:100vh;background:#F5F8FC;color:#102A43;padding:0 max(18px,calc((100vw - 900px)/2));font-family:Arial,sans-serif}
   header{height:70px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #DCE6F1}header a:first-child{font-weight:900;color:#102A43;text-decoration:none}header a:last-child{font-size:13px;color:#526579;text-decoration:none}
   .intro{padding:42px 0 24px}.intro span{font-size:10px;letter-spacing:.16em;font-weight:900;color:#2563EB}.intro h1{font-size:clamp(34px,6vw,52px);letter-spacing:-.05em;margin:10px 0}.intro p{color:#526579;line-height:1.6}
   .queue-head{display:flex;align-items:center;gap:15px;margin:12px 0}.queue-head h2{margin-right:auto}.queue-head span{font-size:12px;color:#526579}.queue-head button,.actions button{border:0;background:#2563EB;color:white;border-radius:9px;padding:11px 15px;font-weight:800;cursor:pointer}
   .queue{display:grid;gap:14px}.panel{background:white;border:1px solid #DCE6F1;border-radius:15px;padding:22px;margin:12px 0}.panel h2{margin:12px 0 6px;font-size:21px}.panel p{color:#526579;line-height:1.6}.meta{display:flex;justify-content:space-between;gap:12px;color:#718096;font-size:10px;font-weight:800;letter-spacing:.08em}.category{font-size:12px}.reason-label{display:block;margin-top:14px;color:#526579;font-size:11px;font-weight:800}.reason-label textarea{display:block;width:100%;min-height:70px;resize:vertical;margin-top:7px;padding:11px;border:1px solid #DCE6F1;border-radius:9px;font:inherit;font-weight:400;color:#102A43}.actions{display:flex;gap:10px;margin-top:18px}.actions .reject{background:#EAF3FF;color:#17436B}.notice,.error{padding:12px 15px;border-radius:9px;font-size:13px}.notice{background:#EAF3FF;color:#17436B}.error{background:#FFF0ED;color:#A33E2D}footer{border-top:1px solid #DCE6F1;text-align:center;padding:26px 0 40px;color:#526579;font-size:12px}
  `}</style>
 </main>;
}
