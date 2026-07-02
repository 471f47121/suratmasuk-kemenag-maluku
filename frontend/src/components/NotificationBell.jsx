import React, { useEffect, useState, useCallback } from "react";
import api from "@/lib/api";
import { useNavigate } from "react-router-dom";
import { Bell, Check, Mail, FileText, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";

const ICON = { surat_masuk: Mail, disposisi: FileText, tindak_lanjut: Check };

export default function NotificationBell() {
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const navigate = useNavigate();

  const load = useCallback(async () => {
    try {
      const { data } = await api.get("/notifications");
      setItems(data.items || []);
      setUnread(data.unread || 0);
    } catch { /* noop */ }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, [load]);

  const open = async (n) => {
    if (!n.read) {
      try { await api.post(`/notifications/${n.id}/read`); } catch {}
    }
    if (n.link) navigate(n.link);
    load();
  };

  const readAll = async () => {
    try { await api.post("/notifications/read-all"); load(); } catch {}
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" data-testid="notif-bell" className="relative text-white hover:bg-kemenag-dark/60 hover:text-white">
          <Bell className="w-5 h-5" />
          {unread > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center px-1">
              {unread > 99 ? "99+" : unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between p-3 border-b">
          <div className="font-heading font-semibold text-sm">Notifikasi</div>
          {unread > 0 && (
            <button onClick={readAll} className="text-xs text-kemenag hover:underline flex items-center gap-1" data-testid="btn-read-all">
              <CheckCheck className="w-3 h-3" /> Tandai semua dibaca
            </button>
          )}
        </div>
        <ScrollArea className="h-[360px]">
          {items.length === 0 && (
            <div className="p-6 text-center text-sm text-slate-500">Tidak ada notifikasi</div>
          )}
          <div className="divide-y">
            {items.map((n) => {
              const Icon = ICON[n.type] || Bell;
              return (
                <button
                  key={n.id}
                  data-testid={`notif-item-${n.id}`}
                  onClick={() => open(n)}
                  className={`w-full text-left p-3 hover:bg-slate-50 flex gap-2 ${!n.read ? "bg-kemenag-light/40" : ""}`}
                >
                  <div className="mt-0.5">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${!n.read ? "bg-kemenag text-white" : "bg-slate-200 text-slate-500"}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className={`text-sm truncate ${!n.read ? "font-semibold text-slate-900" : "text-slate-700"}`}>{n.message}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{new Date(n.created_at).toLocaleString("id-ID")}</div>
                  </div>
                  {!n.read && <span className="w-2 h-2 rounded-full bg-kemenag mt-2" />}
                </button>
              );
            })}
          </div>
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
