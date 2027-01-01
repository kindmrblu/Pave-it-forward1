"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Profile = {
  user_id: string;
  display_name: string;
  headline: string | null;
  bio: string | null;
  city: string | null;
  state_region: string | null;
  country: string | null;
  availability: string | null;
  interests: string[];
  skills: string[];
  service_categories: string[];
  profile_photo_path: string | null;
  is_discoverable: boolean;
  stripe_charges_enabled: boolean;
  stripe_payouts_enabled: boolean;
};

const emptyProfile = (userId: string, email: string): Profile => ({
  user_id: userId,
  display_name: email.split("@")[0] || "Community Paver",
  headline: "",
  bio: "",
  city: "",
  state_region: "",
  country: "US",
  availability: "",
  interests: [],
  skills: [],
  service_categories: [],
  profile_photo_path: null,
  is_discoverable: false,
  stripe_charges_enabled: false,
  stripe_payouts_enabled: false,
});

const splitList = (value: string) => value.split(",").map(x => x.trim()).filter(Boolean).slice(0, 20);

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [skills, setSkills] = useState("");
  const [categories, setCategories] = useState("");
  const [interests, setInterests] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoUrl, setPhotoUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [connectBusy, setConnectBusy] = useState(false);

  useEffect(() => {
    const client = supabase;
    if (!client) return;
    client.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      setUser(data.user);
      const { data: row, error: loadError } = await client
        .from("paver_profiles").select("user_id,display_name,country,region,bio,interests,is_discoverable,created_at,updated_at,headline,skills,service_categories,profile_photo_path,city,state_region,availability,updated_profile_at,stripe_charges_enabled,stripe_payouts_enabled").eq("user_id", data.user.id).maybeSingle();
      if (loadError) { setError(loadError.message); return; }
      const next = row ? row as Profile : emptyProfile(data.user.id, data.user.email || "");
      setProfile(next);
      setSkills((next.skills || []).join(", "));
      setCategories((next.service_categories || []).join(", "));
      setInterests((next.interests || []).join(", "));
      if (next.profile_photo_path) {
        const { data: image } = await client.storage.from("paver-profile-photos").createSignedUrl(next.profile_photo_path, 3600);
        setPhotoUrl(image?.signedUrl || "");
      }
    });
  }, []);

  function change<K extends keyof Profile>(key: K, value: Profile[K]) {
    setProfile(current => current ? { ...current, [key]: value } : current);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !user || !profile) return;
    setBusy(true); setError(""); setNotice("");
    let photoPath = profile.profile_photo_path;
    if (photo) {
      if (photo.size > 5 * 1024 * 1024) {
        setBusy(false); setError("Profile photos must be 5 MB or smaller."); return;
      }
      const extension = photo.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = user.id + "/" + crypto.randomUUID() + "." + extension;
      const { error: uploadError } = await supabase.storage.from("paver-profile-photos")
        .upload(path, photo, { contentType: photo.type, upsert: false });
      if (uploadError) { setBusy(false); setError(uploadError.message); return; }
      photoPath = path;
    }
    const payload = {
      user_id: user.id,
      display_name: profile.display_name.trim(),
      headline: profile.headline?.trim() || null,
      bio: profile.bio?.trim() || null,
      city: profile.city?.trim() || null,
      state_region: profile.state_region?.trim() || null,
      country: profile.country?.trim() || null,
      availability: profile.availability?.trim() || null,
      skills: splitList(skills),
      service_categories: splitList(categories),
      interests: splitList(interests),
      profile_photo_path: photoPath,
      is_discoverable: profile.is_discoverable,
      updated_profile_at: new Date().toISOString(),
    };
    if (!payload.display_name) {
      setBusy(false); setError("Please enter a display name."); return;
    }
    const { error: saveError } = await supabase.from("paver_profiles").upsert(payload, { onConflict: "user_id" });
    setBusy(false);
    if (saveError) { setError(saveError.message); return; }
    setProfile({ ...profile, ...payload, profile_photo_path: photoPath });
    setPhoto(null);
    if (photoPath) {
      const { data } = await supabase.storage.from("paver-profile-photos").createSignedUrl(photoPath, 3600);
      setPhotoUrl(data?.signedUrl || "");
    }
    setNotice("Your Paver profile has been saved.");
  }

  async function connectStripe(action: "start_onboarding" | "refresh_status") {
    if (!supabase || !profile) return;
    setConnectBusy(true); setError(""); setNotice("");
    const { data, error: invokeError } = await supabase.functions.invoke("paver-stripe-connect", { body: { action } });
    setConnectBusy(false);
    if (invokeError || data?.error) { setError(data?.error || invokeError?.message || "Stripe could not be reached."); return; }
    if (data?.url) { window.location.assign(data.url); return; }
    if (data?.connected) {
      change("stripe_charges_enabled", !!data.charges_enabled);
      change("stripe_payouts_enabled", !!data.payouts_enabled);
      setNotice(data.charges_enabled && data.payouts_enabled ? "Stripe is ready to accept payments and send payouts." : "Stripe is connected, but verification steps may remain.");
    } else setNotice("Save your Paver profile before starting Stripe verification.");
  }

  if (!supabase) return <main className="profile-shell"><p>Database connection is not configured.</p><Link href="/">Back home</Link></main>;
  if (!user) return <main className="profile-shell"><header><Link href="/">← Pave It Forward</Link></header><section className="profile-card"><h1>Your Paver profile</h1><p>Sign in to create and manage your profile.</p><Link className="profile-button" href="/">Sign in</Link></section></main>;
  if (!profile) return <main className="profile-shell"><p>{error || "Loading your profile…"}</p></main>;

  return (
    <main className="profile-shell">
      <header className="profile-header"><Link href="/">✳ PAVE IT FORWARD</Link><Link href="/">Back to community →</Link></header>
      <section className="profile-intro"><span>YOUR COMMUNITY IDENTITY</span><h1>Every good deed has a person behind it.</h1><p>Build a profile that shows what you can do, where you help, and the footprint you leave.</p></section>
      {notice && <div className="profile-notice">{notice}</div>}
      {error && <div className="profile-error">{error}</div>}
      <form className="profile-card" onSubmit={save}>
        <div className="profile-photo-row">
          <div className="profile-avatar">{photoUrl ? <img src={photoUrl} alt="Paver profile" /> : <span>{profile.display_name.slice(0,1).toUpperCase()}</span>}</div>
          <div><label htmlFor="paver-photo">Profile photo</label><input id="paver-photo" type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setPhoto(e.target.files?.[0] || null)} /><small>JPG, PNG or WebP · up to 5 MB</small></div>
        </div>
        <div className="profile-grid">
          <label>Display name<input required maxLength={80} value={profile.display_name} onChange={e => change("display_name", e.target.value)} /></label>
          <label>Headline<input maxLength={100} value={profile.headline || ""} onChange={e => change("headline", e.target.value)} placeholder="A little about the help you offer" /></label>
          <label className="wide">About you<textarea maxLength={1200} rows={4} value={profile.bio || ""} onChange={e => change("bio", e.target.value)} placeholder="Tell your community what matters to you and how you like to help." /></label>
          <label>City<input maxLength={80} value={profile.city || ""} onChange={e => change("city", e.target.value)} /></label>
          <label>State / region<input maxLength={80} value={profile.state_region || ""} onChange={e => change("state_region", e.target.value)} /></label>
          <label>Country code<input maxLength={2} value={profile.country || ""} onChange={e => change("country", e.target.value.toUpperCase())} placeholder="US" /></label>
          <label>Availability<input maxLength={120} value={profile.availability || ""} onChange={e => change("availability", e.target.value)} placeholder="Weekends, evenings…" /></label>
          <label className="wide">Skills <small>Separate with commas</small><input value={skills} onChange={e => setSkills(e.target.value)} placeholder="Snow removal, painting, moving help" /></label>
          <label className="wide">Services you offer <small>Separate with commas</small><input value={categories} onChange={e => setCategories(e.target.value)} placeholder="Snow & yard, Home help, Transportation" /></label>
          <label className="wide">Interests <small>Separate with commas</small><input value={interests} onChange={e => setInterests(e.target.value)} placeholder="Community projects, seniors, animals" /></label>
        </div>
        <label className="profile-toggle"><input type="checkbox" checked={profile.is_discoverable} onChange={e => change("is_discoverable", e.target.checked)} /><span><strong>Show my profile to the community</strong><small>When enabled, signed-in members can discover your Paver profile. Your street address is never displayed.</small></span></label>
        <button className="profile-button" disabled={busy}>{busy ? "Saving…" : "Save Paver profile"}</button>
      </form>
      <section className="profile-card stripe-card">
        <div><span className="profile-kicker">PAID TASKS</span><h2>Set up secure Paver payouts</h2><p>Connect a Stripe account to complete identity verification and receive payouts for paid tasks. This does not charge you or start a paid task.</p></div>
        <div className="stripe-status"><span>Payments: {profile.stripe_charges_enabled ? "Enabled" : "Not enabled"}</span><span>Payouts: {profile.stripe_payouts_enabled ? "Enabled" : "Not enabled"}</span></div>
        <div className="profile-actions"><button type="button" className="profile-button" disabled={connectBusy} onClick={() => connectStripe("start_onboarding")}>{connectBusy ? "Connecting…" : "Set up / continue Stripe"}</button><button type="button" className="profile-secondary" disabled={connectBusy} onClick={() => connectStripe("refresh_status")}>Refresh verification</button></div>
        <small>Stripe verification must be completed before paid-task payouts can be enabled.</small>
      </section>
      <footer className="profile-footer">Goodness has a destination. Every deed leaves a footprint.</footer>
      <style jsx>{`
        .profile-shell{min-height:100vh;background:#F5F8FC;color:#102A43;padding:0 max(18px,calc((100vw - 980px)/2));font-family:Arial,sans-serif}
        .profile-header{height:72px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #DCE6F1}.profile-header a{color:#102A43;text-decoration:none;font-weight:800;font-size:13px}
        .profile-intro{padding:42px 0 22px;max-width:700px}.profile-intro>span,.profile-kicker{font-size:10px;letter-spacing:.15em;font-weight:900;color:#2563EB}.profile-intro h1{font-size:clamp(32px,5vw,48px);letter-spacing:-.05em;line-height:1.08;margin:12px 0}.profile-intro p,.stripe-card p{color:#526579;line-height:1.65}
        .profile-card{background:white;border:1px solid #DCE6F1;border-radius:18px;padding:24px;margin:16px 0;box-shadow:0 10px 28px #102A4309}.profile-photo-row{display:flex;align-items:center;gap:16px;padding-bottom:22px;border-bottom:1px solid #EAF3FF;margin-bottom:22px}.profile-avatar{width:76px;height:76px;border-radius:50%;background:#DCEBFA;display:grid;place-items:center;overflow:hidden;color:#2563EB;font-size:28px;font-weight:900}.profile-avatar img{width:100%;height:100%;object-fit:cover}.profile-photo-row label,.profile-grid label{display:block;font-size:12px;font-weight:800;color:#344B63}.profile-photo-row input{display:block;margin:8px 0}.profile-photo-row small,.profile-grid small,.profile-toggle small,.stripe-card>small{display:block;color:#718096;font-size:11px;font-weight:400;margin-top:5px}
        .profile-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px}.profile-grid label input,.profile-grid label textarea{display:block;width:100%;box-sizing:border-box;border:1px solid #DCE6F1;border-radius:9px;padding:12px;margin-top:7px;font:inherit;font-size:14px;background:#fff;color:#102A43}.profile-grid .wide{grid-column:1/-1}.profile-toggle{display:flex;gap:11px;align-items:flex-start;margin:22px 0;padding:15px;background:#EAF3FF;border-radius:12px}.profile-toggle input{margin-top:3px;accent-color:#2563EB}.profile-toggle strong{font-size:13px}.profile-button,.profile-secondary{border:0;border-radius:10px;padding:12px 17px;background:#2563EB;color:white;font-weight:800;font-size:13px;cursor:pointer;text-decoration:none;display:inline-block}.profile-button:disabled,.profile-secondary:disabled{opacity:.6;cursor:wait}.stripe-card h2{margin:8px 0;font-size:22px}.stripe-status{display:flex;gap:12px;flex-wrap:wrap;margin:16px 0}.stripe-status span{background:#EAF3FF;color:#244A73;padding:8px 11px;border-radius:8px;font-size:12px;font-weight:700}.profile-actions{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px}.profile-secondary{background:#EAF3FF;color:#244A73}.profile-notice,.profile-error{padding:13px 16px;border-radius:10px;margin:12px 0;font-size:13px}.profile-notice{background:#EAF3FF;color:#244A73}.profile-error{background:#fff0ed;color:#a33e2d}.profile-footer{text-align:center;padding:28px 0 40px;color:#778479;font-size:12px}
        @media(max-width:620px){.profile-shell{padding:0 14px}.profile-card{padding:17px}.profile-grid{grid-template-columns:1fr}.profile-grid .wide{grid-column:auto}.profile-header{height:62px}.profile-intro{padding-top:32px}}
      `}</style>
    </main>
  );
}
