"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";

type Member = { id:string; name:string; role:string; place:string; help:string; kind:"Paver"|"Company"; photoUrl?:string; websiteUrl?:string };
export default function WorldPage() {
 const [members,setMembers]=useState<Member[]>([]);
 const [filter,setFilter]=useState("All");
 const [query,setQuery]=useState("");
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 const [contribution,setContribution]=useState("A Paver");
 const [user,setUser]=useState<any>(null);
 const [connectTarget,setConnectTarget]=useState<Member|null>(null);
 const [introMessage,setIntroMessage]=useState("Hi, I would like to connect and explore ways we can help one another through Pave It Forward.");
 const [sending,setSending]=useState(false);
 const [notice,setNotice]=useState("");
 const [errorMessage,setErrorMessage]=useState("");

 useEffect(()=>{
  if(!supabase){setLoading(false);setError("Community database is not configured.");return;}
  let alive=true;
  Promise.all([
   supabase.auth.getUser(),
   supabase.from("paver_profiles").select("user_id,display_name,headline,city,state_region,country,skills,service_categories,profile_photo_path,is_discoverable").eq("is_discoverable",true).limit(100),
   supabase.from("organization_profiles").select("id,public_name,description,industry,city,region,country,website_url,logo_url,visibility,verification_status").eq("visibility","public").eq("verification_status","verified").limit(100)
  ]).then(async([auth,pavers,orgs])=>{
   if(!alive)return;
   setUser(auth.data.user);
   if(pavers.error||orgs.error){setError("The live community directory could not be loaded. Please try again later.");setLoading(false);return;}
   const people:Member[]=await Promise.all((pavers.data||[]).map(async p=>{
    let photoUrl:string|undefined;
    if(p.profile_photo_path){
     const {data:image}=await supabase!.storage.from("paver-profile-photos").createSignedUrl(p.profile_photo_path,3600);
     photoUrl=image?.signedUrl;
    }
    return {
     id:p.user_id,name:p.display_name,role:"Community Paver",
     place:[p.city,p.state_region,p.country].filter(Boolean).join(", ")||"Location not shared",
     help:[...(p.headline?[p.headline]:[]),...(p.skills||[]),...(p.service_categories||[])].join(" · ")||"Open to community connections",
     kind:"Paver" as const,photoUrl
    };
   }));
   const companies:Member[]=(orgs.data||[]).map(o=>({
    id:o.id,name:o.public_name,role:"Verified Community Partner",
    place:[o.city,o.region,o.country].filter(Boolean).join(", ")||"Location not shared",
    help:[o.industry,o.description].filter(Boolean).join(" · ")||"Community resources and support",
    kind:"Company",photoUrl:o.logo_url||undefined,websiteUrl:o.website_url||undefined
   }));
   setMembers([...people,...companies]);setLoading(false);
  });
  const {data:{subscription}}=supabase.auth.onAuthStateChange((_e,s)=>setUser(s?.user||null));
  return()=>{alive=false;subscription.unsubscribe();};
 },[]);

 async function sendConnection(){
  if(!supabase||!user||!connectTarget)return;
  const message=introMessage.trim();
  if(!message){setErrorMessage("Add a short introduction before sending.");return;}
  setSending(true);setErrorMessage("");setNotice("");
  const {data:existing,error:checkError}=await supabase.from("paver_pal_connections")
   .select("id,status")
   .or("and(requester_id.eq."+user.id+",recipient_id.eq."+connectTarget.id+"),and(requester_id.eq."+connectTarget.id+",recipient_id.eq."+user.id+")")
   .in("status",["pending","accepted","blocked"]).maybeSingle();
  if(checkError){setSending(false);setErrorMessage(checkError.message);return;}
  if(existing){
   setSending(false);
   setErrorMessage(existing.status==="accepted"?"You are already connected.":existing.status==="blocked"?"This connection is unavailable.":"A connection request is already active.");
   return;
  }
  const {error:sendError}=await supabase.from("paver_pal_connections").insert({
   requester_id:user.id,recipient_id:connectTarget.id,intro_message:message,status:"pending"
  });
  setSending(false);
  if(sendError){setErrorMessage(sendError.message);return;}
  setConnectTarget(null);setNotice("Your connection request was sent. You can follow its status in My Connections.");
 }

 const visible=useMemo(()=>members.filter(p=>(filter==="All"||p.kind===filter)&&(p.name+" "+p.role+" "+p.place+" "+p.help).toLowerCase().includes(query.toLowerCase())),[members,filter,query]);
 return <main className="world-shell">
  <header className="world-nav"><Link href="/" className="world-brand"><span>✳</span> PAVE IT FORWARD</Link><nav><Link href="/impact">Impact map</Link><Link href="/connections">My Connections</Link><Link href="/profile">My Paver profile</Link><Link href="/university">Paver University</Link></nav></header>
  <section className="world-hero"><div className="world-copy"><span className="eyebrow">THE PAVE IT FORWARD WORLD</span><h1>Every person can pave it forward.</h1><p>Some pave with their hands. Some with their knowledge, resources, encouragement, or connections. Every contribution can help a deed reach its destination.</p><div className="hero-actions"><a href="#network" className="primary">Explore the network</a><a href="#footprint" className="secondary">My paving journey</a></div></div><div className="globe-wrap" aria-label="Illustration of a connected global community"><div className="globe"><i className="orbit orbit-one"/><i className="orbit orbit-two"/><b className="glow g1"/><b className="glow g2"/><b className="glow g3"/><b className="glow g4"/><b className="glow g5"/></div><span className="globe-caption">ONE WORLD · MANY WAYS TO HELP</span></div></section>
  <section className="role-grid"><article><span className="role-icon">✳</span><h2>Pavers</h2><p>Perform deeds, coordinate help, share knowledge, and support one another.</p></article><article><span className="role-icon">♡</span><h2>Paver Supporters</h2><p>Recognize good deeds and voluntarily contribute to a Paver or a community project.</p></article><article><span className="role-icon">↗</span><h2>Community Partners</h2><p>Companies and organizations share materials, services, equipment, opportunities, or funding.</p><Link href="/partner" className="partner-link">Apply as a community partner →</Link></article></section>
  <section id="network" className="network-section"><div className="section-intro"><span className="eyebrow">CONNECTED HELP</span><h2>Find the right connection.</h2><p>Help a person, a place, or another Paver—nearby or across the world.</p></div>
   <div className="network-tools"><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search people, companies, skills or resources"/><div className="filters">{["All","Paver","Company"].map(x=><button key={x} className={filter===x?"active":""} onClick={()=>setFilter(x)}>{x==="Company"?"Partners":x==="Paver"?"Pavers":x}</button>)}</div></div>
   {loading?<p className="status">Loading real, discoverable community members…</p>:error?<p className="error">{error}</p>:visible.length===0?<div className="empty"><h3>No matching public members yet.</h3><p>Only Pavers who choose to be discoverable and organizations verified by Pave It Forward appear here. No sample people or unverified companies are displayed.</p>{user&&<Link href="/profile" className="primary">Manage my Paver profile</Link>}</div>:<div className="directory">{visible.map(p=><article key={p.id}><div className="directory-mark">{p.photoUrl?<img src={p.photoUrl} alt={p.name}/>:p.kind==="Company"?"▦":"✳"}</div><div className="directory-copy"><span className="directory-role">{p.role}</span><h3>{p.name}</h3><p>{p.help}</p><small>{p.place}</small>{p.kind==="Company"&&p.websiteUrl&&<a className="partner-site" href={p.websiteUrl} target="_blank" rel="noreferrer">Visit website ↗</a>}</div>{p.kind==="Paver"&&p.id!==user?.id&&(user?<button className="connect-action" onClick={()=>{setConnectTarget(p);setIntroMessage("Hi, I would like to connect and explore ways we can help one another through Pave It Forward.");setErrorMessage("");}}>Connect</button>:<Link className="connect-action" href="/">Sign in to connect</Link>)}</article>)}</div>}
   {connectTarget&&<section className="connect-panel"><button className="close-connect" onClick={()=>setConnectTarget(null)}>Close</button><span className="eyebrow">PAVER CONNECTION REQUEST</span><h3>Connect with {connectTarget.name}</h3><p>Send a respectful introduction. You can share resources, knowledge, encouragement, or explore ways to support one another.</p><textarea value={introMessage} onChange={e=>setIntroMessage(e.target.value)} maxLength={1000} placeholder="Introduce yourself and how you would like to connect."/><button className="send-connect" disabled={sending||!introMessage.trim()} onClick={sendConnection}>{sending?"Sending…":"Send connection request"}</button>{errorMessage&&<p className="error">{errorMessage}</p>}</section>}
   {notice&&<p className="status">{notice}</p>}
   <p className="demo-note">Directory results come from saved member profiles and verified public organizations. A Paver must opt in to discoverability.</p>
  </section>
  <section className="three-paths"><div><span className="eyebrow">THREE DIRECTIONS OF ASSISTANCE</span><h2>Where would you like to make a difference?</h2></div><div className="path-cards"><article><span>01</span><h3>Help a person</h3><p>Support an individual, family, or Paver with a specific need.</p></article><article><span>02</span><h3>Help a place</h3><p>Support a town, neighborhood, school, or community project.</p></article><article><span>03</span><h3>Help another Paver</h3><p>Share supplies, funding, equipment, knowledge, introductions, or encouragement.</p></article></div></section>
  <section id="footprint" className="footprint-section"><div><span className="eyebrow">MY PAVING JOURNEY</span><h2>Your footprint is more than the work you do with your hands.</h2><p>Your history can include deeds performed, Pavers helped, places supported, resources connected, and knowledge shared. Only footprints you explicitly mark public and map-visible appear on the public impact map.</p><ul><li>Deeds I performed</li><li>Pavers and people I supported</li><li>Places and projects I helped</li><li>Resources and opportunities I connected</li><li>Knowledge and encouragement I shared</li></ul><Link href="/impact" className="secondary">Explore public impact map →</Link></div><aside className="privacy-card"><h3>Your sharing, your choice.</h3><p>Control profile discoverability in your Paver profile. Footprint visibility is separately controlled on each footprint record; the map only shows public, map-visible records.</p><p className="privacy-link"><Link href="/profile">Manage profile discoverability →</Link></p><p className="privacy-link"><Link href="/impact">Review public footprint map →</Link></p><small>Exact street addresses, private messages, financial details, and sensitive personal information are not displayed in this network directory.</small></aside></section>
  <section className="appreciation-section"><div><span className="eyebrow">DEED APPRECIATION</span><h2>Recognize a good deed.</h2><p>Supporters can choose to contribute directly to a Paver or toward a community project. Contributions are separate from task payments and never purchase ratings, rankings, or recognition titles.</p></div><div className="appreciation-card"><label htmlFor="contribution">I'd like to support</label><select id="contribution" value={contribution} onChange={e=>setContribution(e.target.value)}><option>A Paver</option><option>A community project</option><option>Materials and supplies</option></select><div className="contribution-amount">Coming soon</div><p>Donation checkout is not active yet. No payment will be collected here.</p><button type="button" disabled>Contributions coming soon</button><small>Task payments and voluntary appreciation will remain separate.</small></div></section>
  <section className="university-band"><div><span className="eyebrow">LEARN · SERVE · GROW</span><h2>Paver University</h2><p>One shared foundation for safety, agreements, respect, and responsibility. Paver identity is open to every way of contributing.</p></div><Link href="/university">Explore the Paver learning path →</Link></section>
  <footer>Goodness has a destination. Every deed leaves a footprint.</footer>
  <style jsx>{`
   .world-shell{min-height:100vh;background:#F5F8FC;color:#102A43;font-family:Arial,sans-serif;padding:0 max(18px,calc((100vw - 1160px)/2))}
   .world-nav{height:76px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #DCE6F1}.world-brand{font-weight:900;color:#102A43;text-decoration:none;letter-spacing:.04em}.world-brand span{display:inline-grid;place-items:center;background:#102A43;color:#fff;border-radius:10px;width:34px;height:34px;margin-right:8px}.world-nav nav{display:flex;gap:22px}.world-nav nav a{font-size:13px;font-weight:700;color:#526579;text-decoration:none}
   .world-hero{display:grid;grid-template-columns:1.1fr .9fr;gap:45px;align-items:center;padding:64px 0 55px}.eyebrow{font-size:10px;letter-spacing:.17em;font-weight:900;color:#2563EB}.world-copy h1{font-size:clamp(42px,6vw,70px);letter-spacing:-.06em;line-height:1.02;margin:14px 0 18px;max-width:700px}.world-copy p,.section-intro p,.footprint-section p,.appreciation-section p{font-size:16px;line-height:1.7;color:#526579;max-width:620px}.hero-actions{display:flex;gap:12px;flex-wrap:wrap;margin-top:24px}.hero-actions a,.university-band>a,.primary,.secondary{padding:13px 17px;border-radius:10px;text-decoration:none;font-size:13px;font-weight:800}.primary{background:#102A43;color:white}.secondary{background:#EAF3FF;color:#17436B}
   .globe-wrap{display:flex;align-items:center;flex-direction:column;gap:18px}.globe{width:min(360px,75vw);aspect-ratio:1;border-radius:50%;position:relative;overflow:hidden;background:radial-gradient(circle at 34% 30%,#4B91CE 0%,#1B568A 25%,#102A43 67%,#071827 100%);box-shadow:inset -28px -12px 45px #020C18aa,0 25px 60px #102A4333;animation:turn 22s linear infinite}.globe:before,.globe:after{content:"";position:absolute;inset:0;border-radius:50%;background:repeating-linear-gradient(0deg,transparent 0 34px,#7CCBFF28 35px 36px)}.globe:after{background:repeating-linear-gradient(90deg,transparent 0 42px,#7CCBFF24 43px 44px);border-radius:48%}.orbit{position:absolute;border:1px solid #8ED7FF75;border-radius:50%;inset:12% -12%;transform:rotate(-25deg)}.orbit-two{inset:22% -9%;transform:rotate(35deg)}.glow{position:absolute;width:11px;height:11px;border-radius:50%;background:#A7E7FF;box-shadow:0 0 9px 4px #38BDF899}.g1{top:27%;left:28%}.g2{top:48%;left:64%}.g3{top:67%;left:43%}.g4{top:38%;left:78%}.g5{top:73%;left:72%}.globe-caption{font-size:10px;letter-spacing:.16em;font-weight:900;color:#526579}
   .role-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:15px;margin:8px 0 65px}.role-grid article,.path-cards article{background:white;border:1px solid #DCE6F1;border-radius:16px;padding:23px}.role-icon{display:grid;place-items:center;width:42px;height:42px;border-radius:12px;background:#EAF3FF;color:#2563EB;font-size:22px}.role-grid h2{font-size:21px;margin:16px 0 8px}.partner-link{display:inline-block;margin-top:12px;color:#2563EB;font-size:12px;font-weight:800;text-decoration:none}.role-grid p,.path-cards p{font-size:13px;line-height:1.65;color:#526579;margin:0}
   .network-section{padding:54px 0;border-top:1px solid #DCE6F1}.section-intro h2,.three-paths h2,.footprint-section h2,.appreciation-section h2,.university-band h2{font-size:clamp(30px,4vw,44px);letter-spacing:-.045em;margin:10px 0}.network-tools{display:flex;justify-content:space-between;gap:15px;flex-wrap:wrap;margin:25px 0 16px}.network-tools>input{flex:1;min-width:230px;border:1px solid #DCE6F1;border-radius:10px;padding:13px 14px;font-size:14px}.filters{display:flex;gap:6px;flex-wrap:wrap}.filters button{border:1px solid #DCE6F1;background:white;border-radius:9px;padding:10px 13px;color:#526579;font-weight:700}.filters button.active{background:#102A43;color:white;border-color:#102A43}.directory{display:grid;grid-template-columns:1fr 1fr;gap:12px}.directory article{display:flex;align-items:center;gap:13px;background:white;border:1px solid #DCE6F1;border-radius:13px;padding:16px}.directory-copy{min-width:0;flex:1}.partner-site{display:inline-block;margin-top:7px;color:#2563EB;font-size:11px;font-weight:800;text-decoration:none}.connect-action{margin-left:auto;border:0;border-radius:8px;background:#2563EB;color:white;text-decoration:none;padding:9px 11px;font-size:11px;font-weight:800;white-space:nowrap;cursor:pointer}.connect-panel{position:relative;background:white;border:1px solid #DCE6F1;border-radius:14px;padding:22px;margin:16px 0}.connect-panel h3{margin:8px 0}.connect-panel p{color:#526579;font-size:13px;line-height:1.6}.connect-panel textarea{width:100%;min-height:90px;border:1px solid #DCE6F1;border-radius:9px;padding:12px;font:inherit;font-size:13px}.send-connect{display:block;margin-top:10px;border:0;border-radius:9px;background:#102A43;color:white;padding:11px 14px;font-weight:800}.send-connect:disabled{opacity:.5}.close-connect{position:absolute;right:16px;top:14px;border:0;background:none;color:#526579;font-weight:700}.directory-mark{width:48px;height:48px;flex:0 0 48px;display:grid;place-items:center;border-radius:12px;background:#EAF3FF;color:#2563EB;font-size:21px;overflow:hidden}.directory-mark img{width:100%;height:100%;object-fit:cover}.directory-role{font-size:10px;color:#2563EB;font-weight:900;text-transform:uppercase;letter-spacing:.08em}.directory h3{font-size:16px;margin:4px 0}.directory p,.directory small{font-size:12px;color:#526579;margin:0}.demo-note,.status{font-size:11px;color:#718096}.empty{background:white;border:1px solid #DCE6F1;border-radius:14px;padding:22px}.empty p,.error{color:#526579;font-size:13px;line-height:1.6}
   .three-paths{padding:48px 0;border-top:1px solid #DCE6F1}.path-cards{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:22px}.path-cards article>span{color:#2563EB;font-size:11px;font-weight:900}.path-cards h3{font-size:19px;margin:12px 0 8px}
   .footprint-section{display:grid;grid-template-columns:1.1fr .9fr;gap:40px;padding:58px 0;border-top:1px solid #DCE6F1}.footprint-section ul{padding-left:19px;color:#344B63;line-height:2;font-size:14px}.privacy-card,.appreciation-card{background:white;border:1px solid #DCE6F1;border-radius:17px;padding:23px;box-shadow:0 12px 30px #102A4309}.privacy-card h3{font-size:20px;margin:0 0 8px}.privacy-card p,.privacy-card small,.appreciation-card p,.appreciation-card small{font-size:12px;line-height:1.6;color:#718096}.privacy-link{font-weight:800}.privacy-link a{color:#2563EB;text-decoration:none}.appreciation-section{display:grid;grid-template-columns:1.1fr .9fr;gap:40px;padding:55px 0;border-top:1px solid #DCE6F1}.appreciation-card label{display:block;font-size:12px;font-weight:800;margin-bottom:8px}.appreciation-card select{width:100%;padding:12px;border:1px solid #DCE6F1;border-radius:9px;background:white;color:#102A43}.contribution-amount{font-size:28px;font-weight:900;padding:17px 0;border-bottom:1px solid #EAF3FF}.appreciation-card button{width:100%;border:0;border-radius:9px;padding:13px;background:#2563EB;color:white;font-weight:800;opacity:.55}.appreciation-card small{display:block;margin-top:10px}
   .university-band{display:flex;align-items:center;justify-content:space-between;gap:25px;background:#102A43;color:white;border-radius:19px;padding:30px;margin:25px 0 45px}.university-band .eyebrow{color:#7CCBFF}.university-band h2{margin:8px 0}.university-band p{color:#DCEBFA;line-height:1.6;max-width:640px;font-size:14px}.university-band>a{background:#fff;color:#102A43;white-space:nowrap}footer{text-align:center;padding:25px 0 40px;border-top:1px solid #DCE6F1;color:#526579;font-size:12px}
   @keyframes turn{from{transform:rotateY(0deg)}to{transform:rotateY(360deg)}}@media(max-width:760px){.world-shell{padding:0 15px}.world-nav{height:auto;min-height:65px;gap:12px;align-items:flex-start;padding:16px 0;flex-direction:column}.world-nav nav{gap:14px;flex-wrap:wrap}.world-hero,.footprint-section,.appreciation-section{grid-template-columns:1fr}.world-hero{padding:40px 0}.globe{width:min(290px,75vw)}.role-grid,.path-cards,.directory{grid-template-columns:1fr}.university-band{align-items:flex-start;flex-direction:column}.network-section{padding:38px 0}}
   @media(prefers-reduced-motion:reduce){.globe{animation:none}}
  `}</style>
 </main>;
}
