"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Footprint = {
  id: string;
  subject_type: string;
  category: string;
  title: string;
  description: string | null;
  display_name: string | null;
  organization_name: string | null;
  city: string | null;
  region: string | null;
  country: string | null;
  map_latitude: number | null;
  map_longitude: number | null;
  location_precision: string;
  activity_year: number | null;
  created_at: string;
};

const land = [
  "M95 92 L130 55 195 43 239 62 252 93 224 119 215 150 185 169 160 151 143 124 112 121 Z",
  "M209 178 L244 186 267 222 261 269 244 314 224 351 204 323 195 276 181 235 Z",
  "M365 83 L395 66 433 72 451 91 438 112 405 117 384 103 Z",
  "M430 135 L466 119 511 130 538 159 526 205 500 249 477 297 447 285 430 244 416 199 397 167 Z",
  "M506 91 L548 63 613 54 675 65 713 91 770 93 815 123 851 160 831 188 784 182 758 208 721 201 688 226 651 205 618 222 584 190 552 181 530 144 Z",
  "M757 273 L790 257 826 271 845 299 832 328 795 339 767 317 Z",
  "M884 347 L905 339 919 353 910 371 889 370 Z"
];

function project(lon: number, lat: number) {
  return { x: 480 + lon * 2.35, y: 240 - lat * 2.15 };
}

