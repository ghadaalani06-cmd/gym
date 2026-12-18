"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
export default function LoginPage() {
 const supabase=createClient(), params=useSearchParams();
 const [mode,setMode]=useState<"login"|"signup">("login");
 const [email,setEmail]=useState(""),[password,setPassword]=useState(""),[name,setName]=useState(""),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
 async function submit(e:React.FormEvent){e.preventDefault();setBusy(true);setMessage("");
  const result=mode==="login"
   ? await supabase.auth.signInWithPassword({email,password})
   : await supabase.auth.signUp({email,password,options:{data:{full_name:name},emailRedirectTo:location.origin+"/auth/callback"}});
  setBusy(false);
  if(result.error){setMessage(result.error.message);return;}
  setMessage(mode==="signup"?"Check your email to confirm your account. New accounts start as customers; studio-owner access is approved by PULSE admins.":"Signed in. Opening your workspace…");
  if(mode==="login") location.href=params.get("next")||"/workspace";
 }
 return <main className="min-h-screen bg-[#f6f7f2] grid place-items-center p-5"><form onSubmit={submit} className="w-full max-w-md rounded-3xl bg-white p-8 shadow-sm"><a href="/" className="text-3xl font-black tracking-tight">PULSE<span className="text-lime-500">.</span></a><h1 className="mt-8 text-2xl font-black">{mode==="login"?"Welcome back":"Create your account"}</h1><p className="mt-2 text-sm text-black/50">Sign in to access your personal PULSE workspace.</p>
 {mode==="signup"&&<input required value={name} onChange={e=>setName(e.target.value)} placeholder="Full name" className="mt-6 w-full rounded-xl border p-3"/>}
 <input required type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email address" className="mt-4 w-full rounded-xl border p-3"/>
 <input required minLength={8} type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Password (at least 8 characters)" className="mt-3 w-full rounded-xl border p-3"/>
 {message&&<p className="mt-4 rounded-xl bg-lime-50 p-3 text-sm">{message}</p>}
 <button disabled={busy} className="mt-5 w-full rounded-full bg-black p-3 font-bold text-white">{busy?"Please wait…":mode==="login"?"Sign in":"Create account"}</button>
 <button type="button" onClick={()=>{setMode(mode==="login"?"signup":"login");setMessage("");}} className="mt-4 w-full text-sm font-semibold">{mode==="login"?"New to PULSE? Create an account":"Already a member? Sign in"}</button></form></main>
}
