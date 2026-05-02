import React from "react";
import { AlertTriangle, Info, ShieldAlert, X } from "lucide-react";
import { useLanguage } from "../i18n/LanguageContext";

const LEVEL_CONFIG = {
  green: {
    ring: "border-emerald-600/30",
    accent: "bg-emerald-600",
    card: "bg-white",
    iconBg: "bg-emerald-600/10",
    text: "text-emerald-950",
    subText: "text-emerald-800/90",
    pulse: "",
    backdrop: "bg-slate-950/8",
    icon: Info,
    labelKey: "broadcastLevelSafeInfo",
  },
  yellow: {
    ring: "border-yellow-500/50",
    accent: "bg-yellow-500",
    card: "bg-white",
    iconBg: "bg-yellow-500/20",
    text: "text-yellow-950",
    subText: "text-yellow-900/90",
    pulse: "animate-pulse",
    backdrop: "bg-yellow-900/20",
    icon: AlertTriangle,
    labelKey: "broadcastLevelWarning",
  },
  red: {
    ring: "border-red-500/60",
    accent: "bg-red-600",
    card: "bg-white",
    iconBg: "bg-red-600/20",
    text: "text-red-950",
    subText: "text-red-900/90",
    pulse: "animate-pulse",
    backdrop: "bg-red-900/28",
    icon: ShieldAlert,
    labelKey: "broadcastLevelImmediateThreat",
  },
};

function normalizeBroadcast(payload) {
  if (!payload) return null;

  const level = String(payload.level || "green").toLowerCase();
  const cfg = LEVEL_CONFIG[level] || LEVEL_CONFIG.green;

  return {
    level: cfg === LEVEL_CONFIG.red ? "red" : cfg === LEVEL_CONFIG.yellow ? "yellow" : "green",
    title: payload?.title ? String(payload.title).slice(0, 80) : "",
    message: String(payload.message || "").slice(0, 280),
    sentAt: payload.sentAt || new Date().toISOString(),
    sentBy: payload?.sentBy ? String(payload.sentBy).slice(0, 80) : "",
  };
}

export default function BroadcastOverlay({ broadcast, onDismiss }) {
  const { t } = useLanguage();
  const normalized = normalizeBroadcast(broadcast);
  const [visible, setVisible] = React.useState(Boolean(normalized));
  const lastSentAtRef = React.useRef(null);

  React.useEffect(() => {
    if (!normalized) {
      setVisible(false);
      return;
    }

    if (normalized.sentAt !== lastSentAtRef.current) {
      lastSentAtRef.current = normalized.sentAt;
      setVisible(true);
    }
  }, [normalized]);

  if (!normalized || !visible) return null;

  const cfg = LEVEL_CONFIG[normalized.level] || LEVEL_CONFIG.green;
  const Icon = cfg.icon;
  const title = normalized.title || t("broadcastDefaultTitle");
  const sentBy = normalized.sentBy || t("broadcastSenderAuthority");

  return (
    <div className="fixed inset-0 z-9999 pointer-events-none">
      <div className={`absolute inset-0 ${cfg.backdrop} backdrop-blur-[1.5px]`} />
      <div className="relative mx-auto mt-4 max-w-2xl px-4 sm:px-6 pointer-events-none">
        <div className={`overflow-hidden rounded-3xl border ${cfg.ring} ${cfg.card} shadow-2xl shadow-black/35 pointer-events-auto ${cfg.pulse}`}>
          <div className={`h-1.5 ${cfg.accent}`} />
          <div className="flex items-start gap-4 p-4 sm:p-5">
            <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${cfg.iconBg}`}>
              <Icon className={`h-6 w-6 ${cfg.text}`} />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className={`text-[11px] font-black uppercase tracking-[0.24em] ${cfg.text}`}>{t(cfg.labelKey)}</p>
                  <h2 className={`mt-1 text-lg font-black tracking-tight ${cfg.text} wrap-break-word`}>
                    {title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setVisible(false);
                    onDismiss?.();
                  }}
                  className="rounded-full border border-slate-200 bg-white p-2 text-slate-700 shadow-sm transition-colors hover:bg-slate-50 active:scale-95"
                  aria-label={t("dismissBroadcast")}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className={`mt-2 text-sm leading-6 ${cfg.subText}`}>{normalized.message}</p>
              <p className={`mt-2 text-[11px] uppercase tracking-[0.2em] ${cfg.subText} opacity-80`}>
                {t("broadcastSentBy", { name: sentBy })}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}