export default function ImpactPage() {
  const [items, setItems] = useState<Footprint[]>([]);
  const [category, setCategory] = useState("All");
  const [kind, setKind] = useState("All");
  const [zoom, setZoom] = useState(1);
  const [selected, setSelected] = useState<Footprint | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      if (!supabase) {
        setError("Community map connection is not configured yet.");
        setLoading(false);
        return;
      }
      const { data, error: queryError } = await supabase
        .from("world_map_public")
        .select("id,subject_type,category,title,description,display_name,organization_name,city,region,country,map_latitude,map_longitude,location_precision,activity_year,created_at")
        .order("created_at", { ascending: false })
        .limit(500);
      if (!active) return;
      if (queryError) setError(queryError.message);
      else setItems((data || []) as Footprint[]);
      setLoading(false);
    }
    load();
    return () => { active = false; };
  }, []);

  const categories = useMemo(() => ["All", ...Array.from(new Set(items.map(x => x.category).filter(Boolean))).sort()], [items]);
  const filtered = useMemo(() => items.filter(item => {
    const categoryMatch = category === "All" || item.category === category;
    const kindMatch = kind === "All" || (kind === "People & deeds" ? item.subject_type !== "organization" : item.subject_type === "organization");
    return categoryMatch && kindMatch;
  }), [items, category, kind]);
  const mapped = filtered.filter(x => x.map_latitude !== null && x.map_longitude !== null && x.location_precision === "city");

  return (
    <main className="impact-shell">
      <header className="impact-header">
        <Link href="/" className="impact-brand"><span>✳</span> PAVE IT FORWARD</Link>
        <Link href="/" className="impact-back">← Back to community</Link>
      </header>
      <section className="impact-intro">
        <span className="impact-eyebrow">THE WORLD OF GOOD DEEDS</span>
        <h1>See where goodness <em>lands.</em></h1>
        <p>Every deed leaves a footprint. Explore the people and organizations making a difference, one community at a time.</p>
      </section>
      <section className="impact-controls" aria-label="Map filters">
        <div className="impact-tabs">
          {["All", "People & deeds", "Organizations"].map(value => <button key={value} className={kind === value ? "selected" : ""} onClick={() => setKind(value)}>{value}</button>)}
        </div>
        <label className="impact-filter">Category
          <select value={category} onChange={e => setCategory(e.target.value)}>{categories.map(value => <option key={value}>{value}</option>)}</select>
        </label>
        <label className="impact-zoom">Zoom <input aria-label="Map zoom" type="range" min="1" max="2.6" step="0.1" value={zoom} onChange={e => setZoom(Number(e.target.value))} /></label>
      </section>
      <section className="impact-map-card">
        <div className="impact-map-top"><span>GLOBAL FOOTPRINTS</span><strong>{mapped.length.toLocaleString()} mapped {mapped.length === 1 ? "footprint" : "footprints"}</strong></div>
        <div className="impact-map">
          <svg viewBox="0 0 960 480" role="img" aria-label="World map showing public community footprints">
            <defs>
              <pattern id="impact-grid" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M48 0H0V48" fill="none" stroke="#d6e2d9" strokeWidth="1" /></pattern>
              <radialGradient id="impact-glow"><stop offset="0%" stopColor="#c6ef72" stopOpacity=".95"/><stop offset="100%" stopColor="#c6ef72" stopOpacity="0"/></radialGradient>
            </defs>
            <rect width="960" height="480" fill="url(#impact-grid)" />
            <g transform={`translate(${480 - 480 * zoom} ${240 - 240 * zoom}) scale(${zoom})`}>
              {land.map((path, index) => <path key={index} d={path} fill="#dbe9dc" stroke="#a9c4ae" strokeWidth="1.5" />)}
              {mapped.map(item => {
                const point = project(item.map_longitude as number, item.map_latitude as number);
                return <g key={item.id} onClick={() => setSelected(item)} style={{ cursor: "pointer" }}>
                  <circle cx={point.x} cy={point.y} r="23" fill="url(#impact-glow)" />
                  <circle cx={point.x} cy={point.y} r="6" fill="#26744d" stroke="#fff" strokeWidth="2" />
                </g>;
              })}
            </g>
          </svg>
          {mapped.length === 0 && <div className="impact-empty">
            <span className="impact-spark">✳</span>
            <strong>{loading ? "Finding the footprints…" : error ? "The map needs a connection" : "The first footprint starts here."}</strong>
            <p>{loading ? "Loading public community activity." : error || "As people share verified deeds and public impact, their city-level footprints will appear on this map. Private addresses stay private."}</p>
            {!loading && !error && <Link href="/#needs">Explore needs and start a good deed →</Link>}
          </div>}
        </div>
        <div className="impact-map-legend"><span><i /> Public city-level footprint</span><span>Private street addresses are never shown</span></div>
      </section>
      {selected && <section className="impact-selected"><button onClick={() => setSelected(null)}>×</button><span>{selected.category} · {selected.activity_year || "Community deed"}</span><h2>{selected.title}</h2><p>{selected.description}</p><small>{[selected.city, selected.region, selected.country].filter(Boolean).join(", ")}</small></section>}
      <section className="impact-history">
        <div><span className="impact-eyebrow">VISIBLE ACTIONS</span><h2>Good deeds, growing outward.</h2><p>Only public activity shared by its owner appears here.</p></div>
        <div className="impact-history-list">
          {filtered.length === 0 && !loading ? <div className="impact-history-empty">No public footprints in this view yet. Your next good deed can start the history.</div> : filtered.map(item => <article key={item.id}>
            <span className="impact-dot" />
            <div><small>{item.category} · {item.activity_year || new Date(item.created_at).getFullYear()}</small><h3>{item.title}</h3><p>{item.description || "A positive action in the community."}</p><span>{[item.city, item.region, item.country].filter(Boolean).join(", ") || "Location kept private"}</span></div>
            <b>{item.subject_type === "organization" ? "ORG" : "PAVER"}</b>
          </article>)}
        </div>
      </section>
      <footer className="impact-footer">Goodness has a destination. Every deed leaves a footprint.</footer>
      <style jsx>{`
        .impact-shell{min-height:100vh;background:#f5f7f2;color:#19271f;padding:0 max(20px,calc((100vw - 1180px)/2));font-family:Arial,sans-serif}
        .impact-header{height:76px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #e0e8df}
        .impact-brand{font-weight:900;letter-spacing:.04em;color:#193d2b;text-decoration:none}.impact-brand span{display:inline-grid;place-items:center;background:#176b4a;color:white;width:34px;height:34px;border-radius:11px;margin-right:9px}
        .impact-back{color:#37694d;text-decoration:none;font-weight:700;font-size:14px}
        .impact-intro{padding:52px 0 28px;max-width:720px}.impact-eyebrow{font-size:11px;letter-spacing:.16em;font-weight:900;color:#28734b}.impact-intro h1{font-size:clamp(38px,6vw,62px);letter-spacing:-.055em;margin:13px 0}.impact-intro h1 em{color:#26744d;font-style:normal}.impact-intro p,.impact-history>div>p{color:#65756a;line-height:1.7;font-size:16px;max-width:620px}
        .impact-controls{display:flex;align-items:center;gap:18px;flex-wrap:wrap;margin:12px 0 16px}.impact-tabs{display:flex;gap:6px;background:#e8eee7;padding:5px;border-radius:13px}.impact-tabs button{border:0;background:transparent;padding:10px 13px;border-radius:9px;color:#5f7164;font-weight:700}.impact-tabs button.selected{background:white;color:#1d633e;box-shadow:0 2px 8px #193d2b12}
        .impact-filter,.impact-zoom{display:flex;align-items:center;gap:8px;color:#617267;font-size:12px;font-weight:800}.impact-filter select{border:1px solid #dce5db;background:white;border-radius:9px;padding:10px;color:#23372a}.impact-zoom input{accent-color:#26744d}
        .impact-map-card{background:white;border:1px solid #e0e8df;border-radius:20px;overflow:hidden;box-shadow:0 12px 35px #193d2b0b}.impact-map-top{display:flex;justify-content:space-between;padding:17px 20px;border-bottom:1px solid #edf1eb;font-size:11px;letter-spacing:.12em;color:#67806d;font-weight:900}.impact-map-top strong{letter-spacing:0;color:#28734b;font-size:12px}.impact-map{position:relative;background:#f0f6f0;min-height:300px}.impact-map svg{width:100%;height:auto;display:block}.impact-empty{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:25px;pointer-events:none}.impact-spark{font-size:30px;color:#38835a;margin-bottom:9px}.impact-empty strong{font-size:19px}.impact-empty p{font-size:13px;line-height:1.6;color:#6b7a70;max-width:420px;margin:8px 0}.impact-empty a{pointer-events:auto;color:#247448;font-weight:800;text-decoration:none;font-size:13px;margin-top:6px}.impact-map-legend{display:flex;justify-content:space-between;gap:10px;padding:13px 20px;color:#718075;font-size:11px}.impact-map-legend span:first-child{display:flex;align-items:center;gap:7px}.impact-map-legend i{width:9px;height:9px;border-radius:50%;background:#26744d;display:inline-block}
        .impact-selected{margin-top:15px;background:white;border:1px solid #dfe8df;border-radius:15px;padding:18px;position:relative}.impact-selected button{position:absolute;right:12px;top:10px;border:0;background:none;font-size:23px}.impact-selected span,.impact-selected small{color:#6c7b70;font-size:12px}.impact-selected h2{margin:8px 0}.impact-selected p{color:#5d6e62}
        .impact-history{display:grid;grid-template-columns:.8fr 1.2fr;gap:45px;padding:54px 0}.impact-history h2{font-size:28px;letter-spacing:-.04em;margin:12px 0}.impact-history-list{display:flex;flex-direction:column}.impact-history-list article{display:grid;grid-template-columns:12px 1fr auto;gap:13px;padding:17px 0;border-bottom:1px solid #e1e9df}.impact-dot{width:9px;height:9px;background:#7dbb87;border-radius:50%;margin-top:6px}.impact-history-list small,.impact-history-list article>div>span{color:#718075;font-size:11px}.impact-history-list h3{font-size:16px;margin:6px 0}.impact-history-list p{color:#65756a;font-size:13px;line-height:1.5;margin:0 0 7px}.impact-history-list article>b{font-size:9px;letter-spacing:.1em;color:#27734b;background:#e8f2e8;border-radius:6px;padding:6px 7px;height:max-content}.impact-history-empty{padding:25px;border:1px dashed #c8d8c9;border-radius:12px;color:#6a7a6d;font-size:14px;line-height:1.6}.impact-footer{text-align:center;padding:28px 0 40px;color:#718075;font-size:12px;border-top:1px solid #e1e9df}
        @media(max-width:700px){.impact-shell{padding:0 16px}.impact-header{height:64px}.impact-intro{padding:38px 0 20px}.impact-controls{gap:11px}.impact-tabs{width:100%;justify-content:space-between}.impact-tabs button{font-size:11px;padding:10px 8px}.impact-map-legend{flex-direction:column}.impact-history{grid-template-columns:1fr;gap:18px;padding:38px 0}.impact-map{min-height:240px}}
      `}</style>
    </main>
  );
}
