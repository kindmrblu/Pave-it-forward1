"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const courses = [
  ["01","The Pave It Forward Mission","Purpose, shared values, and the many ways to contribute."],
  ["02","Understanding the Marketplace","Requests, offers, matching, agreements, and completion."],
  ["03","Agreements, Money and Fairness","Task payments, voluntary appreciation, and transparent fees."],
  ["04","Safety Comes First","Boundaries, hazards, privacy, and when to decline unsafe work."],
  ["05","Respect and Communication","Reliability, honesty, inclusion, and resolving disagreements."],
  ["06","Completing a Deed","Follow-through, documentation, feedback, and accountability."],
  ["07","Your Footprint and Reputation","Verified deeds, contributions, consent, and community history."],
  ["08","The Responsibility of Being a Paver","Helping others, reporting concerns, and protecting the community."],
];
const levels = [
  ["Paver Initiate","Enrolled; learning the shared foundation."],
  ["Paver Scholar","Foundational curriculum and knowledge checks completed."],
  ["Paver Practitioner","Practical scenarios and applicable skill checks completed."],
  ["Paver Graduate","All required courses, final assessment, and Paver commitment completed."],
  ["Master Paver","Advanced study plus demonstrated service and community trust."],
  ["Paver Mentor","Approved to guide and support other Pavers."],
];

