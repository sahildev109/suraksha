import { useParams, useNavigate } from "react-router-dom";
import React from "react";
import {
  MapPin, Clock, Shield, User, Calendar, ChevronLeft,
  Copy, CheckCircle, AlertTriangle, Siren, ShieldCheck,
  Fingerprint, Link, Phone, Flag
} from "lucide-react";

const statusConfig = {
  Critical: {
    badge: "bg-red-500/15 text-red-400 border-red-500/25",
    icon: Siren,
    dot: "bg-red-500",
    pulse: true,
    glow: "border-red-500/20 shadow-red-500/5",
    bar: "bg-red-500",
  },
  Caution: {
    badge: "bg-yellow-500/15 text-yellow-400 border-yellow-500/25",
    icon: AlertTriangle,
    dot: "bg-yellow-500",
    pulse: false,
    glow: "border-yellow-500/20 shadow-yellow-500/5",
    bar: "bg-yellow-500",
  },
  Safe: {
    badge: "bg-emerald-500/15 text-emerald-400 border-emerald-500/25",
    icon: ShieldCheck,
    dot: "bg-emerald-500",
    pulse: false,
    glow: "border-emerald-500/20 shadow-emerald-500/5",
    bar: "bg-emerald-500",
  },
};

export default function TouristDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [copied, setCopied] = React.useState(null);

  const tourist = {
    id,
    name: "Sahil Salap",
    age: 22,
    gender: "Male",
    nationality: "Indian 🇮🇳",
    phone: "+91 98765 43210",
    zone: "Critical",
    blockchainId: "0x98ABCD123XYZ456DEF789",
    aadhaarHash: "SHA256:a3f1b2c4d5e6f7890abc12345def6789",
    location: "Marine Drive, Mumbai",
    lastActive: "2 minutes ago",
    registeredAt: "Feb 15, 2026",
  };

  const cfg = statusConfig[tourist.zone];
  const StatusIcon = cfg.icon;

  const handleCopy = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div className="max-w-4xl space-y-4">

      {/* Back button */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-xs text-slate-500 hover:text-slate-300
                   transition-colors duration-200 group"
      >
        <ChevronLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
        Back to Tourists
      </button>

      {/* Hero Card */}
      <div className={`relative bg-[#0a0f1e] border rounded-2xl overflow-hidden shadow-xl ${cfg.glow}`}>
        {/* Top accent bar */}
        <div className={`absolute top-0 left-0 right-0 h-0.5 ${cfg.bar}`} />

        <div className="p-6 flex items-start justify-between gap-4">
          {/* Avatar + Name */}
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="w-16 h-16 rounded-2xl bg-slate-800 border border-slate-700
                              flex items-center justify-center text-xl font-black text-slate-200">
                {tourist.name.split(" ").map(n => n[0]).join("")}
              </div>
              {/* Pulse indicator */}
              {cfg.pulse && (
                <div className="absolute -top-1 -right-1">
                  <div className="relative w-3.5 h-3.5">
                    <div className={`absolute inset-0 rounded-full ${cfg.dot} animate-ping opacity-60`} />
                    <div className={`w-3.5 h-3.5 rounded-full ${cfg.dot} border-2 border-[#0a0f1e]`} />
                  </div>
                </div>
              )}
            </div>

            <div>
              <h2 className="text-xl font-black text-white tracking-wide">{tourist.name}</h2>
              <p className="text-xs text-slate-500 mt-0.5">Tourist ID #{tourist.id} · Registered {tourist.registeredAt}</p>

              {/* Status badge */}
              <div className={`mt-2 inline-flex items-center gap-1.5 px-2.5 py-1
                              rounded-lg border text-[11px] font-bold ${cfg.badge}`}>
                <StatusIcon className="w-3.5 h-3.5" strokeWidth={2.5} />
                {tourist.zone} Zone
              </div>
            </div>
          </div>

          {/* Quick actions */}
          <div className="flex flex-col gap-2">
            <button className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold
                               bg-red-500/10 text-red-400 border border-red-500/20
                               hover:bg-red-500/20 transition-all duration-200 whitespace-nowrap">
              <Siren className="w-3.5 h-3.5" />
              Dispatch Help
            </button>
            <button className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold
                               bg-slate-800/60 text-slate-400 border border-slate-700/50
                               hover:text-slate-200 transition-all duration-200 whitespace-nowrap">
              <Phone className="w-3.5 h-3.5" />
              Contact Tourist
            </button>
          </div>
        </div>

        {/* Location bar */}
        <div className="px-6 py-3 border-t border-slate-800/60 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <MapPin className="w-3.5 h-3.5 text-slate-600" />
            {tourist.location}
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Clock className="w-3.5 h-3.5" />
            Last active {tourist.lastActive}
          </div>
        </div>
      </div>

      {/* Details Grid */}
      <div className="grid grid-cols-2 gap-4">

        {/* Personal Info */}
        <div className="bg-[#0a0f1e] border border-slate-800/60 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 mb-1">
            <div className="p-1.5 rounded-lg bg-sky-500/10 border border-sky-500/20">
              <User className="w-3.5 h-3.5 text-sky-400" strokeWidth={2.5} />
            </div>
            <h3 className="text-xs font-bold text-slate-300 tracking-widest uppercase">Personal Info</h3>
          </div>

          <InfoRow icon={User} label="Full Name" value={tourist.name} />
          <InfoRow icon={Calendar} label="Age" value={`${tourist.age} years`} />
          <InfoRow icon={Flag} label="Gender" value={tourist.gender} />
          <InfoRow icon={Shield} label="Nationality" value={tourist.nationality} />
          <InfoRow icon={Phone} label="Phone" value={tourist.phone} />
        </div>

        {/* Safety Status */}
        <div className="bg-[#0a0f1e] border border-slate-800/60 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 mb-1">
            <div className="p-1.5 rounded-lg bg-sky-500/10 border border-sky-500/20">
              <Shield className="w-3.5 h-3.5 text-sky-400" strokeWidth={2.5} />
            </div>
            <h3 className="text-xs font-bold text-slate-300 tracking-widest uppercase">Safety Status</h3>
          </div>

          <InfoRow icon={StatusIcon} label="Zone" value={`${tourist.zone} Zone`} />
          <InfoRow icon={MapPin} label="Location" value={tourist.location} />
          <InfoRow icon={Clock} label="Last Active" value={tourist.lastActive} />
          <InfoRow icon={Calendar} label="Registered" value={tourist.registeredAt} />
        </div>
      </div>

      {/* Blockchain / Security */}
      <div className="bg-[#0a0f1e] border border-slate-800/60 rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2 mb-1">
          <div className="p-1.5 rounded-lg bg-sky-500/10 border border-sky-500/20">
            <Fingerprint className="w-3.5 h-3.5 text-sky-400" strokeWidth={2.5} />
          </div>
          <h3 className="text-xs font-bold text-slate-300 tracking-widest uppercase">Security & Identity</h3>
        </div>

        <HashRow
          label="Blockchain ID"
          value={tourist.blockchainId}
          icon={Link}
          copied={copied === "blockchain"}
          onCopy={() => handleCopy(tourist.blockchainId, "blockchain")}
        />
        <HashRow
          label="Aadhaar Hash"
          value={tourist.aadhaarHash}
          icon={Fingerprint}
          copied={copied === "aadhaar"}
          onCopy={() => handleCopy(tourist.aadhaarHash, "aadhaar")}
        />
      </div>

    </div>
  );
}

function InfoRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-7 h-7 rounded-lg bg-slate-800/80 border border-slate-700/50
                      flex items-center justify-center flex-shrink-0">
        <Icon className="w-3.5 h-3.5 text-slate-500" strokeWidth={2} />
      </div>
      <div className="min-w-0">
        <p className="text-[10px] text-slate-600 uppercase tracking-widest font-semibold">{label}</p>
        <p className="text-sm font-semibold text-slate-200 truncate">{value}</p>
      </div>
    </div>
  );
}

function HashRow({ label, value, icon: Icon, copied, onCopy }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2">
        <Icon className="w-3.5 h-3.5 text-slate-600" />
        <p className="text-[10px] text-slate-600 uppercase tracking-widest font-semibold">{label}</p>
      </div>
      <div className="flex items-center gap-2 bg-slate-800/60 border border-slate-700/50
                      rounded-xl px-4 py-3 group">
        <code className="flex-1 text-xs text-slate-400 font-mono break-all leading-relaxed">
          {value}
        </code>
        <button
          onClick={onCopy}
          className="flex-shrink-0 p-1.5 rounded-lg hover:bg-slate-700/60
                     text-slate-600 hover:text-slate-300 transition-all duration-200"
        >
          {copied
            ? <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
            : <Copy className="w-3.5 h-3.5" />
          }
        </button>
      </div>
    </div>
  );
}