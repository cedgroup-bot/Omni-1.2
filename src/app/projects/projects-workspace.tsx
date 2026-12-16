"use client";

import { useEffect, useState } from "react";
import { ProjectFiles } from "./project-files";
import { deleteObject, getStorage, listAll, ref } from "firebase/storage";
import { firebaseAuth, getFirebaseApp } from "@/lib/firebase/client";

type Project = { id: string; name: string; description: string; createdAt?: number; updatedAt?: number };

export function ProjectsWorkspace() {
  const [projects,setProjects] = useState<Project[]>([]);
  const [name,setName] = useState("");
  const [description,setDescription] = useState("");
  const [editing,setEditing] = useState("");
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const [notice,setNotice] = useState("");

  async function load() {
    const response = await fetch("/api/projects",{cache:"no-store"});
    const data = await response.json() as {projects?:Project[];error?:string};
    if (!response.ok) throw new Error(data.error || "Could not load projects.");
    setProjects(data.projects || []);
  }
  useEffect(()=>{
    let active=true;
    fetch("/api/projects",{cache:"no-store"})
      .then(async response=>{
        const data=await response.json() as {projects?:Project[];error?:string};
        if(!response.ok) throw new Error(data.error || "Could not load projects.");
        return data.projects || [];
      })
      .then(items=>{if(active) setProjects(items);})
      .catch(e=>{if(active) setError(e instanceof Error?e.message:"Could not load projects.");});
    return ()=>{active=false;};
  },[]);

  function reset() { setName(""); setDescription(""); setEditing(""); }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch(editing?"/api/projects/"+encodeURIComponent(editing):"/api/projects",{
        method:editing?"PATCH":"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({name,description}),
      });
      const data = await response.json() as {project?:Project;error?:string};
      if (!response.ok || !data.project) throw new Error(data.error || "Could not save project.");
      if (editing) setProjects(items=>items.map(item=>item.id===editing?{...item,...data.project!}:item));
      else setProjects(items=>[data.project!,...items]);
      reset(); setNotice("Project saved.");
    } catch(e) { setError(e instanceof Error?e.message:"Could not save project."); }
    finally { setBusy(false); }
  }

  async function remove(id:string) {
    if (busy) return;
    if (!window.confirm("Delete this project? This cannot be undone.")) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const user=firebaseAuth().currentUser;
      const bucket=process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
      if(!user) throw new Error("Your sign-in session expired. Sign in again.");
      if(bucket) {
        const folder=ref(getStorage(getFirebaseApp(),"gs://"+bucket),"users/"+user.uid+"/projects/"+id);\n        const existing=await listAll(folder);\n        await Promise.all(existing.items.map(item=>deleteObject(item)));\n      }
      const response=await fetch("/api/projects/"+encodeURIComponent(id),{method:"DELETE"});
      const data=await response.json() as {error?:string};
      if (!response.ok) throw new Error(data.error || "Could not delete project.");
      setProjects(items=>items.filter(item=>item.id!==id));
      if(editing===id) reset();
      setNotice("Project deleted.");
    } catch(e) { setError(e instanceof Error?e.message:"Could not delete project."); }
    finally { setBusy(false); }
  }

  return <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
    <section className="space-y-3">
      {projects.map(project=><article key={project.id} className="rounded-2xl border border-white/10 bg-[#101624] p-5">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-semibold">{project.name}</h2><p className="mt-2 whitespace-pre-wrap text-sm text-slate-400">{project.description || "No description yet."}</p></div><div className="flex gap-3 text-sm"><button type="button" onClick={()=>{setEditing(project.id);setName(project.name);setDescription(project.description);}} className="text-violet-300">Edit</button><button type="button" disabled={busy} onClick={()=>void remove(project.id)} className="text-rose-300 disabled:opacity-50">Delete</button></div></div>
      <ProjectFiles projectId={project.id}/></article>)}
      {!projects.length && <div className="rounded-2xl border border-dashed border-white/15 p-10 text-center"><h2 className="font-medium">Your projects start here</h2><p className="mt-2 text-sm text-slate-500">Create a private project to organize your work.</p></div>}
    </section>
    <form onSubmit={save} className="h-fit space-y-4 rounded-2xl border border-white/10 bg-[#101624] p-5">
      <h2 className="font-semibold">{editing?"Edit project":"Create a project"}</h2>
      <label className="block text-sm text-slate-300">Project name<input required maxLength={80} value={name} onChange={e=>setName(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-white" placeholder="Website redesign"/></label>
      <label className="block text-sm text-slate-300">Description<textarea maxLength={500} rows={4} value={description} onChange={e=>setDescription(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-white" placeholder="What are you working on?"/></label>
      <div className="flex gap-3"><button disabled={busy||!name.trim()} className="rounded-xl bg-violet-300 px-4 py-2.5 text-sm font-semibold text-slate-950 disabled:opacity-50">{busy?"Saving…":editing?"Save changes":"Create project"}</button>{editing&&<button type="button" onClick={reset} className="text-sm text-slate-400">Cancel</button>}</div>
      {error&&<p role="alert" className="text-sm text-rose-300">{error}</p>}{notice&&<p role="status" className="text-sm text-emerald-300">{notice}</p>}
      <p className="text-xs leading-5 text-slate-500">Projects and their files are private to your account. Deleting a project also deletes its uploaded files.</p>
    </form>
  </div>;
}
