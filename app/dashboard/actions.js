"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function context(allowed=["owner","admin","pharmacist"]) {
  const supabase=await createClient();
  const {data:{user}}=await supabase.auth.getUser();
  if(!user) redirect("/login");
  const {data:member}=await supabase.from("pharmacy_members").select("pharmacy_id,role").eq("user_id",user.id).eq("is_active",true).maybeSingle();
  if(!member || !allowed.includes(member.role)) throw new Error("You do not have permission to perform this action.");
  return {supabase,user,member};
}
export async function addMedicine(formData) {
  const {supabase,user,member}=await context();
  const name=String(formData.get("name")||"").trim();
  const quantity=Number(formData.get("quantity"));
  const mrp=formData.get("mrp") ? Number(formData.get("mrp")) : null;
  if(!name || name.length>120 || !Number.isInteger(quantity) || quantity<0 || (mrp!==null && (!Number.isFinite(mrp)||mrp<0))) throw new Error("Invalid medicine details.");
  const payload={pharmacy_id:member.pharmacy_id,name,brand:String(formData.get("brand")||"").trim()||null,generic_name:String(formData.get("generic_name")||"").trim()||null,strength:String(formData.get("strength")||"").trim()||null,pack_size:String(formData.get("pack_size")||"").trim()||null,category:String(formData.get("category")||"").trim()||null,quantity,expiry_date:String(formData.get("expiry_date")||"")||null,mrp,public_status:["in_stock","limited","out_of_stock"].includes(formData.get("public_status"))?formData.get("public_status"):"in_stock",is_published:formData.get("is_published")==="true",updated_by:user.id};
  const {error}=await supabase.from("medicines").insert(payload);
  if(error) throw new Error(error.message);
  revalidatePath("/dashboard");revalidatePath("/");
}
export async function updateMedicine(formData) {
  const {supabase,member}=await context();
  const id=String(formData.get("id")||"");
  const quantity=Number(formData.get("quantity"));
  if(!id || !Number.isInteger(quantity)||quantity<0) throw new Error("Invalid stock update.");
  const {error}=await supabase.from("medicines").update({quantity,updated_at:new Date().toISOString()}).eq("id",id).eq("pharmacy_id",member.pharmacy_id);
  if(error) throw new Error(error.message);
  revalidatePath("/dashboard");revalidatePath("/");
}
export async function deleteMedicine(formData) {
  const {supabase,member}=await context(["owner","admin"]);
  const id=String(formData.get("id")||"");
  const {error}=await supabase.from("medicines").delete().eq("id",id).eq("pharmacy_id",member.pharmacy_id);
  if(error) throw new Error(error.message);
  revalidatePath("/dashboard");revalidatePath("/");
}
export async function publishPharmacy() {
  const {supabase,member}=await context(["owner","admin"]);
  const {error}=await supabase.from("pharmacies").update({is_published:true}).eq("id",member.pharmacy_id);
  if(error) throw new Error(error.message);
  revalidatePath("/dashboard");revalidatePath("/");
}
