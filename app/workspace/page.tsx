"use client";

import { useMemo, useState } from "react";
import * as XLSX from "xlsx";
import { Activity, ArrowRight, Bell, CalendarDays, Check, ChevronDown, CircleHelp, Clock3, FileSpreadsheet, Flag, LayoutDashboard, Plus, Search, ShieldCheck, SlidersHorizontal, Upload, Users, Dumbbell, X } from "lucide-react";

type Role = "customer" | "owner" | "admin";
type ClassRow = { id: number; name: string; category: string; studio: string; area: string; date: string; time: string; duration: number; capacity: number; credits: number; status: "Published" | "Draft" };
const seed: ClassRow[] = [
  { id: 1, name: "Reformer Pilates", category: "Pilates", studio: "FORME Studio", area: "Jumeirah", date: "2026-12-19", time: "08:30", duration: 50, capacity: 12, credits: 8, status: "Published" },
  { id: 2, name: "Power Vinyasa Flow", category: "Yoga", studio: "The Yoga House", area: "Al Wasl", date: "2026-12-19", time: "10:00", duration: 60, capacity: 18, credits: 6, status: "Published" },
  { id: 3, name: "Strength & Conditioning", category: "Strength", studio: "PULSE Performance", area: "DIFC", date: "2026-12-20", time: "18:00", duration: 45, capacity: 14, credits: 9, status: "Published" },
];
const initialFlags = [{ key: "customer_booking", label: "Customer class booking", description: "Allow customers to reserve available classes.", enabled: true }, { key: "owner_import", label: "Spreadsheet class import", description: "Allow studio owners to upload CSV and Excel schedules.", enabled: true }, { key: "new_memberships", label: "Membership plans", description: "Show membership plans and credit packages.", enabled: true }, { key: "waitlist", label: "Class waitlists", description: "Let customers join a full class waitlist.", enabled: false }];
const field = "w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm outline-none focus:border-lime-500";
export default function WorkspacePage() {
  const [role, setRole] = useState<Role>("customer");
  const [classes, setClasses] = useState<ClassRow[]>(seed);
  const [bookings, setBookings] = useState<number[]>([]);
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("Preview workspace — role switching is for demonstration only.");
  const [flags, setFlags] = useState(initialFlags);
  const [announcement, setAnnouncement] = useState("Welcome to PULSE. Discover a class that moves you.");
  const [publishedAnnouncement, setPublishedAnnouncement] = useState("");
  const [studioName, setStudioName] = useState("My Studio");
  const [form, setForm] = useState({ name: "", category: "Pilates", date: "2026-12-20", time: "09:00", duration: "50", capacity: "12", credits: "8", area: "Jumeirah" });
  const [importRows, setImportRows] = useState<ClassRow[]>([]);
  const [selectedNav, setSelectedNav] = useState("Overview");
  const [showForm, setShowForm] = useState(false);
  const visibleClasses = useMemo(() => classes.filter(c => c.status === "Published" && [c.name,c.category,c.studio,c.area].join(" ").toLowerCase().includes(query.toLowerCase())), [classes, query]);
  const updateForm = (key: string, value: string) => setForm(old => ({ ...old, [key]: value }));
  const addClass = () => {
    if (!form.name.trim()) { setNotice("Enter a class name before saving."); return; }
    const next: ClassRow = { id: Date.now(), name: form.name.trim(), category: form.category, studio: studioName, area: form.area, date: form.date, time: form.time, duration: Number(form.duration), capacity: Number(form.capacity), credits: Number(form.credits), status: "Published" };
    setClasses(old => [next, ...old]); setForm(old => ({ ...old, name: "" })); setShowForm(false); setNotice("Class added to this preview schedule.");
  };
  const readFile = async (file?: File) => {
    if (!file) return;
    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data, { type: "array", cellDates: false });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });
      const parsed = rows.map((row, index) => {
        const normalized: Record<string, unknown> = {};
        Object.entries(row).forEach(([key, value]) => normalized[key.toLowerCase().trim().replace(/[^a-z0-9]/g, "")] = value);
        const get = (...keys: string[]) => keys.map(k => normalized[k]).find(v => v !== undefined && v !== "");
        const name = String(get("classname","name","class") ?? "").trim();
        const dateValue = get("date","classdate");
        const date = dateValue ? (typeof dateValue === "number" ? XLSX.SSF.format("yyyy-mm-dd", dateValue) : String(dateValue).slice(0,10)) : "2026-12-20";
        const timeValue = get("time","starttime");
        return { id: Date.now() + index, name, category: String(get("category","type") ?? "Fitness"), studio: studioName, area: String(get("area","location") ?? "Dubai"), date, time: String(timeValue ?? "09:00"), duration: Number(get("duration","durationminutes") ?? 50), capacity: Number(get("capacity","spots") ?? 12), credits: Number(get("credits","creditcost") ?? 8), status: "Published" as const };
      }).filter(row => row.name);
      setImportRows(parsed); setNotice(parsed.length ? parsed.length + " class rows read. Review them, then import." : "No class names found. Check your spreadsheet column headings.");
    } catch { setNotice("Could not read that file. Please use .xlsx, .xls or .csv."); }
  };
  const importClasses = () => { setClasses(old => [...importRows, ...old]); setNotice(importRows.length + " classes imported into this preview."); setImportRows([]); };
  const nav = role === "customer" ? ["Discover","My bookings","Membership"] : role === "owner" ? ["Overview","Classes & schedule","Bookings","Studio profile"] : ["Overview","Users & studios","Platform features","Announcements"];
  return <main className="min-h-screen bg-[#f6f7f2] text-[#171717]">
    <header className="sticky top-0 z-20 border-b border-black/5 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-4">
        <a href="/" className="text-2xl font-black tracking-[-.08em]">PULSE<span className="text-lime-500">.</span></a>
        <div className="flex items-center gap-2 text-xs font-semibold text-black/45"><span className="hidden sm:inline">Workspace preview</span><ChevronDown size={14}/><select aria-label="Preview role" value={role} onChange={e => { setRole(e.target.value as Role); setSelectedNav("Overview"); }} className="rounded-full border border-black/10 bg-white px-3 py-2 text-sm font-bold text-black"><option value="customer">Customer view</option><option value="owner">Business owner view</option><option value="admin">Admin view</option></select></div>
      </div>
    </header>
    <div className="mx-auto grid max-w-7xl gap-6 px-5 py-7 lg:grid-cols-[230px_1fr]">
      <aside className="h-fit rounded-3xl bg-white p-4 shadow-sm">
        <div className="mb-5 flex items-center gap-3 px-2"><div className="grid h-10 w-10 place-items-center rounded-2xl bg-lime-100">{role==="customer"?<Activity/>:role==="owner"?<Dumbbell/>:<ShieldCheck/>}</div><div><p className="font-black">{role==="customer"?"Member account":role==="owner"?"Studio workspace":"Platform admin"}</p><p className="text-xs text-black/45">{role==="customer"?"Find your next class":role==="owner"?"Manage your business":"Control centre"}</p></div></div>
        <nav className="space-y-1">{nav.map(item=><button key={item} onClick={()=>setSelectedNav(item)} className={"flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold "+(selectedNav===item?"bg-black text-white":"text-black/60 hover:bg-black/5")}><LayoutDashboard size={16}/>{item}</button>)}</nav>
        <div className="mt-5 rounded-2xl bg-[#f4f5ef] p-3 text-xs leading-5 text-black/50"><CircleHelp size={15} className="mb-1"/>This is a role preview. Live sign-in and server-enforced permissions must be connected before launch.</div>
      </aside>
      <section className="min-w-0">
        {notice && <div className="mb-5 flex items-center justify-between rounded-2xl border border-lime-200 bg-lime-50 px-4 py-3 text-sm"><span>{notice}</span><button onClick={()=>setNotice("")}><X size={16}/></button></div>}
        {publishedAnnouncement && role!=="admin" && <div className="mb-5 flex gap-3 rounded-2xl bg-[#171717] p-4 text-white"><Bell size={18} className="shrink-0 text-lime-300"/><p className="text-sm">{publishedAnnouncement}</p></div>}
        {role==="customer" && <CustomerView classes={visibleClasses} bookings={bookings} setBookings={setBookings} query={query} setQuery={setQuery} />}
        {role==="owner" && <OwnerView selectedNav={selectedNav} classes={classes} studioName={studioName} setStudioName={setStudioName} form={form} updateForm={updateForm} addClass={addClass} showForm={showForm} setShowForm={setShowForm} readFile={readFile} importRows={importRows} importClasses={importClasses} setClasses={setClasses} />}
        {role==="admin" && <AdminView selectedNav={selectedNav} classes={classes} flags={flags} setFlags={setFlags} announcement={announcement} setAnnouncement={setAnnouncement} publish={()=>{setPublishedAnnouncement(announcement);setNotice("Announcement published to the customer and owner previews.");}} />}
      </section>
    </div>
  </main>;
}
function CustomerView({classes,bookings,setBookings,query,setQuery}:{classes:ClassRow[];bookings:number[];setBookings:(fn:(v:number[])=>number[])=>void;query:string;setQuery:(v:string)=>void}) {
  return <><div className="mb-7 rounded-[2rem] bg-[#171717] p-7 text-white md:p-10"><p className="text-xs font-bold uppercase tracking-[.2em] text-lime-300">Your city. Your movement.</p><h1 className="mt-3 text-4xl font-black tracking-tight md:text-6xl">Find your next<br/><span className="text-lime-300">feel-good.</span></h1><p className="mt-4 max-w-lg text-sm leading-6 text-white/60">Discover classes, compare schedules and book your next workout across your favourite studios.</p><div className="mt-6 flex max-w-xl items-center gap-3 rounded-xl bg-white px-4 py-3 text-black"><Search size={18}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search Pilates, yoga, studio..." className="w-full outline-none"/></div></div>
    <div className="mb-5 flex items-end justify-between"><div><p className="text-xs font-bold uppercase tracking-widest text-black/40">Discover</p><h2 className="text-2xl font-black">Available classes</h2></div><span className="rounded-full bg-lime-100 px-3 py-2 text-xs font-bold">24 demo credits</span></div>
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{classes.map(c=><article key={c.id} className="rounded-3xl bg-white p-5 shadow-sm"><div className="flex items-start justify-between"><span className="rounded-full bg-[#f0f2e9] px-3 py-1 text-xs font-bold">{c.category}</span><span className="text-xs font-bold">{c.credits} credits</span></div><h3 className="mt-5 text-xl font-black">{c.name}</h3><p className="mt-1 text-sm text-black/50">{c.studio} · {c.area}</p><div className="mt-5 flex flex-wrap gap-3 border-t border-black/5 pt-4 text-xs text-black/55"><span><CalendarDays size={14} className="mr-1 inline"/>{c.date}</span><span><Clock3 size={14} className="mr-1 inline"/>{c.time} · {c.duration} min</span></div><p className="mt-3 text-xs text-black/45">{c.capacity} spaces · {c.status}</p><button onClick={()=>setBookings(old=>old.includes(c.id)?old.filter(id=>id!==c.id):[...old,c.id])} className="mt-4 w-full rounded-full bg-black px-4 py-3 text-sm font-bold text-white">{bookings.includes(c.id)?"Cancel demo booking":"Book class"}</button></article>)}</div>
    <div className="mt-7 rounded-3xl bg-white p-5"><h3 className="font-black">My bookings ({bookings.length})</h3><p className="mt-1 text-sm text-black/50">{bookings.length?classes.filter(c=>bookings.includes(c.id)).map(c=>c.name).join(" · "):"Your booked classes will appear here."}</p></div></>;
}
function OwnerView({selectedNav,classes,studioName,setStudioName,form,updateForm,addClass,showForm,setShowForm,readFile,importRows,importClasses,setClasses}:{selectedNav:string;classes:ClassRow[];studioName:string;setStudioName:(v:string)=>void;form:Record<string,string>;updateForm:(k:string,v:string)=>void;addClass:()=>void;showForm:boolean;setShowForm:(v:boolean)=>void;readFile:(f?:File)=>void;importRows:ClassRow[];importClasses:()=>void;setClasses:(fn:(v:ClassRow[])=>ClassRow[])=>void}) {
  const [tab,setTab]=useState<"manual"|"upload">("manual");
  return <><div className="mb-7 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-widest text-black/40">Business owner</p><h1 className="text-3xl font-black">{selectedNav==="Overview"?"Studio overview":selectedNav}</h1><p className="mt-1 text-sm text-black/50">Manage classes, schedules and studio details.</p></div><button onClick={()=>setShowForm(true)} className="flex items-center gap-2 rounded-full bg-black px-5 py-3 text-sm font-bold text-white"><Plus size={16}/> Add a class</button></div>
  <div className="mb-5 grid gap-4 sm:grid-cols-3">{[{label:"Scheduled classes",value:String(classes.length)},{label:"Bookings today",value:"18"},{label:"Studio status",value:"Active"}].map(x=><div key={x.label} className="rounded-2xl bg-white p-5 shadow-sm"><p className="text-xs text-black/45">{x.label}</p><p className="mt-2 text-2xl font-black">{x.value}</p></div>)}</div>
  <div className="mb-5 rounded-3xl bg-white p-5 shadow-sm"><label className="mb-2 block text-sm font-bold">Studio name</label><input className={field} value={studioName} onChange={e=>setStudioName(e.target.value)}/></div>
  {showForm && <div className="mb-5 rounded-3xl bg-white p-6 shadow-sm"><div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-black">Create class</h2><button onClick={()=>setShowForm(false)}><X/></button></div><div className="grid gap-3 sm:grid-cols-2">{[["name","Class name"],["category","Category"],["date","Date"],["time","Start time"],["duration","Duration (minutes)"],["capacity","Capacity"],["credits","Credits"],["area","Area"]].map(([key,label])=><label key={key} className="text-xs font-bold text-black/60">{label}{key==="category"?<select className={field} value={form[key]} onChange={e=>updateForm(key,e.target.value)}>{["Pilates","Yoga","Strength","Cycling","Boxing","Dance","Other"].map(v=><option key={v}>{v}</option>)}</select>:<input className={field} type={key==="date"?"date":key==="time"?"time":key==="duration"||key==="capacity"||key==="credits"?"number":"text"} value={form[key]} onChange={e=>updateForm(key,e.target.value)}/>}</label>)}</div><button onClick={addClass} className="mt-5 rounded-full bg-lime-300 px-6 py-3 text-sm font-black">Publish class</button></div>}
  <div className="rounded-3xl bg-white p-6 shadow-sm"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-black">Class schedule</h2><p className="text-sm text-black/45">Create classes manually or import a spreadsheet.</p></div><div className="flex rounded-full bg-[#f2f3ee] p-1"><button onClick={()=>setTab("manual")} className={"rounded-full px-4 py-2 text-xs font-bold "+(tab==="manual"?"bg-black text-white":"")}>Schedule</button><button onClick={()=>setTab("upload")} className={"rounded-full px-4 py-2 text-xs font-bold "+(tab==="upload"?"bg-black text-white":"")}>Bulk upload</button></div></div>
  {tab==="upload"&&<div className="mt-5 rounded-2xl border-2 border-dashed border-black/15 bg-[#fafbf7] p-6 text-center"><FileSpreadsheet size={30} className="mx-auto"/><h3 className="mt-3 font-black">Import class schedule</h3><p className="mt-1 text-sm text-black/50">Upload .xlsx, .xls or .csv. Use columns: Class Name, Category, Date, Time, Duration, Capacity, Credits, Area.</p><label className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-full bg-black px-5 py-3 text-sm font-bold text-white"><Upload size={16}/> Choose file<input type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={e=>readFile(e.target.files?.[0])}/></label>{importRows.length>0&&<div className="mt-5 text-left"><p className="mb-2 text-sm font-bold">{importRows.length} rows ready to import</p><div className="max-h-48 overflow-auto rounded-xl border border-black/10">{importRows.map(r=><div key={r.id} className="flex justify-between border-b p-3 text-xs"><span>{r.name}</span><span>{r.date} · {r.time}</span></div>)}</div><button onClick={importClasses} className="mt-4 rounded-full bg-lime-300 px-5 py-3 text-sm font-black">Import {importRows.length} classes</button></div>}</div>}
  <div className="mt-5 overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm"><thead className="text-xs text-black/45"><tr><th className="p-3">Class</th><th className="p-3">Date & time</th><th className="p-3">Capacity</th><th className="p-3">Credits</th><th className="p-3">Status</th><th className="p-3">Action</th></tr></thead><tbody>{classes.map(c=><tr key={c.id} className="border-t border-black/5"><td className="p-3"><b>{c.name}</b><p className="text-xs text-black/45">{c.category} · {c.area}</p></td><td className="p-3">{c.date}<p className="text-xs text-black/45">{c.time}</p></td><td className="p-3">{c.capacity}</td><td className="p-3">{c.credits}</td><td className="p-3"><span className="rounded-full bg-lime-100 px-2 py-1 text-xs">{c.status}</span></td><td className="p-3"><button onClick={()=>setClasses(old=>old.filter(x=>x.id!==c.id))} className="text-xs font-bold text-red-600">Remove</button></td></tr>)}</tbody></table></div></div></>;
}
function AdminView({selectedNav,classes,flags,setFlags,announcement,setAnnouncement,publish}:{selectedNav:string;classes:ClassRow[];flags:typeof initialFlags;setFlags:(fn:(v:typeof initialFlags)=>typeof initialFlags)=>void;announcement:string;setAnnouncement:(v:string)=>void;publish:()=>void}) {
  return <><div className="mb-7"><p className="text-xs font-bold uppercase tracking-widest text-black/40">Platform administration</p><h1 className="text-3xl font-black">{selectedNav==="Overview"?"Admin control centre":selectedNav}</h1><p className="mt-1 text-sm text-black/50">Manage platform operations, access and product updates.</p></div>
  <div className="mb-5 grid gap-4 sm:grid-cols-3">{[{label:"Total demo classes",value:String(classes.length),icon:CalendarDays},{label:"Business accounts",value:"12",icon:Dumbbell},{label:"Customer accounts",value:"248",icon:Users}].map(x=><div key={x.label} className="rounded-2xl bg-white p-5 shadow-sm"><x.icon size={18} className="text-black/45"/><p className="mt-3 text-xs text-black/45">{x.label}</p><p className="mt-1 text-2xl font-black">{x.value}</p></div>)}</div>
  <div className="grid gap-5 xl:grid-cols-2"><div className="rounded-3xl bg-white p-6 shadow-sm"><div className="mb-4 flex items-center gap-2"><SlidersHorizontal/><h2 className="text-xl font-black">Platform feature controls</h2></div><p className="mb-4 text-sm text-black/45">Switch platform capabilities on or off. Changes apply to this preview.</p>{flags.map(flag=><div key={flag.key} className="flex items-center justify-between gap-3 border-t border-black/5 py-4"><div><p className="font-bold">{flag.label}</p><p className="text-xs text-black/45">{flag.description}</p></div><button aria-label={"Toggle "+flag.label} onClick={()=>setFlags(old=>old.map(f=>f.key===flag.key?{...f,enabled:!f.enabled}:f))} className={"h-7 w-12 rounded-full p-1 transition "+(flag.enabled?"bg-lime-400":"bg-black/15")}><span className={"block h-5 w-5 rounded-full bg-white transition "+(flag.enabled?"translate-x-5":"")}/></button></div>)}</div>
  <div className="rounded-3xl bg-white p-6 shadow-sm"><div className="mb-4 flex items-center gap-2"><Bell/><h2 className="text-xl font-black">Publish platform update</h2></div><p className="mb-4 text-sm text-black/45">Write an announcement for customers and studio owners.</p><textarea className={field+" min-h-32"} value={announcement} onChange={e=>setAnnouncement(e.target.value)}/><button onClick={publish} className="mt-4 flex items-center gap-2 rounded-full bg-black px-5 py-3 text-sm font-bold text-white"><Flag size={15}/> Publish update</button></div></div>
  <div className="mt-5 rounded-3xl bg-white p-6 shadow-sm"><h2 className="text-xl font-black">Admin responsibilities</h2><div className="mt-4 grid gap-3 sm:grid-cols-2">{["Approve or suspend studio accounts","Assign customer, owner and admin roles","Review class listings and reports","Manage platform-wide feature releases"].map(x=><p key={x} className="flex items-center gap-2 text-sm"><Check size={16} className="text-lime-600"/>{x}</p>)}</div></div></>;
}
