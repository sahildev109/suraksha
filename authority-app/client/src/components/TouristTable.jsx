import { Siren, ShieldCheck, AlertTriangle, MapPin, Clock, ChevronRight, Users } from "lucide-react";

const mockTourists = [
  { name: "Sahil Salap",  status: "SOS",     zone: "Critical", location: "Marine Drive",     lastActive: "2 min ago", initials: "SS", flag: "🇮🇳" },
  { name: "John Carter",  status: "Safe",    zone: "Safe",     location: "Gateway of India", lastActive: "Just now",  initials: "JC", flag: "🇺🇸" },
  { name: "Yuki Tanaka",  status: "Caution", zone: "Caution",  location: "Colaba Market",    lastActive: "8 min ago", initials: "YT", flag: "🇯🇵" },
  { name: "Maria Rossi",  status: "Safe",    zone: "Safe",     location: "Juhu Beach",       lastActive: "Just now",  initials: "MR", flag: "🇮🇹" },
];

const statusConfig = {
  SOS:     { icon: Siren,         badge: "bg-red-500/15 text-red-400 border-red-500/25",         dot: "bg-red-500",     pulse: true,  row: "hover:bg-red-500/5"     },
  Caution: { icon: AlertTriangle, badge: "bg-yellow-500/15 text-yellow-400 border-yellow-500/25", dot: "bg-yellow-500", pulse: false, row: "hover:bg-yellow-500/5"  },
  Safe:    { icon: ShieldCheck,   badge: "bg-emerald-500/15 text-emerald-400 border-emerald-500/25", dot: "bg-emerald-500", pulse: false, row: "hover:bg-emerald-500/5" },
};

export default function TouristTable() {
  const sosCount = mockTourists.filter(t => t.status === "SOS").length;

  return (
    <div className="bg-[#0a0f1e] border border-slate-800/60 rounded-2xl overflow-hidden">

      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-800/60 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-sky-500/10 border border-sky-500/20">
            <Users className="w-4 h-4 text-sky-400" strokeWidth={2.5} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white tracking-wide">Active Tourists</h3>
            <p className="text-[10px] text-slate-500">
              {mockTourists.length} tracked · {sosCount} SOS active
            </p>
          </div>
        </div>

        {sosCount > 0 && (
          <div className="flex items-center gap-1.5 bg-red-500/10 border border-red-500/20
                          text-red-400 px-3 py-1.5 rounded-xl">
            <div className="relative w-2 h-2">
              <div className="absolute inset-0 rounded-full bg-red-500 animate-ping opacity-60" />
              <div className="w-2 h-2 rounded-full bg-red-500" />
            </div>
            <span className="text-[11px] font-bold">{sosCount} SOS</span>
          </div>
        )}
      </div>

      {/* Column headers */}
      <div className="px-5 py-2.5 grid grid-cols-12 gap-3 border-b border-slate-800/40">
        {[
          { label: "Tourist",     span: "col-span-3" },
          { label: "Status",      span: "col-span-2" },
          { label: "Zone",        span: "col-span-2" },
          { label: "Location",    span: "col-span-3" },
          { label: "Last Active", span: "col-span-1" },
          { label: "",            span: "col-span-1" },
        ].map((h, i) => (
          <div key={i} className={`text-[10px] font-semibold text-slate-600 tracking-widest uppercase ${h.span}`}>
            {h.label}
          </div>
        ))}
      </div>

      {/* Rows */}
      <div className="divide-y divide-slate-800/40">
        {mockTourists.map((t, i) => {
          const cfg = statusConfig[t.status];
          const Icon = cfg.icon;

          return (
            <div
              key={i}
              className={`px-5 py-3.5 grid grid-cols-12 gap-3 items-center cursor-pointer
                          border border-transparent transition-all duration-150 group
                          ${cfg.row}
                          ${t.status === "SOS" ? "bg-red-500/[0.03]" : ""}`}
            >
              {/* Tourist */}
              <div className="col-span-3 flex items-center gap-2.5">
                <div className="relative flex-shrink-0 w-8 h-8 rounded-xl bg-slate-800
                                border border-slate-700/60 flex items-center justify-center
                                text-xs font-bold text-slate-300">
                  {t.initials}
                  <span className="absolute -bottom-1 -right-1 text-[10px] leading-none">
                    {t.flag}
                  </span>
                </div>
                <span className="text-sm font-semibold text-slate-200 truncate">{t.name}</span>
              </div>

              {/* Status */}
              <div className="col-span-2">
                <div className={`inline-flex items-center gap-1.5 px-2.5 py-1
                                rounded-lg border text-[11px] font-bold ${cfg.badge}`}>
                  <div className="relative flex items-center justify-center">
                    {cfg.pulse && (
                      <div className={`absolute w-1.5 h-1.5 rounded-full ${cfg.dot} animate-ping opacity-60`} />
                    )}
                    <Icon className="w-3 h-3 relative" strokeWidth={2.5} />
                  </div>
                  {t.status}
                </div>
              </div>

              {/* Zone */}
              <div className="col-span-2">
                <span className="text-xs font-medium text-slate-400">{t.zone}</span>
              </div>

              {/* Location */}
              <div className="col-span-3 flex items-center gap-1.5 text-xs text-slate-400">
                <MapPin className="w-3.5 h-3.5 text-slate-600 flex-shrink-0" />
                <span className="truncate">{t.location}</span>
              </div>

              {/* Last active */}
              <div className="col-span-1 flex items-center gap-1 text-[11px] text-slate-500">
                <Clock className="w-3 h-3 text-slate-700 flex-shrink-0" />
                <span className="truncate">{t.lastActive}</span>
              </div>

              {/* Arrow */}
              <div className="col-span-1 flex justify-end">
                <ChevronRight className="w-4 h-4 text-slate-700 group-hover:text-slate-400 transition-colors" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <div className="px-5 py-3 border-t border-slate-800/60 flex items-center justify-between">
        <p className="text-[11px] text-slate-600">
          Showing {mockTourists.length} active tourists
        </p>
        <p className="text-[11px] text-slate-700">
          Auto-refreshes every 30s
        </p>
      </div>

    </div>
  );
}