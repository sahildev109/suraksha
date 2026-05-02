import { Siren, AlertTriangle, MapPin, Clock, ShieldAlert, Filter, Bell, ChevronRight, CheckCircle } from "lucide-react";
import React from "react";

const mockIncidents = [
  { id: 1, tourist: "Sahil Salap", type: "SOS Triggered", location: "Marine Drive", time: "14:32", status: "Active", initials: "SS", nationality: "🇮🇳" },
  { id: 2, tourist: "John Carter", type: "Entered Caution Zone", location: "Colaba", time: "13:10", status: "Monitoring", initials: "JC", nationality: "🇺🇸" },
  { id: 3, tourist: "Yuki Tanaka", type: "SOS Triggered", location: "Dharavi", time: "12:45", status: "Resolved", initials: "YT", nationality: "🇯🇵" },
  { id: 4, tourist: "Maria Rossi", type: "Left Safe Zone", location: "Juhu Beach", time: "11:58", status: "Monitoring", initials: "MR", nationality: "🇮🇹" },
  { id: 5, tourist: "Arjun Mehta", type: "SOS Triggered", location: "Bandra", time: "10:20", status: "Resolved", initials: "AM", nationality: "🇮🇳" },
];

const typeConfig = {
  "SOS Triggered": {
    icon: Siren,
    badge: "bg-red-500/15 text-red-400 border-red-500/25",
    dot: "bg-red-500",
    pulse: true,
    rowGlow: "hover:bg-red-500/5 hover:border-red-500/15",
  },
  "Entered Caution Zone": {
    icon: AlertTriangle,
    badge: "bg-yellow-500/15 text-yellow-400 border-yellow-500/25",
    dot: "bg-yellow-500",
    pulse: false,
    rowGlow: "hover:bg-yellow-500/5 hover:border-yellow-500/15",
  },
  "Left Safe Zone": {
    icon: ShieldAlert,
    badge: "bg-orange-500/15 text-orange-400 border-orange-500/25",
    dot: "bg-orange-500",
    pulse: false,
    rowGlow: "hover:bg-orange-500/5 hover:border-orange-500/15",
  },
};

const statusConfig = {
  Active:     { style: "bg-red-500/15 text-red-400 border-red-500/25",     label: "Active" },
  Monitoring: { style: "bg-yellow-500/15 text-yellow-400 border-yellow-500/25", label: "Monitoring" },
  Resolved:   { style: "bg-emerald-500/15 text-emerald-400 border-emerald-500/25", label: "Resolved" },
};

