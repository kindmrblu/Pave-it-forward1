"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Organization={id:string;public_name:string;description:string;industry:string|null;website_url:string|null;logo_url:string|null;city:string|null;region:string|null;country:string|null;visibility:"private"|"public";map_visible:boolean;verification_status:"pending"|"verified"|"rejected";created_at:string;review_reason:string|null};

export default function PartnerPage(){
 const [user,setUser]=useState<any>(null);
 const [applications,setApplications]=useState<Organization[]>([]);
 const [name,setName]=useState("");
 const [description,setDescription]=useState("");
 const [industry,setIndustry]=useState("");
 const [website,setWebsite]=useState("");
 const [logoUrl,setLogoUrl]=useState("");
 const [city,setCity]=useState("");
 const [region,setRegion]=useState("");
 const [country,setCountry]=useState("US");
 const [publicListing,setPublicListing]=useState(true);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");

 async function loadApplications(){
  if(!supabase)return;
  const {data,error:loadError}=await supabase.rpc("get_my_organization_profiles");
  if(loadError){setError(loadError.message);return;}
  setApplications((data||[]) as Organization[]);
 }

 useEffect(()=>{
  const client=supabase;
  if(!client)return;
  client.auth.getUser().then(({data})=>setUser(data.user||null));
  const {data:{subscription}}=client.auth.onAuthStateChange((_event,session)=>setUser(session?.user||null));
  return()=>subscription.unsubscribe();
 },[]);

 useEffect(()=>{if(user)void loadApplications();else setApplications([]);},[user?.id]);

 async function submit(e:React.FormEvent){
  e.preventDefault();
  if(!supabase||!user)return;
  if(name.trim().length<2||description.trim().length<20){setError("Add an organization name and a description of at least 20 characters.");return;}
  for(const [value,label] of [[website,"website"],[logoUrl,"logo image"]] as const){
   if(value.trim())try{const url=new URL(value);if(!["http:","https:"].includes(url.protocol))throw new Error();}catch{setError("Enter a valid "+label+" URL beginning with https:// or http://.");return;}
  }
  setBusy(true);setError("");setNotice("");
  const payload={
   owner_id:user.id,public_name:name.trim(),description:description.trim(),industry:industry.trim()||null,
   website_url:website.trim()||null,logo_url:logoUrl.trim()||null,city:city.trim()||null,region:region.trim()||null,country:country.trim()||null,
   visibility:publicListing?"public":"private",map_visible:false
  };
  const {error:insertError}=await supabase.from("organization_profiles").insert(payload);
  setBusy(false);
  if(insertError){setError(insertError.message);return;}
  setName("");setDescription("");setIndustry("");setWebsite("");setLogoUrl("");setCity("");setRegion("");
  setNotice("Your community partner application was submitted for verification.");
  await loadApplications();
 }

 return <main className="partner-shell">
  <header><Link href="/">✳ PAVE IT FORWARD</Link><nav><Link href="/world">Paver Network</Link><Link href="/connections">My Connections</Link><Link href="/profile">My profile</Link></nav></header>
  <section className="hero"><span>COMMUNITY PARTNERS</span><h1>Bring your resources to where they matter.</h1><p>Companies and organizations can help communities through materials, equipment, services, opportunities, expertise, or funding. Tell the Pave It Forward community what you can contribute.</p></section>
  {!user?<section className="panel"><h2>Sign in to apply as a community partner.</h2><Link href="/">Go to sign in</Link></section>:<div className="partner-grid">
   <form className="panel application" onSubmit={submit}>
    <span className="eyebrow">PARTNER APPLICATION</span><h2>Introduce your organization</h2><p>Applications are reviewed before an organization can appear as a verified public partner.</p>
    <label>Public organization name<input value={name} onChange={e=>setName(e.target.value)} maxLength={100} required placeholder="Organization or company name"/></label>
    <label>What can you contribute?<textarea value={description} onChange={e=>setDescription(e.target.value)} minLength={20} maxLength={1200} required placeholder="Describe resources, services, equipment, skills, opportunities, or community support you can offer." /></label>
    <label>Industry or category<input value={industry} onChange={e=>setIndustry(e.target.value)} maxLength={80} placeholder="Construction, food, education, transport…"/></label>
    <label>Website<input type="url" value={website} onChange={e=>setWebsite(e.target.value)} maxLength={500} placeholder="https://example.org"/></label>
    <label>Logo image URL (optional)<input type="url" value={logoUrl} onChange={e=>setLogoUrl(e.target.value)} maxLength={500} placeholder="https://example.org/logo.png"/></label>
    <div className="location-fields"><label>City<input value={city} onChange={e=>setCity(e.target.value)} maxLength={100}/></label><label>State / region<input value={region} onChange={e=>setRegion(e.target.value)} maxLength={100}/></label><label>Country<input value={country} onChange={e=>setCountry(e.target.value)} maxLength={80}/></label></div>
    <label className="check"><input type="checkbox" checked={publicListing} onChange={e=>setPublicListing(e.target.checked)}/> Make the organization profile public after it is verified.</label>
    <button disabled={busy||name.trim().length<2||description.trim().length<20}>{busy?"Submitting…":"Submit partner application"}</button>
    {notice&&<p className="notice" role="status">{notice}</p>}{error&&<p className="error" role="alert">{error}</p>}
    <small>Verification is controlled by Pave It Forward administrators. Submitting this form does not make the organization verified or public immediately.</small>
   </form>
   <aside className="panel status-panel"><span className="eyebrow">YOUR APPLICATIONS</span><h2>Partner status</h2>{applications.length===0?<p className="muted">You have not submitted an organization application yet.</p>:applications.map(a=><article key={a.id}><div className="status-row"><b>{a.public_name}</b><span className={"status "+a.verification_status}>{a.verification_status==="verified"?"VERIFIED":a.verification_status==="rejected"?"NOT APPROVED":"PENDING REVIEW"}</span></div><p>{a.description}</p><small>{[a.city,a.region,a.country].filter(Boolean).join(", ")||"Location not shared"} · {a.visibility==="public"?"Public after verification":"Private"}</small>{a.verification_status==="rejected"&&<p className="muted">Review note: {a.review_reason||"You may submit a revised application."}</p>}</article>)}</aside>
  </div>}
  <footer>Goodness has a destination. Every deed leaves a footprint.</footer>
  <style jsx>{`
   .partner-shell{min-height:100vh;background:#F5F8FC;color:#102A43;padding:0 max(18px,calc((100vw - 1060px)/2));font-family:Arial,sans-serif}
   header{height:72px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #DCE6F1}header a{font-size:13px;font-weight:900;color:#102A43;text-decoration:none}nav{display:flex;gap:18px}nav a{color:#526579}
   .hero{background:linear-gradient(125deg,#102A43,#17436B);color:white;padding:40px;border-radius:18px;margin:30px 0}.hero span,.eyebrow{font-size:10px;letter-spacing:.16em;font-weight:900;color:#7CCBFF}.hero h1{font-size:clamp(34px,5vw,54px);letter-spacing:-.05em;line-height:1.05;max-width:700px;margin:12px 0}.hero p{color:#DCEBFA;line-height:1.7;max-width:720px}
   .partner-grid{display:grid;grid-template-columns:1.1fr .9fr;gap:18px}.panel{background:white;border:1px solid #DCE6F1;border-radius:16px;padding:23px}.application h2,.status-panel h2{margin:8px 0}.application>p{color:#526579;font-size:13px;line-height:1.6}.application label{display:block;margin:15px 0;font-size:12px;font-weight:800;color:#344B63}.application input,.application textarea{display:block;width:100%;box-sizing:border-box;margin-top:7px;padding:12px;border:1px solid #DCE6F1;border-radius:9px;font:inherit;font-size:13px;color:#102A43}.application textarea{min-height:115px;resize:vertical}.location-fields{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.application .check{display:flex;align-items:center;gap:9px;font-weight:600}.application .check input{width:auto;margin:0;accent-color:#2563EB}.application button{border:0;border-radius:9px;background:#2563EB;color:white;padding:13px 16px;font-weight:800}.application button:disabled{opacity:.45}.application small{display:block;margin-top:12px;color:#718096;font-size:11px;line-height:1.5}.status-panel article{border-top:1px solid #EAF3FF;padding:16px 0}.status-row{display:flex;align-items:center;justify-content:space-between;gap:10px}.status-row b{font-size:14px}.status{font-size:9px;font-weight:900;letter-spacing:.08em}.status.pending{color:#A36A00}.status.verified{color:#16734B}.status.rejected{color:#A33E2D}.status-panel p{font-size:12px;color:#526579;line-height:1.6}.status-panel small,.muted{font-size:11px;color:#718096}.notice,.error{padding:12px;border-radius:9px;font-size:12px}.notice{background:#EAF3FF;color:#17436B}.error{background:#FFF0ED;color:#A33E2D}.partner-shell footer{border-top:1px solid #DCE6F1;margin-top:35px;padding:25px 0 40px;text-align:center;color:#526579;font-size:12px}
   @media(max-width:760px){.partner-shell{padding:0 14px}header{height:auto;min-height:65px;align-items:flex-start;flex-direction:column;justify-content:center;gap:12px}nav{gap:12px;flex-wrap:wrap}.hero{padding:28px 22px;margin:20px 0}.partner-grid{grid-template-columns:1fr}.location-fields{grid-template-columns:1fr}}
  `}</style>
 </main>;
}