export default function UniversityPage(){
 const [user,setUser]=useState<any>(null);
 const [enrollment,setEnrollment]=useState<any>(null);
 const [completed,setCompleted]=useState<string[]>([]);
 const [accepted,setAccepted]=useState(false);
 const [pledge,setPledge]=useState(false);
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState("");
 const [error,setError]=useState("");

 useEffect(()=>{
  const client=supabase;
  if(!client)return;
  let alive=true;
  client.auth.getUser().then(async({data})=>{
   if(!alive||!data.user)return;
   setUser(data.user);
   const [e,p]=await Promise.all([
    client.from("paver_university_enrollments").select("*").eq("user_id",data.user.id).maybeSingle(),
    client.from("paver_university_course_progress").select("course_code").eq("user_id",data.user.id)
   ]);
   if(!alive)return;
   if(e.error||p.error){setError("University records could not be loaded. Please try again.");return;}
   setEnrollment(e.data);
   setAccepted(!!e.data?.standards_reviewed_at);
   setPledge(!!e.data?.commitment_accepted_at);
   setCompleted((p.data||[]).map(x=>x.course_code));
  });
  const {data:{subscription}}=client.auth.onAuthStateChange((_event,session)=>{if(!session?.user){setUser(null);setEnrollment(null);setCompleted([]);}else setUser(session.user);});
  return()=>{alive=false;subscription.unsubscribe();};
 },[]);

 async function enroll(){
  if(!supabase||!user){setError("Sign in first to save your University enrollment.");return;}
  if(!accepted||!pledge)return;
  setBusy(true);setError("");setNotice("");
  const now=new Date().toISOString();
  const payload={user_id:user.id,standards_reviewed_at:now,commitment_accepted_at:now,updated_at:now};
  const {data,error:e}=await supabase.from("paver_university_enrollments").upsert(payload,{onConflict:"user_id"}).select("*").single();
  setBusy(false);
  if(e){setError(e.message);return;}
  setEnrollment(data);setNotice("Your Paver University commitment has been saved. Begin the required courses below.");
 }

 async function completeCourse(code:string){
  if(!supabase||!user||!enrollment)return;
  setBusy(true);setError("");setNotice("");
  const {error:e}=await supabase.from("paver_university_course_progress").upsert({user_id:user.id,course_code:code},{onConflict:"user_id,course_code"});
  setBusy(false);
  if(e){setError(e.message);return;}
  const next=[...new Set([...completed,code])];setCompleted(next);
  if(next.length===courses.length){
   const {data,error:graduationError}=await supabase.from("paver_university_enrollments").update({graduated_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq("user_id",user.id).select("*").single();
   if(!graduationError&&data)setEnrollment(data);
   setNotice("All eight course acknowledgements are saved. Your learning record is complete; any formal Graduate or Master Paver recognition still requires the applicable assessment and review.");
  }else setNotice("Course completion saved to your Paver University record.");
 }

 return <main className="uni-shell">
  <header><Link href="/">✳ PAVE IT FORWARD</Link><nav><Link href="/world">Paver Network</Link><Link href="/impact">World map</Link><Link href="/profile">My profile</Link></nav></header>
  <section className="uni-hero"><span>PAVE IT FORWARD UNIVERSITY</span><h1>Learn the standard.<br/>Live the mission.</h1><p>Every Paver deserves a shared foundation in safety, respect, fairness, and responsibility—whether they help with their hands, knowledge, resources, or connections.</p><div className="uni-motto">Goodness has a destination. Every deed leaves a footprint.</div></section>
  <section className="levels"><div className="section-title"><span>THE LEARNING JOURNEY</span><h2>One identity. Earned recognition.</h2><p>Everyone is a Paver. These titles describe learning and leadership—not a person's worth or their ability to contribute.</p></div><div className="level-grid">{levels.map((l,i)=><article key={l[0]}><b>LEVEL {String(i).padStart(2,"0")}</b><h3>{l[0]}</h3><p>{l[1]}</p></article>)}</div></section>
  <section className="curriculum"><div className="section-title"><span>REQUIRED CURRICULUM</span><h2>Eight courses. One shared standard.</h2><p>{completed.length} of 8 course acknowledgements saved.</p></div><div className="course-list">{courses.map(c=><article key={c[0]}><strong>{c[0]}</strong><div><h3>{c[1]}</h3><p>{c[2]}</p></div>{completed.includes(c[0])?<span className="done">SAVED ✓</span>:<button disabled={!enrollment||busy} onClick={()=>completeCourse(c[0])}>Mark complete</button>}</article>)}</div></section>
  <section className="recognition"><div><span>MASTER PAVER RECOGNITION</span><h2>Knowledge and deeds, together.</h2><p>Master Paver recognition requires advanced learning and examination, demonstrated service, and a sustained record of responsible conduct. It cannot be purchased or awarded solely for task volume.</p></div><div className="criteria"><b>01 · Academic mastery</b><b>02 · Demonstrated service</b><b>03 · Community trust</b></div></section>
  <section className="commitment"><span>THE PAVER COMMITMENT</span><h2>My promise as a Paver</h2><p>I will treat people with dignity, communicate honestly, respect boundaries and privacy, honor agreements, act safely, and take responsibility for my actions. I will never knowingly exploit another person's need or trust. I understand that every contribution—physical, remote, financial, or through knowledge—can help move a deed forward.</p>
  {user?<><label><input type="checkbox" checked={accepted} disabled={!!enrollment} onChange={e=>setAccepted(e.target.checked)}/> I have reviewed the learning standards.</label><label><input type="checkbox" checked={pledge} disabled={!!enrollment} onChange={e=>setPledge(e.target.checked)}/> I accept the Paver commitment.</label><button disabled={!accepted||!pledge||busy||!!enrollment} onClick={enroll}>{enrollment?"Enrollment saved":busy?"Saving…":"Accept and enroll in Paver University"}</button>{enrollment&&<p className="saved-status">Your enrollment and commitment are saved to your account. {enrollment.graduated_at?"All course acknowledgements have been recorded.":"Complete each required course above to record your learning progress."}</p>}</>:<p><Link href="/">Sign in on the home page</Link> to enroll and save your progress.</p>}
  {notice&&<p className="saved-status" role="status">{notice}</p>}{error&&<p className="error" role="alert">{error}</p>}
  <small>Course completion is currently a learner acknowledgement, not an exam or credential. Graduate, Master Paver, and Mentor recognition must not be claimed until formal assessment and review are implemented.</small></section>
  <footer><Link href="/world">Explore the Paver Network →</Link><p>Goodness has a destination. Every deed leaves a footprint.</p></footer>
  <style jsx>{`
   .uni-shell{min-height:100vh;background:#F5F8FC;color:#102A43;padding:0 max(18px,calc((100vw - 1060px)/2));font-family:Arial,sans-serif}.uni-shell header{height:72px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #DCE6F1}.uni-shell header a{color:#102A43;text-decoration:none;font-weight:900;font-size:13px}.uni-shell nav{display:flex;gap:20px}.uni-shell nav a{color:#526579;font-weight:700}.uni-hero{background:linear-gradient(125deg,#102A43,#17436B);color:white;border-radius:20px;padding:54px;margin:35px 0}.uni-hero>span,.section-title>span,.recognition>div>span,.commitment>span{font-size:10px;letter-spacing:.16em;font-weight:900;color:#7CCBFF}.uni-hero h1{font-size:clamp(42px,7vw,68px);line-height:1;letter-spacing:-.06em;margin:17px 0}.uni-hero p{color:#DCEBFA;line-height:1.7;max-width:650px;font-size:16px}.uni-motto{border-top:1px solid #ffffff33;margin-top:25px;padding-top:20px;font-weight:800}.section-title h2,.recognition h2,.commitment h2{font-size:clamp(29px,4vw,42px);letter-spacing:-.045em;margin:10px 0}.section-title p,.recognition p{color:#526579;line-height:1.65;max-width:700px}.levels,.curriculum{padding:24px 0 55px}.level-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:23px}.level-grid article{background:white;border:1px solid #DCE6F1;border-radius:14px;padding:19px}.level-grid b{font-size:9px;letter-spacing:.12em;color:#2563EB}.level-grid h3{font-size:18px;margin:12px 0 7px}.level-grid p,.course-list p{font-size:12px;line-height:1.6;color:#526579;margin:0}.course-list{background:white;border:1px solid #DCE6F1;border-radius:16px;margin-top:22px;padding:5px 20px}.course-list article{display:grid;grid-template-columns:40px 1fr auto;gap:14px;align-items:center;padding:17px 0;border-bottom:1px solid #EAF3FF}.course-list article:last-child{border:0}.course-list strong{color:#2563EB}.course-list h3{font-size:15px;margin:0 0 5px}.course-list article>span{font-size:9px;color:#2563EB;font-weight:900;letter-spacing:.08em}.course-list button{border:0;background:#2563EB;color:white;padding:9px 12px;border-radius:8px;font-weight:800;font-size:11px}.course-list button:disabled{opacity:.45}.course-list .done{color:#16734B}.recognition{display:grid;grid-template-columns:1.2fr .8fr;gap:35px;background:#EAF3FF;border-radius:17px;padding:28px;margin:12px 0 55px}.recognition>div>span{color:#2563EB}.criteria{display:grid;align-content:center;gap:12px}.criteria b{background:white;border-radius:9px;padding:14px;font-size:13px}.commitment{background:white;border:1px solid #DCE6F1;border-radius:17px;padding:28px;margin-bottom:50px}.commitment>span{color:#2563EB}.commitment p{font-size:14px;line-height:1.8;color:#526579}.commitment label{display:flex;gap:10px;margin:14px 0;font-size:13px;font-weight:700}.commitment input{accent-color:#2563EB}.commitment button{border:0;background:#2563EB;color:white;padding:13px 17px;border-radius:9px;font-weight:800}.commitment button:disabled{opacity:.45}.commitment small{display:block;color:#718096;font-size:11px;margin-top:12px;line-height:1.5}.saved-status{background:#EAF3FF;padding:12px;border-radius:9px}.error{color:#A33E2D}.uni-shell footer{border-top:1px solid #DCE6F1;padding:25px 0 40px;display:flex;justify-content:space-between;gap:15px;flex-wrap:wrap;font-size:12px;color:#526579}.uni-shell footer a{color:#2563EB;font-weight:800;text-decoration:none}
   @media(max-width:700px){.uni-shell{padding:0 14px}.uni-shell header{height:auto;min-height:65px;align-items:flex-start;flex-direction:column;justify-content:center;gap:12px}.uni-shell nav{gap:13px;flex-wrap:wrap}.uni-hero{padding:30px 23px;margin:20px 0}.level-grid{grid-template-columns:1fr 1fr}.recognition{grid-template-columns:1fr}.course-list{padding:5px 12px}.course-list article{grid-template-columns:30px 1fr}.course-list article>span,.course-list article>button{grid-column:2;justify-self:start}}
  `}</style>
 </main>
}
