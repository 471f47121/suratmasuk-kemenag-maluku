import React, { useEffect, useState } from "react";
import api, { formatError, API_BASE } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { FileText, ExternalLink, ImageIcon } from "lucide-react";
import { toast } from "sonner";

export default function GaleriFile() {
  const [files, setFiles] = useState([]);

  useEffect(() => {
    (async () => {
      try { const { data } = await api.get("/files"); setFiles(data); }
      catch (e) { toast.error(formatError(e)); }
    })();
  }, []);

  const token = localStorage.getItem("access_token");

  return (
    <div className="space-y-4" data-testid="galeri-file-page">
      <div>
        <h2 className="font-heading text-2xl font-bold text-slate-900">Galeri File Lampiran</h2>
        <p className="text-sm text-slate-500">Semua lampiran surat yang telah diunggah</p>
      </div>

      {files.length === 0 && (
        <Card><CardContent className="p-8 text-center text-slate-500">Belum ada file terunggah</CardContent></Card>
      )}

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {files.map((f) => {
          const isImg = f.content_type?.startsWith("image/");
          const url = `${API_BASE}/files/${f.id}/download?auth=${token}`;
          return (
            <Card key={f.id} className="hover:shadow-md transition-shadow" data-testid={`file-card-${f.id}`}>
              <div className="aspect-video bg-slate-100 flex items-center justify-center overflow-hidden rounded-t-md">
                {isImg ? (
                  <img src={url} alt={f.original_filename} className="w-full h-full object-cover" />
                ) : (
                  <FileText className="w-14 h-14 text-slate-400" />
                )}
              </div>
              <CardContent className="p-3">
                <div className="text-sm font-medium truncate" title={f.original_filename}>{f.original_filename}</div>
                <div className="text-xs text-slate-500 mt-0.5">{(f.size / 1024).toFixed(1)} KB</div>
                <a href={url} target="_blank" rel="noreferrer" className="text-xs mt-2 inline-flex items-center gap-1 text-kemenag hover:underline">
                  Buka <ExternalLink className="w-3 h-3" />
                </a>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
