import { RefreshCw, Clock, Wifi, AlertTriangle } from "lucide-react";
import React from "react";

export default function Topbar() {
  const [time, setTime] = React.useState(new Date());
  const [refreshing, setRefreshing] = React.useState(false);

  React.useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1000);
  };

  const formatted = time.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  const formattedDate = time.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <div className="bg-[#0a0f1e] border-b border-slate-800/60 px-6 py-0 flex items-center justify-between h-24 gap-4">

      {/* Left — Page Title */}
      <div className="flex items-center gap-3">
        <div className="w-1 h-6 rounded-full bg-sky-500" />
        <div>
          <h2 className="text-lg font-bold text-white tracking-wide leading-tight">
            Live Monitoring Dashboard
          </h2>
          <p className="text-xs text-slate-500 tracking-widest uppercase">
            Tourist Safety Authority
          </p>
        </div>
      </div>

      {/* Right — Status Cluster */}
      <div className="flex items-center gap-2">

        {/* Active Incidents Pill */}
        <div className="flex items-center gap-1.5 bg-red-500/10 border border-red-500/20 
                        text-red-400 px-3 py-1.5 rounded-xl">
          <AlertTriangle className="w-3.5 h-3.5" strokeWidth={2.5} />
          <span className="text-md font-bold">3 Active</span>
        </div>

        {/* Divider */}
        <div className="w-px h-6 bg-slate-800" />

        {/* Live clock */}
        <div className="flex items-center gap-2 bg-slate-800/50 border border-slate-700/40 
                        px-3 py-1.5 rounded-xl">
          <Clock className="w-3.5 h-3.5 text-slate-500" />
          <div className="text-right">
            <p className="text-md font-bold text-slate-200 tabular-nums leading-tight">
              {formatted}
            </p>
            <p className="text-sm text-slate-500 leading-tight">{formattedDate}</p>
          </div>
        </div>

        {/* Connection status */}
        <div className="flex items-center gap-1.5 bg-slate-800/50 border border-slate-700/40 
                        px-3 py-1.5 rounded-xl">
          <div className="relative">
            <Wifi className="w-3.5 h-3.5 text-emerald-400" strokeWidth={2.5} />
          </div>
          <span className="text-md font-semibold text-emerald-400">Live</span>
        </div>

        {/* Divider */}
        <div className="w-px h-6 bg-slate-800" />

        {/* Refresh button */}
        <button
          onClick={handleRefresh}
          className="flex items-center justify-center w-8 h-8 rounded-xl 
                     bg-slate-800/50 border border-slate-700/40
                     text-slate-400 hover:text-sky-400 hover:border-sky-500/30 hover:bg-sky-500/5
                     transition-all duration-200 active:scale-95"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} strokeWidth={2.5} />
        </button>

      </div>
    </div>
  );
}