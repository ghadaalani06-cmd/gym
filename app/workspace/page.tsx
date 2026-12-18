import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import WorkspaceClient from "./workspace-client";
export const dynamic="force-dynamic";
export default async function WorkspacePage(){
 const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user) redirect("/login");
 const {data:profile}=await supabase.from("gym_profiles").select("role,full_name").eq("user_id",user.id).single();
 if(!profile) return <main className="p-10">Your PULSE profile is being prepared. Please refresh shortly.</main>;
 return <WorkspaceClient role={profile.role} fullName={profile.full_name||user.email||"Member"} />;
}
