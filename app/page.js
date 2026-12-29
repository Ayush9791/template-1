import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function Home() {
  let pharmacy = null, medicines = [], lastUpdated = null;
  const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  if (configured) {
    try {
      const supabase = await createClient();
      const { data } = await supabase.from("pharmacies").select("id,name,licence_number,licence_holder,address,phone,email,opening_hours,pharmacist_name,pharmacist_registration,website_notice").eq("is_published", true).limit(1).maybeSingle();
      pharmacy = data;
      if (data) {
        const { data: stock } = await supabase.from("medicines").select("id,name,brand,generic_name,strength,pack_size,category,public_status,mrp,updated_at").eq("pharmacy_id", data.id).eq("is_published", true).order("name");
        medicines = stock || [];
        lastUpdated = medicines.reduce((latest, item) => item.updated_at && (!latest || item.updated_at > latest) ? item.updated_at : latest, null);
      }
    } catch { /* Empty state is intentional until a pharmacy is configured. */ }
  }
  const store = pharmacy || {
    name: process.env.NEXT_PUBLIC_PHARMACY_NAME || "Your Pharmacy",
    licence_number: null, licence_holder: null, address: null, phone: null, email: null,
    opening_hours: null, pharmacist_name: null, pharmacist_registration: null
  };
  return <>
    <div className="topline"><div className="shell"><span>Pharmacy information and published stock</span><span>{lastUpdated ? `Stock updated ${new Date(lastUpdated).toLocaleDateString("en-IN")}` : "Stock information not yet published"}</span></div></div>
    <header className="site-header"><div className="shell nav"><Link className="brand" href="/"><span className="brand-mark">+</span>{store.name}</Link><nav className="navlinks"><a href="#details">Pharmacy details</a><a href="#pharmacist">Pharmacist</a><a href="#stock">Medicine stock</a><a href="#contact">Contact</a></nav><div className="actions"><Link className="btn secondary" href="/login">Staff login</Link>{store.phone && <a className="btn" href={`tel:${store.phone}`}>Call pharmacy</a>}</div></div></header>
    <main><section className="hero"><div className="shell hero-grid"><div><div className="eyebrow">Licensed pharmacy · Public information</div><h1>Clear pharmacy information. Reliable service.</h1><p className="lead">View pharmacy details, registered pharmacist information and the latest medicine availability published by this store. Please contact the pharmacy to confirm stock before visiting.</p><div className="hero-actions"><a className="btn" href="#stock">View medicine stock</a><a className="btn secondary" href="#contact">Contact pharmacy</a></div></div><aside className="preview-card"><div className="preview-top"><span className="eyebrow">Store information</span><span className="status">Public page</span></div><h3 style={{fontFamily:"Manrope",fontSize:23,margin:"18px 0 5px"}}>{store.name}</h3><p className="muted" style={{margin:0}}>{store.address || "Pharmacy address will appear here after setup."}</p><div className="preview-line"/><div className="between"><span className="muted">Drug licence</span><strong>{store.licence_number || "Not published"}</strong></div><div className="between" style={{marginTop:12}}><span className="muted">Appointed pharmacist</span><strong>{store.pharmacist_name || "Not published"}</strong></div></aside></div></section>
    <section className="section" id="details"><div className="shell"><div className="section-head"><div><div className="eyebrow">01 / Store identity</div><h2>Pharmacy details</h2><p>Information supplied and maintained by the pharmacy.</p></div></div><div className="grid3">{[["Registered pharmacy name",store.name],["Drug licence number",store.licence_number],["Licence holder",store.licence_holder],["Licensed premises address",store.address],["Business hours",store.opening_hours],["Contact number",store.phone]].map(([label,value])=><article className="info-card" key={label}><div className="label">{label}</div><strong>{value || "Not published"}</strong></article>)}</div></div></section>
    <section className="section" id="pharmacist" style={{background:"#edf4f1"}}><div className="shell split"><div><div className="eyebrow">02 / Registered professional</div><h2 style={{fontFamily:"Manrope",fontSize:30}}>Appointed pharmacist</h2><p className="muted">Details of the pharmacist appointed at these premises.</p></div><article className="panel"><h3>{store.pharmacist_name || "Pharmacist details not published"}</h3><p className="muted">Registration number: {store.pharmacist_registration || "Not published"}</p></article></div></section>
    <section className="section" id="stock"><div className="shell"><div className="section-head"><div><div className="eyebrow">03 / Public stock list</div><h2>Medicine availability</h2><p>Only products explicitly published by the pharmacy appear here.</p></div></div><StockTable medicines={medicines}/></div></section>
    <section className="section" id="contact" style={{background:"#edf4f1"}}><div className="shell split"><div><div className="eyebrow">04 / Contact</div><h2 style={{fontFamily:"Manrope",fontSize:30}}>Visit or contact the pharmacy</h2><p className="muted">Call ahead to confirm current availability and opening hours.</p></div><div className="panel"><h3>{store.name}</h3><p>{store.address || "Address not published"}</p><p className="muted">{store.phone || "Phone not published"}</p><p className="muted">{store.email || ""}</p>{store.phone && <a className="btn" href={`tel:${store.phone}`}>Call pharmacy</a>}</div></div></section>
    <div className="shell legal"><strong>Important:</strong> This is a configurable website template, not legal advice or a compliance certificate. The pharmacy is responsible for verifying licence, pharmacist, stock and pricing information and confirming current disclosure requirements with the relevant Drug Inspector. Stock availability can change. Prescription and dispensing rules continue to apply.</div></main>
    <footer className="footer"><div className="shell"><strong>{store.name}</strong><small>Public information website · {new Date().getFullYear()}</small></div></footer>
  </>;
}

function StockTable({ medicines }) {
  return <div className="table-wrap">{medicines.length ? <table><thead><tr><th>Medicine</th><th>Category</th><th>Strength / pack</th><th>Availability</th><th>MRP (₹)</th></tr></thead><tbody>{medicines.map(m=><tr key={m.id}><td><strong>{m.name}</strong>{m.brand ? <div className="muted">{m.brand}</div> : null}</td><td>{m.category || "—"}</td><td>{[m.strength,m.pack_size].filter(Boolean).join(" · ") || "—"}</td><td><span className={`pill ${m.public_status === "out_of_stock" ? "out" : m.public_status === "limited" ? "limited" : ""}`}>{m.public_status === "out_of_stock" ? "Out of stock" : m.public_status === "limited" ? "Limited" : "In stock"}</span></td><td>{m.mrp ?? "—"}</td></tr>)}</tbody></table> : <div className="empty"><strong>No stock list has been published.</strong><p>Contact the pharmacy directly to check availability.</p></div>}</div>;
}
