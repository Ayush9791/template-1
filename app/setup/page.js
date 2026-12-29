"use client";
import {useState} from "react";
import Link from "next/link";
import {createClient} from "@/lib/supabase/client";
export default function SetupPage(){
 const [form,setForm]=useState({name:"",licence:"",address:"",email:"",password:""});
 const [notice,setNotice]=useState("");const [error,setError]=useState("");const [busy,setBusy]=useState(false);
 const change=e=>setForm({...form,[e.target.name]:e.target.value});
 async function submit(e){
  e.preventDefault();setBusy(true);setError("");setNotice("");
  try{
   const supabase=createClient();
   const result=await supabase.auth.signUp({email:form.email,password:form.password});
   if(result.error)throw result.error;
   if(!result.data.session){setNotice("Check your email to confirm the account, then sign in.");setBusy(false);return;}
   const created=await supabase.rpc("create_pharmacy_for_current_user",{pharmacy_name:form.name,licence_no:form.licence||null,premises_address:form.address||null});
   if(created.error)throw created.error;
   window.location.assign("/dashboard");
  }catch(err){setError(err.message||"Setup failed.");setBusy(false);}
 }
 return <main className="auth-wrap"><section className="auth-card"><Link className="brand" href="/"><span className="brand-mark">+</span>Pharmacy Manager</Link><h1>Set up your pharmacy</h1><p className="muted">Create the first owner account for this deployment.</p><div className="notice">After the first owner is registered, turn off open registration in Supabase Auth.</div><form className="form" onSubmit={submit}>
 <label>Pharmacy name<input className="field" name="name" required value={form.name} onChange={change}/></label>
 <label>Drug licence number<input className="field" name="licence" value={form.licence} onChange={change}/></label>
 <label>Licensed premises address<textarea className="field" name="address" rows="2" value={form.address} onChange={change}/></label>
 <label>Owner email<input className="field" name="email" type="email" required value={form.email} onChange={change}/></label>
 <label>Account password<input className="field" name="password" type="password" minLength="10" required value={form.password} onChange={change}/></label>
 {error&&<div className="notice">{error}</div>}{notice&&<div className="notice">{notice}</div>}
 <button className="btn" disabled={busy}>{busy?"Creating…":"Create owner account"}</button></form><p><Link href="/login" className="text-btn">Already have an account? Sign in</Link></p></section></main>;
}