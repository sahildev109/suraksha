import { AlertTriangle, Siren, ShieldCheck, TrendingUp, TrendingDown, Minus } from "lucide-react";

export default function AlertCards() {
  return (
    <div className="grid grid-cols-3 gap-4">
      <Card
        title="Active SOS"
        value="2"
        icon={Siren}
        trend="up"
        trendValue="+1 since yesterday"
        status="critical"
        pulse
      />
      <Card
        title="Caution Zones"
        value="5"
        icon={AlertTriangle}
        trend="down"
        trendValue="−2 since yesterday"
        status="warning"
      />
      <Card
        title="Safe Tourists"
        value="48"
        icon={ShieldCheck}
        trend="up"
        trendValue="+6 since yesterday"
        status="safe"
      />
    </div>
  );
}

function Card({ title, value, icon: Icon, trend, trendValue, status, pulse }) {
  const config = {
    critical: {
      bg: "bg-[#0a0f1e]",
      border: "border-red-500/30",
      iconBg: "bg-red-500/10",
      iconColor: "text-red-400",
      valueColor: "text-red-400",
      labelColor: "text-red-500/60",
      glowBar: "bg-red-500",
      trendColor: "text-red-400",
    },
    warning: {
      bg: "bg-[#0a0f1e]",
      border: "border-yellow-500/30",
      iconBg: "bg-yellow-500/10",
      iconColor: "text-yellow-400",
      valueColor: "text-yellow-400",
      labelColor: "text-yellow-500/60",
      glowBar: "bg-yellow-500",
      trendColor: "text-yellow-400",
    },
    safe: {
      bg: "bg-[#0a0f1e]",
      border: "border-emerald-500/30",
      iconBg: "bg-emerald-500/10",
      iconColor: "text-emerald-400",
      valueColor: "text-emerald-400",
      labelColor: "text-emerald-500/60",
      glowBar: "bg-emerald-500",
      trendColor: "text-emerald-400",
    },
  };

  const c = config[status];

  const TrendIcon =
    trend === "up" ? TrendingUp : trend === "down" ? TrendingDown : Minus;

  return (
    <div className={`relative overflow-hidden rounded-2xl border ${c.bg} ${c.border} p-5 flex flex-col gap-4`}>

      {/* Top accent bar */}
      <div className={`absolute top-0 left-0 right-0 h-0.5 ${c.glowBar} opacity-60`} />

      {/* Header */}
      <div className="flex items-start justify-between">
        <div className={`flex items-center justify-center w-10 h-10 rounded-xl ${c.iconBg} border ${c.border}`}>
          {/* Pulse ring for critical */}
          {pulse && (
            <div className={`absolute w-10 h-10 rounded-xl ${c.iconBg} animate-ping opacity-30`} />
          )}
          <Icon className={`w-5 h-5 relative ${c.iconColor}`} strokeWidth={2.5} />
        </div>

        {/* Trend badge */}
        <div className={`flex items-center gap-1 text-[10px] font-semibold px-2 py-1 rounded-lg
                        ${c.iconBg} ${c.trendColor} border ${c.border}`}>
          <TrendIcon className="w-3 h-3" strokeWidth={2.5} />
          {trend === "up" ? "Rising" : trend === "down" ? "Falling" : "Stable"}
        </div>
      </div>

      {/* Value */}
      <div>
        <p className={`text-4xl font-black tabular-nums tracking-tight ${c.valueColor}`}>
          {value}
        </p>
        <p className="text-sm font-semibold text-slate-300 mt-1 tracking-wide">
          {title}
        </p>
      </div>

      {/* Footer trend line */}
      <div className={`flex items-center gap-1.5 text-[11px] font-medium ${c.trendColor} border-t border-slate-800/60 pt-3`}>
        <TrendIcon className="w-3.5 h-3.5" strokeWidth={2.5} />
        <span>{trendValue}</span>
      </div>

    </div>
  );
}