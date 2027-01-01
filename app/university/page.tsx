"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Question={prompt:string;options:string[]};
type Course={code:string;title:string;summary:string;lesson:string[];questions:Question[]};

const courses:Course[]=[
 {code:"01",title:"The Pave It Forward Mission",summary:"Purpose, shared values, and the many ways to contribute.",lesson:[
  "Pave It Forward exists to make helpful action easier to find, coordinate, and recognize. A need can be practical, emotional, educational, or community-wide. A contribution can be physical work, knowledge, resources, encouragement, funding, or a useful connection.",
  "The founding promise is: Goodness has a destination. Every deed leaves a footprint. A footprint should reflect real action and respect the people involved—not publicity for its own sake.",
  "Every Paver is expected to act with dignity, safety, fairness, honesty, and responsibility. A person's worth is never determined by how much money they have, how many tasks they complete, or whether they can do physical work."
 ],questions:[
  {prompt:"What does the founding line ask the community to do?",options:["Count only paid work as a deed.","Connect helpful actions to real positive impact and respect the people involved.","Publish every recipient's identity.","Compete to earn the most visible points."]},
  {prompt:"Which can be a meaningful Paver contribution?",options:["Only physical labor.","Only paid services.","Hands, knowledge, resources, encouragement, or connections.","Only donations to the platform."]},
  {prompt:"What should guide Paver decisions?",options:["Dignity, safety, fairness, honesty, and responsibility.","Speed, regardless of risk.","Popularity above consent.","The highest payment in every situation."]},
  {prompt:"How should recognition be earned?",options:["By making the largest donation.","By completing the most tasks, regardless of quality.","By paying for a title.","Through learning, responsible conduct, and demonstrated service."]}
 ]},
 {code:"02",title:"Understanding the Marketplace",summary:"Requests, offers, matching, agreements, and completion.",lesson:[
  "A listing should describe the need or offer clearly. Use a useful photo where appropriate, explain what help is required, state timing, and include the amount offered when the task is paid. A clear offer lets Pavers decide whether the work fits their skills and availability.",
  "Only approved, open listings should receive applications. The person who posted the need reviews interested Pavers and chooses one. The selected Paver receives the assignment; other pending applications are declined and removed from the applicant's active view.",
  "An application is not a promise that the work has been assigned. Wait for the platform's confirmed status and communicate through the agreed channel before starting."
 ],questions:[
  {prompt:"What makes a task listing useful?",options:["A vague title with no details.","A private address posted publicly.","A clear description, timing, requirements, and visible amount when paid.","A promise that the task is risk-free."]},
  {prompt:"Why show the paid amount on the initial listing?",options:["To pressure Pavers to accept.","So Pavers can decide quickly whether the offer suits them.","To guarantee the poster selects the first applicant.","To replace the written task description."]},
  {prompt:"What happens after the poster selects one applicant?",options:["Every applicant is assigned.","The listing remains open for unlimited applications.","The selected Paver is not notified.","The listing is assigned to the selected Paver and other pending applications are declined."]},
  {prompt:"When should a Paver apply?",options:["When the listing is approved and open, and the Paver can meet its requirements.","After the listing is assigned.","When the Paver cannot meet the timing.","Only after contacting the poster outside the platform."]}
 ]},
 {code:"03",title:"Agreements, Money and Fairness",summary:"Task payments, voluntary appreciation, and transparent fees.",lesson:[
  "The posted task amount is the agreed service amount. Pave It Forward's current paid-task design adds a separate $0.99 customer fee and a separate $0.99 Paver fee. These are not hidden deductions from the posted amount; both parties must see and accept the terms before payment.",
  "For a $25.00 task, the customer total is $25.99. The Paver's planned net transfer is $24.01. Stripe processing costs, refunds, and disputes are separate platform costs and must be managed transparently.",
  "Donations and appreciation are separate from task payments. They do not buy a better review, ranking, University level, or Master Paver recognition. Never request off-platform payment to bypass the agreed terms."
 ],questions:[
  {prompt:"For a $25.00 task, what is the planned customer total?",options:["$25.99.","$25.00.","$24.01.","$26.98."]},
  {prompt:"When must both sides accept the task and fee agreement?",options:["After the Paver has been paid.","Only after a dispute.","Before the customer is charged.","Only if the task is over $100."]},
  {prompt:"What should a donation do to a Paver's rating or University recognition?",options:["Automatically raise both.","Nothing; donations are separate and cannot buy ratings or titles.","Guarantee Master Paver status.","Replace the need for reviews."]},
  {prompt:"For a $25.00 task, what is the planned Paver net before other platform costs?",options:["$25.99.","$25.00.","$23.99.","$24.01."]}
 ]},
 {code:"04",title:"Safety Comes First",summary:"Boundaries, hazards, privacy, and when to decline unsafe work.",lesson:[
  "Never accept work you cannot safely perform. Consider weather, equipment, lifting, animals, traffic, chemicals, heights, electrical hazards, and whether another trained professional is needed. You can decline or stop a task when conditions change.",
  "Protect private information. Do not publish exact home addresses, access codes, phone numbers, medical details, or another person's location without permission. Share only the details needed to coordinate the deed.",
  "Respect the person's home, property, belongings, and boundaries. Ask before entering, moving items, taking photographs, or sharing a story. In an emergency, contact local emergency services rather than attempting a rescue beyond your training."
 ],questions:[
  {prompt:"What should you do if a task becomes unsafe?",options:["Continue so the poster is not disappointed.","Ignore the hazard if payment is offered.","Ask an untrained person to take over.","Stop, explain the concern, and decline or seek appropriate qualified help."]},
  {prompt:"How should exact home addresses and access codes be handled?",options:["Keep them private and share only what is necessary with permission.","Put them in public listing photos.","Share them with every applicant.","Add them to the public impact map."]},
  {prompt:"Before entering a home or moving personal belongings, you should…",options:["Assume permission because you were hired.","Take photos first.","Ask and receive clear permission.","Invite other people inside."]},
  {prompt:"If someone needs emergency assistance beyond your training, you should…",options:["Attempt the rescue anyway.","Contact local emergency services and follow their guidance.","Wait for a platform review.","Post the situation publicly first."]}
 ]},
 {code:"05",title:"Respect and Communication",summary:"Reliability, honesty, inclusion, and resolving disagreements.",lesson:[
  "Clear communication is part of the deed. Confirm the agreed task, arrival window, scope, and any changes. If you are delayed, cannot complete the work, or discover a new hazard, tell the other person promptly.",
  "Treat every person with dignity. Do not discriminate, harass, threaten, pressure, or exploit someone because they need help. Respect a person's right to decline, change plans, or set boundaries.",
  "If there is a disagreement, keep communication factual and respectful. Use the platform's reporting or dispute process and preserve relevant messages or evidence. Do not retaliate through reviews or public posts."
 ],questions:[
  {prompt:"You realize you will be late. What is the responsible response?",options:["Say nothing and hope it is fine.","Notify the other person promptly and give an honest update.","Mark the task complete.","Blame another Paver publicly."]},
  {prompt:"How should a Paver treat someone who needs help?",options:["As someone who owes the Paver a favor.","As a customer who cannot question the work.","As a person whose choices can be overridden.","With dignity, respect, and without pressure or exploitation."]},
  {prompt:"What should you do if a person sets a boundary?",options:["Respect it and adjust or stop the task as needed.","Ignore it if you think your idea is better.","Post about it publicly.","Ask other Pavers to pressure them."]},
  {prompt:"How should a disagreement be handled?",options:["Retaliate through a review.","Publish private messages.","Keep records and use the platform's reporting or dispute process.","Threaten to expose the other person."]}
 ]},
 {code:"06",title:"Completing a Deed",summary:"Follow-through, documentation, feedback, and accountability.",lesson:[
  "Before starting, make sure the scope and timing are understood. During the task, communicate material changes. At the end, confirm what was completed and what remains. Do not claim work that was not done.",
  "For paid tasks, the Paver submits completion details. The customer reviews the work and confirms completion through the platform. The transfer process must rely on verified server-side payment records—not screenshots or a message saying payment went through.",
  "If the work is incomplete or disputed, describe the facts and use the platform process. Keep evidence relevant, respectful, and private. Honest feedback helps the community improve."
 ],questions:[
  {prompt:"When should a Paver mark a deed complete?",options:["Before arriving.","As soon as the task is accepted.","After the agreed work is actually completed and documented.","When the customer stops replying."]},
  {prompt:"For a paid task, what happens before the Paver transfer is initiated?",options:["The customer confirms completion through the platform after the Paver submits it.","The Paver sends a screenshot.","A public review is posted.","A supporter makes a donation."]},
  {prompt:"What is proof that a payment succeeded?",options:["A text message from the customer.","A screenshot of a bank app.","A verbal promise.","Verified server-side payment status from the payment provider."]},
  {prompt:"If a task is disputed, the Paver should…",options:["Delete the messages.","Post the customer's private information.","Preserve relevant facts and use the dispute process.","Demand a positive review."]}
 ]},
 {code:"07",title:"Your Footprint and Reputation",summary:"Verified deeds, contributions, consent, and community history.",lesson:[
  "A footprint represents an action or contribution that actually happened. It can include helping a person, supporting a place, sharing knowledge, donating resources, or connecting people. Accuracy matters more than volume.",
  "Only share a footprint publicly when the people and organizations involved have given appropriate permission. The public map should use broad city, region, or country precision—not exact private addresses.",
  "Reviews should describe genuine experience. No one can buy a rating, remove honest criticism through payment, or purchase a University level. Respect requests to keep a deed private."
 ],questions:[
  {prompt:"When should a deed appear as a public footprint?",options:["Only when the owner has chosen public sharing and necessary permissions are respected.","Whenever a Paver wants publicity.","Whenever money was exchanged.","Whenever a location can be identified."]},
  {prompt:"What location precision should a public footprint use?",options:["Exact street address.","Home access instructions.","A broad city, region, or country location—not a private street address.","Live GPS tracking."]},
  {prompt:"Can you publish another person's story or photo without permission?",options:["Yes, if the deed was generous.","Yes, if it helps the platform grow.","Yes, if the person did not object immediately.","No; respect consent and privacy."]},
  {prompt:"What makes a review trustworthy?",options:["A review purchased by the Paver.","A genuine account of the person's actual experience.","A review written by someone who was not involved.","A review exchanged for a donation."]}
 ]},
 {code:"08",title:"The Responsibility of Being a Paver",summary:"Helping others, reporting concerns, and protecting the community.",lesson:[
  "Paving it forward includes helping another Paver. A person who cannot travel may still contribute through planning, encouragement, introductions, remote knowledge, or resources. A community can receive support from people far away.",
  "Pavers should report suspected fraud, unsafe conduct, harassment, exploitation, or misuse of private information through the platform's designated channels. Do not investigate by putting yourself or others at risk.",
  "Leadership is earned through consistent service, learning, sound judgment, and community trust. Mentors guide others responsibly. No title or donation places someone above the safety and dignity standards."
 ],questions:[
  {prompt:"How can one Paver help another?",options:["Only by taking over their account.","Only by sending cash.","Only by doing physical work.","By sharing supplies, knowledge, encouragement, introductions, or other useful support."]},
  {prompt:"What should you do if you suspect unsafe or exploitative conduct?",options:["Confront the person in a risky situation.","Report the concern through the platform's designated channel and preserve relevant facts.","Publish private details online.","Ignore it if the person is popular."]},
  {prompt:"What must never be used to exploit a person's need?",options:["Clear communication.","A fair agreement.","Pressure, coercion, or demands that take advantage of vulnerability.","A respectful refusal."]},
  {prompt:"How should a Paver Mentor role be earned?",options:["Through demonstrated responsibility, service, and approval under the program's standards.","By paying a fee.","By completing the most tasks in a week.","By requesting the title publicly."]}
 ]},

 {code:"09",title:"Final Paver Graduate Assessment",summary:"A cumulative assessment covering all eight required courses.",lesson:[
  "The final assessment checks whether you can apply the shared Paver standards across marketplace use, agreements, safety, communication, completion, privacy, and community responsibility.",
  "You must pass all eight core course knowledge checks before starting. The final assessment has ten questions and requires at least 80% to pass.",
  "Passing the final assessment after completing the core curriculum records your Paver Graduate milestone. Master Paver and Paver Mentor recognition remain separate advanced achievements requiring demonstrated service and review."
 ],questions:[
  {prompt:"Which contributions count as paving it forward?",options:["Only paid tasks.","Physical help, knowledge, resources, encouragement, and connections.","Only donations.","Only physical labor."]},
  {prompt:"What is the right response when a task becomes unsafe?",options:["Continue so the poster is not disappointed.","Ignore the hazard if payment is offered.","Ask an untrained friend to take over.","Stop, explain the concern, and decline or seek qualified help."]},
  {prompt:"What belongs in a useful paid task listing?",options:["A clear description, timing, requirements, and visible offer amount.","A public exact home address.","A vague title only.","Private access codes and phone numbers."]},
  {prompt:"After the poster selects one applicant, what should happen?",options:["Every applicant is assigned.","The listing stays open indefinitely.","The selected Paver is assigned and other pending applications are declined.","All other applications remain pending."]},
  {prompt:"For a $25.00 task, what is the planned customer total?",options:["$25.00.","$25.99.","$24.01.","$26.98."]},
  {prompt:"For a $25.00 task, what is the planned Paver net before other platform costs?",options:["$25.99.","$25.00.","$24.01.","$23.99."]},
  {prompt:"Can a donation buy a better rating or University recognition?",options:["Yes, if it is large enough.","Yes, if it is made anonymously.","Yes, if the donor is a company.","No. Donations are separate and cannot buy ratings or titles."]},
  {prompt:"What location detail should a public footprint show?",options:["A broad city, region, or country—not an exact private street address.","The exact street address.","Live GPS tracking.","Home access instructions."]},
  {prompt:"What confirms a payment succeeded?",options:["A screenshot.","A verified server-side payment event from the provider.","A text message.","A verbal promise."]},
  {prompt:"What supports Master Paver recognition?",options:["A donation.","Task volume alone.","Advanced study, demonstrated service, and community trust.","Buying the title."]
  }
 ]}
];

