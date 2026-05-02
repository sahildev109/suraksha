import { useNavigate } from "react-router-dom";
import { MapPin, ChevronRight, Search, Filter, Users, AlertTriangle, ShieldCheck, Siren } from "lucide-react";
import React from "react";

const mockTourists = [
  { id: 1, name: "Sahil Salap", status: "SOS", zone: "Critical", location: "Marine Drive", time: "2 min ago", nationality: "IN" },
  { id: 2, name: "John Carter", status: "Safe", zone: "Safe", location: "Gateway of India", time: "5 min ago", nationality: "US" },
  { id: 3, name: "Yuki Tanaka", status: "Caution", zone: "Caution", location: "Colaba Market", time: "8 min ago", nationality: "JP" },
  { id: 4, name: "Maria Rossi", status: "Safe", zone: "Safe", location: "Juhu Beach", time: "12 min ago", nationality: "IT" },
  { id: 5, name: "Arjun Mehta", status: "SOS", zone: "Critical", location: "Dharavi", time: "1 min ago", nationality: "IN" },
];

const statusConfig = {
  SOS: {
    badge: "bg-red-500/15 text-red-400 border-red-500/25",
    icon: Siren,
    dot: "bg-red-500",
    pulse: true,
    row: "hover:bg-red-500/5 hover:border-red-500/20",
  },
  Caution: {
    badge: "bg-yellow-500/15 text-yellow-400 border-yellow-500/25",
    icon: AlertTriangle,
    dot: "bg-yellow-500",
    pulse: false,
    row: "hover:bg-yellow-500/5 hover:border-yellow-500/20",
  },
  Safe: {
    badge: "bg-emerald-500/15 text-emerald-400 border-emerald-500/25",
    icon: ShieldCheck,
    dot: "bg-emerald-500",
    pulse: false,
    row: "hover:bg-emerald-500/5 hover:border-emerald-500/20",
  },
};

export default function Tourists() {
  const navigate = useNavigate();
  const [search, setSearch] = React.useState("");
  const [filter, setFilter] = React.useState("All");

  const filters = ["All", "SOS", "Caution", "Safe"];

  const filtered = mockTourists.filter((t) => {
    const matchSearch = t.name.toLowerCase().includes(search.toLowerCase()) ||
                        t.location.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === "All" || t.status === filter;
    return matchSearch && matchFilter;
  });

  return (
    <div className="bg-[#0a0f1e] border border-slate-800/60 rounded-2xl overflow-hidden">

      {/* Header */}
      <div className="px-6 py-5 border-b border-slate-800/60 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-sky-500/10 border border-sky-500/20">
            <Users className="w-4 h-4 text-sky-400" strokeWidth={2.5} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white tracking-wide">All Tourists</h2>
            <p className="text-[10px] text-slate-500">{mockTourists.length} registered • {mockTourists.filter(t => t.status === "SOS").length} SOS active</p>
          </div>
        </div>

        {/* Search */}
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
          <input
            type="text"
            placeholder="Search name or location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-800/60 border border-slate-700/50
                       rounded-xl text-slate-300 placeholder:text-slate-600
                       focus:outline-none focus:border-sky-500/50 focus:ring-2 focus:ring-sky-500/10
                       transition-all duration-200"
          />
        </div>
      </div>

      {/* Filter Pills */}
      <div className="px-6 py-3 border-b border-slate-800/60 flex items-center gap-2">
        <Filter className="w-3.5 h-3.5 text-slate-600" />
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
                <span className="ml-1.5 opacity-70">
                  {mockTourists.filter(t => t.status === f).length}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Table Header */}
      <div className="px-6 py-2.5 grid grid-cols-12 gap-4 border-b border-slate-800/40">
        {["Tourist", "Status", "Zone", "Last Location", "Updated", ""].map((h, i) => (
          <div key={i} className={`text-[10px] font-semibold text-slate-600 tracking-widest uppercase
                                  ${i === 0 ? "col-span-3" : i === 3 ? "col-span-3" : i === 5 ? "col-span-1" : "col-span-2"}`}>
            {h}
          </div>
        ))}
      </div>

      {/* Rows */}
      <div className="divide-y divide-slate-800/40">
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center text-slate-600 text-sm">
            No tourists found matching your search.
          </div>
        ) : (
          filtered.map((t) => {
            const cfg = statusConfig[t.status];
            const StatusIcon = cfg.icon;

            return (
              <div
                key={t.id}
                onClick={() => navigate(`/tourists/${t.id}`)}
                className={`px-6 py-4 grid grid-cols-12 gap-4 items-center cursor-pointer
                            border border-transparent transition-all duration-150
                            ${cfg.row}
                            ${t.status === "SOS" ? "bg-red-500/3" : ""}`}
              >
                {/* Name */}
                <div className="col-span-3 flex items-center gap-3">
                  <div className="relative flex-shrink-0 w-8 h-8 rounded-xl bg-slate-800 border border-slate-700/60
                                  flex items-center justify-center text-xs font-bold text-slate-300">
                    {t.name.split(" ").map(n => n[0]).join("")}
                    {/* Nationality flag placeholder */}
                    <div className="absolute -bottom-1 -right-1 text-[10px] leading-none">
                      {t.nationality === "IN" ? "🇮🇳" : t.nationality === "US" ? "🇺🇸" : t.nationality === "JP" ? "🇯🇵" : "🇮🇹"}
                    </div>
                  </div>
                  <span className="text-sm font-semibold text-slate-200">{t.name}</span>
                </div>

                {/* Status */}
                <div className="col-span-2">
                  <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold ${cfg.badge}`}>
                    <div className="relative flex items-center justify-center">
                      {cfg.pulse && (
                        <div className={`absolute w-2 h-2 rounded-full ${cfg.dot} animate-ping opacity-60`} />
                      )}
                      <div className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
                    </div>
                    {t.status}
                  </div>
                </div>

                {/* Zone */}
                <div className="col-span-2">
                  <span className="text-xs text-slate-400 font-medium">{t.zone}</span>
                </div>

                {/* Location */}
                <div className="col-span-3 flex items-center gap-1.5 text-xs text-slate-400">
                  <MapPin className="w-3.5 h-3.5 text-slate-600 flex-shrink-0" />
                  {t.location}
                </div>

                {/* Time */}
                <div className="col-span-1 text-[11px] text-slate-600">{t.time}</div>

                {/* Arrow */}
                <div className="col-span-1 flex justify-end">
                  <ChevronRight className="w-4 h-4 text-slate-700 group-hover:text-slate-400 transition-colors" />
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Footer */}
      <div className="px-6 py-3 border-t border-slate-800/60 flex items-center justify-between">
        <p className="text-[11px] text-slate-600">
          Showing {filtered.length} of {mockTourists.length} tourists
        </p>
        <p className="text-[11px] text-slate-700">
          Auto-refreshes every 30s
        </p>
      </div>

    </div>
  );
}