"use client";

export function ProjectFiles({ projectId }: { projectId: string }) {
  void projectId;
  return (
    <div className="mt-5 border-t border-white/10 pt-4">
      <h3 className="text-sm font-medium">Project files</h3>
      <p className="mt-2 text-xs leading-5 text-slate-500">
        File uploads and downloads are disabled in OMNI&apos;s zero-billing configuration.
        Your projects and descriptions remain available. File storage will only be
        enabled after a separately approved storage and billing review.
      </p>
    </div>
  );
}
