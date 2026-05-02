import { useEffect, useState } from "react";
import { io } from "socket.io-client";
import { useLanguage } from "../i18n/LanguageContext";
import { AlertTriangle, BellRing, Info, ShieldAlert, TriangleAlert } from "lucide-react";

const AUTHORITY_SERVER_ORIGIN = "http://localhost:4000";

function normalizeBroadcastRow(row) {
  if (!row) return null;
  const sentAt = row.sentAt ? new Date(row.sentAt) : null;
  const sentAtIso = sentAt && !Number.isNaN(sentAt.getTime()) ? sentAt.toISOString() : new Date().toISOString();

  return {
    id: row.id || undefined,
    level: String(row.level || "green").toLowerCase(),
    title: String(row.title || ""),
    message: String(row.message || ""),
    sentBy: String(row.sentBy || ""),
    sentAt: sentAtIso,
  };
}

function getBroadcastMeta(level) {
  if (level === "red") {
    return {
      icon: ShieldAlert,
      border: "border-red-200",
      bg: "bg-linear-to-b from-red-50 to-white",
      iconBg: "bg-red-600/10",
      iconColor: "text-red-700",
      titleColor: "text-red-900",
      subColor: "text-red-800/80",
      levelKey: "broadcastLevelImmediateThreat",
    };
  }

  if (level === "yellow") {
    return {
      icon: AlertTriangle,
      border: "border-yellow-200",
      bg: "bg-linear-to-b from-yellow-50 to-white",
      iconBg: "bg-yellow-500/15",
      iconColor: "text-yellow-700",
      titleColor: "text-yellow-900",
      subColor: "text-yellow-800/80",
      levelKey: "broadcastLevelWarning",
    };
  }

  return {
    icon: Info,
    border: "border-emerald-200",
    bg: "bg-linear-to-b from-emerald-50 to-white",
    iconBg: "bg-emerald-600/10",
    iconColor: "text-emerald-700",
    titleColor: "text-emerald-900",
    subColor: "text-emerald-800/80",
    levelKey: "broadcastLevelSafeInfo",
  };
}

export default function Alerts() {
  const { t } = useLanguage();
  const [loadingBroadcasts, setLoadingBroadcasts] = useState(true);
  const [broadcasts, setBroadcasts] = useState([]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        setLoadingBroadcasts(true);
        const response = await fetch(`${AUTHORITY_SERVER_ORIGIN}/api/broadcasts/recent?limit=25`);
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data?.error || "Failed to load broadcasts");
        const rows = Array.isArray(data?.rows) ? data.rows : [];
        const normalized = rows.map(normalizeBroadcastRow).filter(Boolean);
        if (!cancelled) setBroadcasts(normalized);
      } catch {
        if (!cancelled) setBroadcasts([]);
      } finally {
        if (!cancelled) setLoadingBroadcasts(false);
      }
    }

    load();

    const socket = io(AUTHORITY_SERVER_ORIGIN);
    socket.on("AUTHORITY_BROADCAST", (payload) => {
      const incoming = normalizeBroadcastRow(payload);
      if (!incoming) return;

      setBroadcasts((prev) => {
        const signature = incoming.id || `${incoming.sentAt}:${incoming.level}:${incoming.title}:${incoming.message}`;
        const seen = new Set();
        const next = [];

        [incoming, ...prev].forEach((item) => {
          const key = item.id || `${item.sentAt}:${item.level}:${item.title}:${item.message}`;
          if (seen.has(key)) return;
          if (key === signature || !seen.has(key)) {
            seen.add(key);
            next.push(item);
          }
        });

        next.sort((a, b) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime());
        return next.slice(0, 25);
      });
    });

    return () => {
      cancelled = true;
      socket.disconnect();
    };
  }, []);

  return (
    <div className="px-5 pt-7 pb-10">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-black uppercase tracking-[0.22em] text-slate-400">{t("touristSafety")}</p>
          <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-900">{t("alertsTitle")}</h1>
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-white/80 shadow-sm backdrop-blur">
          <BellRing className="h-5 w-5 text-slate-700" />
        </div>
      </div>

      <div className="mt-4 space-y-3">
        <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-[11px] font-black uppercase tracking-[0.22em] text-slate-400">
            {t("recentBroadcasts")}
          </p>
          {loadingBroadcasts ? (
            <p className="mt-2 text-sm text-slate-600">{t("loadingBroadcasts")}</p>
          ) : broadcasts.length === 0 ? (
            <p className="mt-2 text-sm text-slate-600">{t("noRecentBroadcasts")}</p>
          ) : (
            <div className="mt-3 space-y-3">
              {broadcasts.map((item) => {
                const meta = getBroadcastMeta(item.level);
                const Icon = meta.icon;
                const title = item.title || t("broadcastDefaultTitle");
                const sentBy = item.sentBy || t("broadcastSenderAuthority");
                const sentAt = new Date(item.sentAt);
                const timeLabel = Number.isNaN(sentAt.getTime()) ? "" : sentAt.toLocaleString();

                return (
                  <div
                    key={item.id || `${item.sentAt}-${item.level}-${item.title}-${item.message}`}
                    className={`rounded-3xl border ${meta.border} ${meta.bg} p-4 shadow-sm`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`mt-0.5 flex h-10 w-10 items-center justify-center rounded-2xl ${meta.iconBg}`}>
                        <Icon className={`h-5 w-5 ${meta.iconColor}`} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className={`text-[11px] font-bold uppercase tracking-[0.22em] ${meta.subColor}`}>
                          {t(meta.levelKey)}{timeLabel ? ` · ${timeLabel}` : ""}
                        </p>
                        <p className={`mt-1 text-sm font-black ${meta.titleColor}`}>{title}</p>
                        {item.message ? (
                          <p className={`mt-1 text-sm ${meta.subColor}`}>{item.message}</p>
                        ) : null}
                        <p className={`mt-2 text-[11px] font-bold uppercase tracking-[0.22em] ${meta.subColor} opacity-80`}>
                          {t("broadcastSentBy", { name: sentBy })}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-3xl border border-yellow-200 bg-linear-to-b from-yellow-50 to-white p-4 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 items-center justify-center rounded-2xl bg-yellow-500/15">
              <TriangleAlert className="h-5 w-5 text-yellow-700" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-black text-yellow-900">{t("cautionZoneAhead")}</p>
              <p className="mt-1 text-sm text-yellow-800/80">{t("stayOnMainRoad")}</p>
              <p className="mt-2 text-[11px] font-bold uppercase tracking-[0.22em] text-yellow-700/70">
                {t("nearbyAdvisory")}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