export default function Incidents() {
  const [filter, setFilter] = React.useState("All");
  const filters = ["All", "Active", "Monitoring", "Resolved"];

  const filtered = filter === "All"
    ? mockIncidents
    : mockIncidents.filter(i => i.status === filter);

  const activeCount = mockIncidents.filter(i => i.status === "Active").length;

  return (
    <div className="bg-[#0a0f1e] border border-slate-800/60 rounded-2xl overflow-hidden">

      {/* Header */}
      <div className="px-6 py-5 border-b border-slate-800/60 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-red-500/10 border border-red-500/20">
            <Bell className="w-4 h-4 text-red-400" strokeWidth={2.5} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white tracking-wide">Incident Log</h2>
            <p className="text-[10px] text-slate-500">
              {mockIncidents.length} total · {activeCount} requiring attention
            </p>
          </div>
        </div>

        {/* Active alert pill */}
        {activeCount > 0 && (
          <div className="flex items-center gap-1.5 bg-red-500/10 border border-red-500/20
                          text-red-400 px-3 py-1.5 rounded-xl">
            <div className="relative w-2 h-2">
              <div className="absolute inset-0 rounded-full bg-red-500 animate-ping opacity-60" />
              <div className="w-2 h-2 rounded-full bg-red-500" />
            </div>
            <span className="text-[11px] font-bold">{activeCount} Active SOS</span>
          </div>
        )}
      </div>

      {/* Filter Pills */}
      <div className="px-6 py-3 border-b border-slate-800/60 flex items-center gap-2">
        <Filter className="w-3.5 h-3.5 text-slate-600 flex-shrink-0" />
        <div className="flex gap-2">
          {filters.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`text-[11px] font-semibold px-3 py-1.5 rounded-lg border transition-all duration-200
                         ${filter === f
                           ? "bg-sky-500/15 text-sky-400 border-sky-500/30"
                           : "text-slate-500 border-slate-700/50 hover:text-slate-300 hover:border-slate-600"
                         }`}
            >
              {f}
              {f !== "All" && (
                <span className="ml-1.5 opacity-60">
                  {mockIncidents.filter(i => i.status === f).length}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Column Headers */}
      <div className="px-6 py-2.5 grid grid-cols-12 gap-4 border-b border-slate-800/40">
        {[
          { label: "Tourist",   span: "col-span-3" },
          { label: "Incident",  span: "col-span-3" },
          { label: "Location",  span: "col-span-2" },
          { label: "Time",      span: "col-span-1" },
          { label: "Status",    span: "col-span-2" },
          { label: "",          span: "col-span-1" },
        ].map((h, i) => (
          <div key={i} className={`text-[10px] font-semibold text-slate-600 tracking-widest uppercase ${h.span}`}>
            {h.label}
          </div>
        ))}
      </div>

      {/* Rows */}
      <div className="divide-y divide-slate-800/40">
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center text-slate-600 text-sm">
            No incidents found.
          </div>
        ) : filtered.map((incident) => {
          const type = typeConfig[incident.type] ?? {
            icon: AlertTriangle,
            badge: "bg-slate-500/15 text-slate-400 border-slate-500/25",
            dot: "bg-slate-500",
            pulse: false,
            rowGlow: "hover:bg-slate-800/40 hover:border-slate-700/30",
          };
          const TypeIcon = type.icon;
          const statusStyle = statusConfig[incident.status];

          return (
            <div
              key={incident.id}
              className={`px-6 py-4 grid grid-cols-12 gap-4 items-center cursor-pointer
                          border border-transparent transition-all duration-150 group
                          ${type.rowGlow}
                          ${incident.status === "Active" ? "bg-red-500/3" : ""}`}
            >
              {/* Tourist */}
              <div className="col-span-3 flex items-center gap-3">
                <div className="relative flex-shrink-0 w-8 h-8 rounded-xl bg-slate-800
                                border border-slate-700/60 flex items-center justify-center
                                text-xs font-bold text-slate-300">
                  {incident.initials}
                  <span className="absolute -bottom-1 -right-1 text-[10px] leading-none">
                    {incident.nationality}
                  </span>
                </div>
                <span className="text-sm font-semibold text-slate-200">{incident.tourist}</span>
              </div>

              {/* Incident type */}
              <div className="col-span-3">
                <div className={`inline-flex items-center gap-1.5 px-2.5 py-1
                                rounded-lg border text-[11px] font-bold ${type.badge}`}>
                  <div className="relative flex items-center justify-center">
                    {type.pulse && (
                      <div className={`absolute w-1.5 h-1.5 rounded-full ${type.dot} animate-ping opacity-60`} />
                    )}
                    <TypeIcon className="w-3 h-3 relative" strokeWidth={2.5} />
                  </div>
                  {incident.type}
                </div>
              </div>

              {/* Location */}
              <div className="col-span-2 flex items-center gap-1.5 text-xs text-slate-400">
                <MapPin className="w-3.5 h-3.5 text-slate-600 flex-shrink-0" />
                {incident.location}
              </div>

              {/* Time */}
              <div className="col-span-1 flex items-center gap-1.5 text-xs text-slate-500">
                <Clock className="w-3.5 h-3.5 text-slate-700" />
                {incident.time}
              </div>

              {/* Status */}
              <div className="col-span-2">
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1
                                 rounded-lg border text-[11px] font-bold ${statusStyle.style}`}>
                  {incident.status === "Resolved" && <CheckCircle className="w-3 h-3" strokeWidth={2.5} />}
                  {incident.status === "Active" && <Siren className="w-3 h-3" strokeWidth={2.5} />}
                  {incident.status === "Monitoring" && <AlertTriangle className="w-3 h-3" strokeWidth={2.5} />}
                  {statusStyle.label}
                </span>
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
      <div className="px-6 py-3 border-t border-slate-800/60 flex items-center justify-between">
        <p className="text-[11px] text-slate-600">
          Showing {filtered.length} of {mockIncidents.length} incidents
        </p>
        <p className="text-[11px] text-slate-700">
          Auto-refreshes every 30s
        </p>
      </div>

    </div>
  );
}