"use client";

import { useEffect, useState } from "react";
import { deleteObject, getBlob, getMetadata, getStorage, listAll, ref, uploadBytes } from "firebase/storage";
import { firebaseAuth, getFirebaseApp } from "@/lib/firebase/client";

type StoredFile = { path:string; name:string; size:number; contentType:string };

const MAX_BYTES = 20 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "application/pdf","image/jpeg","image/png","image/webp","text/plain","text/markdown",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
]);

function formatSize(bytes:number) {
  return bytes < 1024*1024 ? (bytes/1024).toFixed(1)+" KB" : (bytes/1024/1024).toFixed(1)+" MB";
}

export function ProjectFiles({projectId}:{projectId:string}) {
  const [files,setFiles] = useState<StoredFile[]>([]);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const [notice,setNotice] = useState("");

  function projectFolder() {
    const user = firebaseAuth().currentUser;
    if (!user) throw new Error("Your sign-in session expired. Sign in again.");
    const bucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
    if (!bucket) throw new Error("File storage is not configured. Set NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET and deploy storage.rules.");
    return ref(getStorage(getFirebaseApp(), "gs://"+bucket), "users/"+user.uid+"/projects/"+projectId);
  }

  async function refresh() {
    const result = await listAll(projectFolder());
    const rows = await Promise.all(result.items.map(async item => {
      const metadata = await getMetadata(item);
      return {path:item.fullPath,name:metadata.customMetadata?.originalName || item.name,size:metadata.size,contentType:metadata.contentType || "application/octet-stream"};
    }));
    setFiles(rows.sort((a,b)=>a.name.localeCompare(b.name)));
  }

  useEffect(()=>{
    let active=true;
    Promise.resolve()
      .then(()=>listAll(projectFolder()))
      .then(result=>Promise.all(result.items.map(async item=>{
        const metadata=await getMetadata(item);
        return {path:item.fullPath,name:metadata.customMetadata?.originalName || item.name,size:metadata.size,contentType:metadata.contentType || "application/octet-stream"};
      })))
      .then(rows=>{if(active) setFiles(rows.sort((a,b)=>a.name.localeCompare(b.name)));})
      .catch(e=>{if(active) setError(e instanceof Error?e.message:"Could not load project files.");});
    return ()=>{active=false;};
  },[projectId]);

  async function upload(event:React.ChangeEvent<HTMLInputElement>) {
    const input=event.currentTarget;
    const selected=Array.from(input.files || []);
    input.value="";
    if(!selected.length || busy) return;
    const file=selected[0];
    if(file.size<=0 || file.size>MAX_BYTES) { setError("Choose a non-empty file no larger than 20 MB."); return; }
    if(!ALLOWED_TYPES.has(file.type)) { setError("File type not allowed. Use PDF, JPG, PNG, WebP, TXT, Markdown, DOCX or XLSX."); return; }
    setBusy(true); setError(""); setNotice("");
    try {
      const safeId=crypto.randomUUID();
      const destination=ref(projectFolder(),safeId);
      await uploadBytes(destination,file,{contentType:file.type,customMetadata:{originalName:file.name.slice(0,180)}});
      await refresh();
      setNotice("File uploaded privately.");
    } catch(e) { setError(e instanceof Error?e.message:"Upload failed. Check Firebase Storage configuration and rules."); }
    finally { setBusy(false); }
  }

  async function download(file:StoredFile) {
    if(busy) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const objectRef=ref(getStorage(getFirebaseApp()),file.path);
      const blob=await getBlob(objectRef);
      const url=URL.createObjectURL(blob);
      const anchor=document.createElement("a");
      anchor.href=url; anchor.download=file.name; anchor.click();
      URL.revokeObjectURL(url);
    } catch(e) { setError(e instanceof Error?e.message:"Download failed. Check Storage CORS and access rules."); }
    finally { setBusy(false); }
  }

  async function remove(file:StoredFile) {
    if(busy || !window.confirm("Permanently delete "+file.name+"?")) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await deleteObject(ref(getStorage(getFirebaseApp()),file.path));
      setFiles(items=>items.filter(item=>item.path!==file.path));
      setNotice("File deleted.");
    } catch(e) { setError(e instanceof Error?e.message:"Could not delete file."); }
    finally { setBusy(false); }
  }

  return <div className="mt-5 border-t border-white/10 pt-4">
    <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-sm font-medium">Project files <span className="text-slate-500">({files.length})</span></h3><label className={"rounded-lg border border-white/15 px-3 py-2 text-xs text-violet-200 "+(busy||!process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET?"cursor-not-allowed opacity-50":"cursor-pointer")}>{busy?"Working…":"Upload file"}<input type="file" className="sr-only" disabled={busy||!process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET} accept=".pdf,.jpg,.jpeg,.png,.webp,.txt,.md,.docx,.xlsx" onChange={upload}/></label></div>
    {files.length>0&&<ul className="mt-3 divide-y divide-white/[.06]">{files.map(file=><li key={file.path} className="flex flex-wrap items-center justify-between gap-2 py-2"><div className="min-w-0"><p className="truncate text-sm">{file.name}</p><p className="text-xs text-slate-500">{formatSize(file.size)} · {file.contentType}</p></div><div className="flex gap-3 text-xs"><button type="button" disabled={busy} onClick={()=>void download(file)} className="text-violet-300 disabled:opacity-50">Download</button><button type="button" disabled={busy} onClick={()=>void remove(file)} className="text-rose-300 disabled:opacity-50">Delete</button></div></li>)}</ul>}
    {!files.length&&<p className="mt-2 text-xs text-slate-500">No files uploaded yet. Maximum 20 MB per file.</p>}
    {error&&<p role="alert" className="mt-3 text-xs text-rose-300">{error}</p>}{notice&&<p role="status" className="mt-3 text-xs text-emerald-300">{notice}</p>}
    <p className="mt-3 text-xs leading-5 text-slate-500">Files are stored under your Firebase user ID. Only that signed-in account can access them. Supported formats: PDF, images, text, DOCX and XLSX.</p>{!process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET&&<p className="mt-2 text-xs leading-5 text-amber-300">Uploads are disabled until a Storage bucket is configured. Firebase Storage requires the Blaze billing plan; no billing changes have been made.</p>}
  </div>;
}