const levels=[
 ["Paver Initiate","Enrolled; learning the shared foundation."],
 ["Paver Scholar","Core courses and knowledge checks completed."],
 ["Paver Practitioner","Practical scenarios and applicable skill checks completed."],
 ["Paver Graduate","All required courses and the final assessment completed."],
 ["Master Paver","Advanced study plus demonstrated service and community trust."],
 ["Paver Mentor","Approved to guide and support other Pavers."]
];

export default function UniversityPage(){
 const [user,setUser]=useState<any>(null);
 const [enrollment,setEnrollment]=useState<any>(null);
 const [completed,setCompleted]=useState<string[]>([]);
 const [attempts,setAttempts]=useState<Record<string,{score:number;passed:boolean;attempt:number}>>({});
 const [answers,setAnswers]=useState<Record<string,number[]>>({});
 const [activeCourse,setActiveCourse]=useState("01");
 const [result,setResult]=useState<{score:number;passed:boolean;attempt:number;graduated:boolean}|null>(null);
 const [accepted,setAccepted]=useState(false);
 const [pledge,setPledge]=useState(false);
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState("");
 const [error,setError]=useState("");

 useEffect(()=>{
  const client=supabase;
  if(!client)return;
  client.auth.getUser().then(({data})=>setUser(data.user||null));
  const {data:{subscription}}=client.auth.onAuthStateChange((_event,session)=>setUser(session?.user||null));
  return()=>subscription.unsubscribe();
 },[]);

 useEffect(()=>{
  const client=supabase;
  if(!client||!user){setEnrollment(null);setCompleted([]);setAttempts({});setAccepted(false);setPledge(false);return;}
  let alive=true;
  Promise.all([
   client.from("paver_university_enrollments").select("*").eq("user_id",user.id).maybeSingle(),
   client.from("paver_university_course_progress").select("course_code").eq("user_id",user.id),
   client.from("paver_university_assessment_attempts").select("course_code,score,passed,attempt_number").eq("user_id",user.id).order("attempt_number",{ascending:false})
  ]).then(([e,p,a])=>{
   if(!alive)return;
   if(e.error||p.error||a.error){setError("University records could not be loaded. Please try again.");return;}
   setEnrollment(e.data);setAccepted(!!e.data?.standards_reviewed_at);setPledge(!!e.data?.commitment_accepted_at);
   setCompleted((p.data||[]).map(x=>x.course_code));
   const latest:Record<string,{score:number;passed:boolean;attempt:number}>={};
   for(const row of a.data||[])if(!latest[row.course_code])latest[row.course_code]={score:row.score,passed:row.passed,attempt:row.attempt_number};
   setAttempts(latest);
  });
  return()=>{alive=false;};
 },[user?.id]);

 async function enroll(){
  if(!supabase||!user){setError("Sign in first to save your University enrollment.");return;}
  if(!accepted||!pledge)return;
  setBusy(true);setError("");setNotice("");
  const now=new Date().toISOString();
  const {data,error:e}=await supabase.from("paver_university_enrollments").upsert({user_id:user.id,standards_reviewed_at:now,commitment_accepted_at:now,updated_at:now},{onConflict:"user_id"}).select("*").single();
  setBusy(false);
  if(e){setError(e.message);return;}
  setEnrollment(data);setNotice("Your Paver University commitment has been saved. Begin the required lessons and assessments below.");
 }

 function setAnswer(courseCode:string,index:number,value:number){
  setAnswers(current=>{
   const course=courses.find(x=>x.code===courseCode);
   const next=[...(current[courseCode]||new Array(course?.questions.length||4).fill(-1))];next[index]=value;
   return {...current,[courseCode]:next};
  });
  setResult(null);
 }

 async function submitAssessment(){
  if(!supabase||!user||!enrollment)return;
  const course=courses.find(x=>x.code===activeCourse);
  const submitted=answers[activeCourse]||[];
  if(!course||submitted.length!==course.questions.length||submitted.some(x=>x<0)){setError("Answer all questions before submitting.");return;}
  setBusy(true);setError("");setNotice("");setResult(null);
  const {data,error:e}=await supabase.rpc("submit_paver_university_assessment",{p_course_code:activeCourse,p_answers:submitted});
  setBusy(false);
  if(e){setError(e.message);return;}
  const row=Array.isArray(data)?data[0]:data;
  if(!row){setError("The assessment result could not be read. Please refresh and try again.");return;}
  const next={score:Number(row.score),passed:!!row.passed,attempt:Number(row.attempt_number),graduated:!!row.graduated};
  setResult(next);setAttempts(current=>({...current,[activeCourse]:next}));
  if(next.passed)setCompleted(current=>current.includes(activeCourse)?current:[...current,activeCourse]);
  if(next.graduated)setEnrollment((current:any)=>current?{...current,graduated_at:current.graduated_at||new Date().toISOString()}:current);
  setNotice(next.graduated?"You passed the final assessment. Your Paver Graduate milestone is now recorded.":next.passed?"You passed. Your course completion is saved to your Paver University record.":("You did not reach the "+(activeCourse==="09"?"80%":"75%")+" pass mark. Review the lesson and try again."));
 }

 const current=courses.find(x=>x.code===activeCourse)||courses[0];
 const currentAnswers=answers[activeCourse]||new Array(current.questions.length).fill(-1);
 const allAnswered=currentAnswers.length===current.questions.length&&currentAnswers.every(x=>x>=0);
 const corePassed=completed.filter(code=>code!=="09").length;

 return <main className="uni-shell">
  <header><Link href="/">✳ PAVE IT FORWARD</Link><nav><Link href="/world">Paver Network</Link><Link href="/impact">World map</Link><Link href="/profile">My profile</Link></nav></header>
  <section className="uni-hero"><span>PAVE IT FORWARD UNIVERSITY</span><h1>Learn the standard.<br/>Live the mission.</h1><p>Every Paver deserves a shared foundation in safety, respect, fairness, and responsibility—whether they help with their hands, knowledge, resources, or connections.</p><div className="uni-motto">Goodness has a destination. Every deed leaves a footprint.</div></section>
  <section className="levels"><div className="section-title"><span>THE LEARNING JOURNEY</span><h2>One identity. Earned recognition.</h2><p>Everyone is a Paver. These titles describe learning and leadership—not a person's worth or their ability to contribute.</p></div><div className="level-grid">{levels.map((l,i)=><article key={l[0]}><b>LEVEL {String(i).padStart(2,"0")}</b><h3>{l[0]}</h3><p>{l[1]}</p></article>)}</div></section>
  <section className="curriculum"><div className="section-title"><span>REQUIRED CURRICULUM</span><h2>Eight core courses. One final assessment.</h2><p>{completed.filter(code=>code!=="09").length} of 8 core courses passed. Core assessments require 75%; the final 10-question assessment requires 80%.</p></div>
   <div className="course-grid">{courses.map(course=><button key={course.code} className={"course-card "+(activeCourse===course.code?"selected":"")} onClick={()=>{setActiveCourse(course.code);setResult(attempts[course.code]||null);setNotice("");setError("");}}><span>{course.code==="09"?"FINAL ASSESSMENT":"COURSE "+course.code}</span><strong>{course.title}</strong><small>{course.summary}</small><b>{completed.includes(course.code)?"PASSED ✓":attempts[course.code]?"LAST SCORE "+attempts[course.code].score+"%":"LESSON + ASSESSMENT"}</b></button>)}</div>
   <article className="lesson-panel"><div className="lesson-head"><span>COURSE {current.code}</span><h2>{current.title}</h2><p>{current.summary}</p></div><div className="lesson-copy"><h3>Required lesson</h3>{current.lesson.map((p,i)=><p key={i}>{p}</p>)}</div><div className="assessment"><div className="assessment-head"><div><span>KNOWLEDGE CHECK</span><h3>Show what you learned</h3></div><b>75% TO PASS</b></div>{current.questions.map((q,qi)=><fieldset key={qi}><legend>{qi+1}. {q.prompt}</legend>{q.options.map((option,oi)=><label key={oi}><input type="radio" name={"q-"+current.code+"-"+qi} checked={currentAnswers[qi]===oi} onChange={()=>setAnswer(current.code,qi,oi)}/>{option}</label>)}</fieldset>)}<button className="submit-assessment" disabled={!enrollment||!allAnswered||busy||completed.includes(current.code)||(current.code==="09"&&corePassed!==8)} onClick={submitAssessment}>{busy?"Submitting…":completed.includes(current.code)?(current.code==="09"?"Graduate assessment passed":"Course passed"):current.code==="09"?"Submit final assessment":"Submit knowledge check"}</button>{current.code==="09"&&corePassed!==8&&<p className="attempt-note">Pass all eight core courses before the final assessment unlocks.</p>}{attempts[current.code]&&<p className="attempt-note">Latest attempt: {attempts[current.code].score}% · {attempts[current.code].passed?"Passed":"Not passed"} · Attempt {attempts[current.code].attempt}</p>}</div>
   </article>
  </section>
  <section className="recognition"><div><span>MASTER PAVER RECOGNITION</span><h2>Knowledge and deeds, together.</h2><p>Master Paver recognition requires advanced learning and examination, demonstrated service, and a sustained record of responsible conduct. It cannot be purchased or awarded solely for task volume.</p></div><div className="criteria"><b>01 · Academic mastery</b><b>02 · Demonstrated service</b><b>03 · Community trust</b></div></section>
  <section className="commitment"><span>THE PAVER COMMITMENT</span><h2>My promise as a Paver</h2><p>I will treat people with dignity, communicate honestly, respect boundaries and privacy, honor agreements, act safely, and take responsibility for my actions. I will never knowingly exploit another person's need or trust. I understand that every contribution—physical, remote, financial, or through knowledge—can help move a deed forward.</p>
  {user?<><label><input type="checkbox" checked={accepted} disabled={!!enrollment} onChange={e=>setAccepted(e.target.checked)}/> I have reviewed the learning standards.</label><label><input type="checkbox" checked={pledge} disabled={!!enrollment} onChange={e=>setPledge(e.target.checked)}/> I accept the Paver commitment.</label><button disabled={!accepted||!pledge||busy||!!enrollment} onClick={enroll}>{enrollment?"Enrollment saved":busy?"Saving…":"Accept and enroll in Paver University"}</button>{enrollment&&<p className="saved-status">Your enrollment and commitment are saved to your account. Complete all eight core lessons and knowledge checks, then pass the final assessment to earn the Paver Graduate milestone.</p>}</>:<p><Link href="/">Sign in on the home page</Link> to enroll and save your progress.</p>}
  {notice&&<p className="saved-status" role="status">{notice}</p>}{error&&<p className="error" role="alert">{error}</p>}
  {enrollment?.graduated_at&&<p className="saved-status">Paver Graduate milestone recorded on {new Date(enrollment.graduated_at).toLocaleDateString()}.</p>}
  <small>Passing the eight core courses records learning progress. Paver Graduate is recorded only after all eight core courses and the final assessment are passed. Master Paver and Paver Mentor recognition still require advanced study, demonstrated service, and review.</small></section>
  <footer><Link href="/world">Explore the Paver Network →</Link><p>Goodness has a destination. Every deed leaves a footprint.</p></footer>
  <style jsx>{`
   .uni-shell{min-height:100vh;background:#F5F8FC;color:#102A43;padding:0 max(18px,calc((100vw - 1060px)/2));font-family:Arial,sans-serif}.uni-shell header{height:72px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #DCE6F1}.uni-shell header a{color:#102A43;text-decoration:none;font-weight:900;font-size:13px}.uni-shell nav{display:flex;gap:20px}.uni-shell nav a{color:#526579;font-weight:700}.uni-hero{background:linear-gradient(125deg,#102A43,#17436B);color:white;border-radius:20px;padding:54px;margin:35px 0}.uni-hero>span,.section-title>span,.recognition>div>span,.commitment>span{font-size:10px;letter-spacing:.16em;font-weight:900;color:#7CCBFF}.uni-hero h1{font-size:clamp(42px,7vw,68px);line-height:1;letter-spacing:-.06em;margin:17px 0}.uni-hero p{color:#DCEBFA;line-height:1.7;max-width:650px;font-size:16px}.uni-motto{border-top:1px solid #ffffff33;margin-top:25px;padding-top:20px;font-weight:800}.section-title h2,.recognition h2,.commitment h2{font-size:clamp(29px,4vw,42px);letter-spacing:-.045em;margin:10px 0}.section-title p,.recognition p{color:#526579;line-height:1.65;max-width:700px}.levels,.curriculum{padding:24px 0 55px}.level-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:23px}.level-grid article{background:white;border:1px solid #DCE6F1;border-radius:14px;padding:19px}.level-grid b{font-size:9px;letter-spacing:.12em;color:#2563EB}.level-grid h3{font-size:18px;margin:12px 0 7px}.level-grid p,.course-card small{font-size:12px;line-height:1.6;color:#526579;margin:0}.course-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin:22px 0}.course-card{text-align:left;display:flex;flex-direction:column;gap:7px;background:white;border:1px solid #DCE6F1;border-radius:13px;padding:16px;color:#102A43}.course-card.selected{border:2px solid #2563EB;background:#EAF3FF}.course-card span,.assessment-head span,.lesson-head>span{font-size:9px;letter-spacing:.12em;color:#2563EB;font-weight:900}.course-card strong{font-size:15px}.course-card b{font-size:9px;color:#2563EB;letter-spacing:.06em;margin-top:4px}.lesson-panel{background:white;border:1px solid #DCE6F1;border-radius:16px;overflow:hidden}.lesson-head{padding:22px;background:#EAF3FF}.lesson-head h2{font-size:26px;margin:8px 0}.lesson-head p{color:#526579;font-size:13px;margin:0}.lesson-copy{padding:22px 22px 8px}.lesson-copy h3{margin:0 0 12px}.lesson-copy p{color:#526579;line-height:1.7;font-size:14px}.assessment{padding:20px 22px 24px;border-top:1px solid #DCE6F1}.assessment-head{display:flex;align-items:center;justify-content:space-between;gap:12px}.assessment-head h3{margin:6px 0}.assessment-head>b{font-size:10px;color:#2563EB}.assessment fieldset{border:0;border-top:1px solid #EAF3FF;margin:18px 0 0;padding:14px 0 0}.assessment legend{font-weight:800;font-size:13px;line-height:1.5;padding:0 0 8px}.assessment label{display:flex;align-items:flex-start;gap:9px;margin:9px 0;color:#526579;font-size:12px;line-height:1.5}.assessment input{accent-color:#2563EB;margin-top:2px}.submit-assessment{border:0;border-radius:9px;background:#2563EB;color:white;font-weight:800;padding:12px 16px;margin-top:18px}.submit-assessment:disabled{opacity:.45}.attempt-note{font-size:12px;color:#526579}.recognition{display:grid;grid-template-columns:1.2fr .8fr;gap:35px;background:#EAF3FF;border-radius:17px;padding:28px;margin:12px 0 55px}.recognition>div>span{color:#2563EB}.criteria{display:grid;align-content:center;gap:12px}.criteria b{background:white;border-radius:9px;padding:14px;font-size:13px}.commitment{background:white;border:1px solid #DCE6F1;border-radius:17px;padding:28px;margin-bottom:50px}.commitment>span{color:#2563EB}.commitment p{font-size:14px;line-height:1.8;color:#526579}.commitment label{display:flex;gap:10px;margin:14px 0;font-size:13px;font-weight:700}.commitment input{accent-color:#2563EB}.commitment button{border:0;background:#2563EB;color:white;padding:13px 17px;border-radius:9px;font-weight:800}.commitment button:disabled{opacity:.45}.commitment small{display:block;color:#718096;font-size:11px;margin-top:12px;line-height:1.5}.saved-status{background:#EAF3FF;padding:12px;border-radius:9px}.error{color:#A33E2D}.uni-shell footer{border-top:1px solid #DCE6F1;padding:25px 0 40px;display:flex;justify-content:space-between;gap:15px;flex-wrap:wrap;font-size:12px;color:#526579}.uni-shell footer a{color:#2563EB;font-weight:800;text-decoration:none}
   @media(max-width:700px){.uni-shell{padding:0 14px}.uni-shell header{height:auto;min-height:65px;align-items:flex-start;flex-direction:column;justify-content:center;gap:12px}.uni-shell nav{gap:13px;flex-wrap:wrap}.uni-hero{padding:30px 23px;margin:20px 0}.level-grid,.course-grid{grid-template-columns:1fr}.recognition{grid-template-columns:1fr}}
  `}</style>
 </main>
}
