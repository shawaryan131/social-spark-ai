import { useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Upload, Trash2, Copy, ImageIcon, FileVideo, File as FileIcon } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authenticated/media")({
  head: () => ({
    meta: [
      { title: "Media Library · Quillpost" },
      {
        name: "description",
        content: "Upload, preview and manage the images and videos used across your social posts.",
      },
      { property: "og:title", content: "Media Library · Quillpost" },
      { property: "og:description", content: "Your private asset library for social content." },
    ],
  }),
  component: MediaPage,
});

type Asset = {
  id: string;
  name: string;
  path: string;
  mime_type: string | null;
  size_bytes: number;
  created_at: string;
};

function prettySize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function MediaPage() {
  const qc = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["media"],
    queryFn: async () => {
      const { data: rows, error } = await supabase
        .from("media_assets")
        .select("id,name,path,mime_type,size_bytes,created_at")
        .order("created_at", { ascending: false });
      if (error) throw error;
      const assets = (rows ?? []) as Asset[];
      const urls: Record<string, string> = {};
      if (assets.length) {
        const { data: signed } = await supabase.storage
          .from("media")
          .createSignedUrls(assets.map((a) => a.path), 3600);
        signed?.forEach((s, i) => {
          if (s.signedUrl) urls[assets[i]!.id] = s.signedUrl;
        });
      }
      return { assets, urls };
    },
  });

  const upload = useMutation({
    mutationFn: async (files: FileList | File[]) => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Not signed in");
      for (const file of Array.from(files)) {
        if (file.size > 25 * 1024 * 1024) throw new Error(`${file.name} is larger than 25 MB`);
        const path = `${auth.user.id}/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]/g, "_")}`;
        const { error: upErr } = await supabase.storage
          .from("media")
          .upload(path, file, file.type ? { contentType: file.type } : {});
        if (upErr) throw upErr;
        const { error } = await supabase.from("media_assets").insert({
          user_id: auth.user.id,
          name: file.name,
          path,
          mime_type: file.type || null,
          size_bytes: file.size,
        });
        if (error) throw error;
      }
      await supabase.from("activity_log").insert({
        user_id: auth.user.id,
        action: "Media uploaded",
        detail: `${Array.from(files).length} file(s)`,
        icon: "image",
      });
    },
    onSuccess: () => {
      toast.success("Upload complete");
      qc.invalidateQueries({ queryKey: ["media"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (asset: Asset) => {
      const { error: sErr } = await supabase.storage.from("media").remove([asset.path]);
      if (sErr) throw sErr;
      const { error } = await supabase.from("media_assets").delete().eq("id", asset.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Deleted");
      qc.invalidateQueries({ queryKey: ["media"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const assets = data?.assets ?? [];
  const totalSize = assets.reduce((a, x) => a + x.size_bytes, 0);

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Library</p>
          <h1 className="mt-2 font-display text-4xl">Media</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {assets.length} file{assets.length === 1 ? "" : "s"} · {prettySize(totalSize)} stored
          </p>
        </div>
        <Button onClick={() => inputRef.current?.click()} disabled={upload.isPending}>
          <Upload className="size-4" />
          {upload.isPending ? "Uploading…" : "Upload"}
        </Button>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/*,video/*"
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) upload.mutate(e.target.files);
            e.target.value = "";
          }}
        />
      </header>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (e.dataTransfer.files?.length) upload.mutate(e.dataTransfer.files);
        }}
        className={`rounded-lg border border-dashed p-10 text-center transition-colors ${
          dragging ? "border-foreground bg-secondary" : "border-border"
        }`}
      >
        <ImageIcon className="mx-auto size-6 text-muted-foreground" />
        <p className="mt-3 text-sm text-muted-foreground">
          Drag & drop images or videos here — up to 25 MB each.
        </p>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-44 w-full" />
          ))}
        </div>
      ) : assets.length === 0 ? (
        <p className="text-sm text-muted-foreground">No media yet. Upload your first asset.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {assets.map((a) => {
            const url = data?.urls[a.id];
            const isImage = a.mime_type?.startsWith("image/");
            const isVideo = a.mime_type?.startsWith("video/");
            return (
              <div key={a.id} className="surface overflow-hidden">
                <div className="grid h-36 place-items-center overflow-hidden bg-secondary">
                  {isImage && url ? (
                    <img
                      src={url}
                      alt={a.name}
                      loading="lazy"
                      className="size-full object-cover"
                    />
                  ) : isVideo && url ? (
                    <video src={url} className="size-full object-cover" muted />
                  ) : isVideo ? (
                    <FileVideo className="size-6 text-muted-foreground" />
                  ) : (
                    <FileIcon className="size-6 text-muted-foreground" />
                  )}
                </div>
                <div className="space-y-2 p-3">
                  <p className="truncate text-sm" title={a.name}>
                    {a.name}
                  </p>
                  <p className="text-xs text-muted-foreground">{prettySize(a.size_bytes)}</p>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Copy link"
                      onClick={() => {
                        if (!url) return;
                        navigator.clipboard.writeText(url);
                        toast.success("Link copied (valid 1 hour)");
                      }}
                    >
                      <Copy className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Delete"
                      onClick={() => remove.mutate(a)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
