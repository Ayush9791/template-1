"use client";
import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [email,setEmail]=useState(""); const [password,setPassword]=useState(""); const [error,setError]=useState(""); const [busy,setBusy]=useState(false);
  async function submit(e){e.preventDefault();setBusy(true);setError("");const supabase=createClient();const {error}=await supabase.auth.signInWithPassword({email,password});if(error){setError(error.message);setBusy(false);return;}window.location.href="/dashboard";}
  return <main className="auth-wrap"><section className="auth-card"><Link className="brand" href="/"><span className="brand-mark">+</span>Pharmacy Manager</Link><h1>Staff sign in</h1><p className="muted">Access your pharmacy's stock and store information.</p>{!process.env.NEXT_PUBLIC_SUPABASE_URL && <div className="notice">Connect a Supabase project to enable authentication.</div>}<form className="form" onSubmit={submit}><label>Email address<input className="field" type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Password<input className="field" type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></label>{error && <div className="notice">{error}</div>}<button className="btn" disabled={busy}>{busy?"Signing in…":"Sign in"}</button></form><p className="muted" style={{fontSize:12,marginTop:20}}>New pharmacy? Set up the database and create the first owner account using the deployment guide.</p><Link href="/" className="text-btn">Back to public website</Link></section></main>;
}
