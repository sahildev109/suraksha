import { useEffect, useState, useRef } from "react";
import { io } from "socket.io-client";
import { Siren, X, Navigation, Phone, AlertTriangle, Brain, ActivitySquare, MapPin, Save, RotateCcw, Move, Send } from "lucide-react";
import AlertCards from "../components/AlertCards";
import MapSection from "../components/MapSection";
import TouristTable from "../components/TouristTable";

const DEFAULT_ZONE_CONFIG = {
  name: "Authority Controlled Zone",
  center: { lat: 18.975, lng: 72.8258 },
  safeRadiusM: 250,
  cautionRadiusM: 550,
  dangerRadiusM: 900,
};

function normalizeZoneConfig(config = {}) {
  const latValue = Number(config.center?.lat ?? DEFAULT_ZONE_CONFIG.center.lat);
  const lngValue = Number(config.center?.lng ?? DEFAULT_ZONE_CONFIG.center.lng);
  return {
    name: String(config.name || DEFAULT_ZONE_CONFIG.name),
    center: {
      lat: Number.isFinite(latValue) ? Number(latValue.toFixed(6)) : DEFAULT_ZONE_CONFIG.center.lat,
      lng: Number.isFinite(lngValue) ? Number(lngValue.toFixed(6)) : DEFAULT_ZONE_CONFIG.center.lng,
    },
    safeRadiusM: Number(config.safeRadiusM ?? DEFAULT_ZONE_CONFIG.safeRadiusM),
    cautionRadiusM: Number(config.cautionRadiusM ?? DEFAULT_ZONE_CONFIG.cautionRadiusM),
    dangerRadiusM: Number(config.dangerRadiusM ?? DEFAULT_ZONE_CONFIG.dangerRadiusM),
    updatedAt: config.updatedAt || null,
    updatedBy: config.updatedBy || "authority-ui",
  };
}

export default function Dashboard() {
  const [sosAlert, setSosAlert] = useState(null);
  const [showPopup, setShowPopup] = useState(false);
  const [blinking, setBlinking] = useState(false);
  const [liveTourists, setLiveTourists] = useState([]);
  const [predictiveAlerts, setPredictiveAlerts] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");
  const [zoneConfig, setZoneConfig] = useState(DEFAULT_ZONE_CONFIG);
  const [zoneDraft, setZoneDraft] = useState(DEFAULT_ZONE_CONFIG);
  const [zoneLoading, setZoneLoading] = useState(true);
  const [zoneSaving, setZoneSaving] = useState(false);
  const [zoneStatus, setZoneStatus] = useState("Loading shared zones...");
  const [broadcastDraft, setBroadcastDraft] = useState({
    level: "green",
    title: "",
    message: "",
  });
  const [broadcastSending, setBroadcastSending] = useState(false);
  const [broadcastStatus, setBroadcastStatus] = useState("Idle");
  const audioRef = useRef(null);
  const blinkTimerRef = useRef(null);
  const socketRef = useRef(null);

  useEffect(() => {
    // Create audio element for SOS alarm
    audioRef.current = new Audio("data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSuBzvLZiTcIHmG34+ahURAfWKvpzptvLAQ6jNXw0YwzBylsw+jdkEIKElyz6eSaSwkHPJXT78iDLQUsb8Pl2ZE9Bh9Tr+bbnVEJDEOa2+7GfC4EKXjG79yCOAcZZbjn4ptOCw9No+LsvmMeBDGE0fHShjYHHWS56+KaUQsORqDd7saCLgQocMTn2I09Bh1Wsebco1kRDkWd3O+/aCgEKGzA5NmQPgYfVrDn3Z9UDAtDm93v0IY4Bxtkt+vhmlILDUek3vDDdy8EKXLB59mPPgYdVrHm3J9UDAw9mdrvwn0zBSdwwufYjj0GH1Su59uiVxEORZzb7r91KwQnbsDk2Y8/Bh9VsObdn1QPCz+Y2+/DeC4EJ27A5NmOPwYfVbDm3J9UDAs+mdrvwn4zBSZvv+TajD4GH1Ww5tygVQ0LPZjc7sN8MgQmbb/k2I4+Bh9UsObbn1UNCz2X2+/CfjMFJm6/5NiOPwYfVK7m26JXEAxDmtruxnwuBCZuv+TYjj8GH1Ot5tyjVw0MPJfa7sN+MwUmbb/k2I4/Bh5TrebcpFgNDD2Y2+7CfjMFJm2/5NiOPwYeU63m3KNYDQw9mNvuwn4zBSZtv+TYjj8GHlOt5tykWA0MPZjb7sJ+MwUmbb/k2I4/Bh5TrebcpFgNDD2Y2+7CfjMFJm2/5NiOPwYeU63m3KRYDQw9mNvuwn4zBSZtv+TYjj8GHlOt5tykWA0MPZjb7sJ+MwUmbb/k2I4/Bh5TrebcpFgNDD2Y2+7CfjMFJm2/5NiOPwYeU63m3KRYDQw9mNvuwn4zBSZtv+TYjj8GHlOt5tykWA0MPZjb7sJ+MwUmbb/k2I4/Bh5TrebcpFgNDD2Y2+7CfjMFJm2/5NiOPwYeU63m3KRYDQw9mNvuwn4zBSZtv+TYjj8GHlOt5tykWA0MPZjb7sJ+MwUmbb/k2I4/Bh5TrebcpFgNDD2Y2+7CfjMFJm2/5NiOPwYeU63m3KRYDQw9mNvuwn4zBSZtv+TYjj8GHlOt5tykWA0MPZjb7sJ+MwUmbb/k2I4/Bh5TrebcpFgNDD2Y2+7CfjMFJm2/5NiOPwYeU63m3KRYDQw9mNvuwn4zBSZtv+TYjj8GHlOt5tykWA0MPZjb7sJ+MwUmbb/k2I4/Bh5TrebcpFgNDD2Y2+7CfjMFJm2/5NiOPwYeU63m3KRYDQw9mNvuwn4zBSZtv+TYjj8GHlOt5tykWA0MPZjb7sJ+MwUmbb/k2I4/Bg==");
    audioRef.current.loop = true;

    const socket = io("http://localhost:4000");
    socketRef.current = socket;

    socket.on("NEW_SOS", (data) => {
      setSosAlert(data);
      setShowPopup(true);
      
      // Start blinking
      setBlinking(true);
      
      // Play alarm sound
      audioRef.current?.play().catch(err => console.log("Audio play failed:", err));
      
      // Auto-stop blinking after 10 seconds (but keep popup)
      blinkTimerRef.current = setTimeout(() => {
        setBlinking(false);
      }, 10000);
    });

    socket.on("TOURIST_STATE_UPDATE", (tourist) => {
      if (!tourist?.touristId) return;

      setLiveTourists((prev) => {
        const next = prev.filter((item) => String(item.touristId) !== String(tourist.touristId));
        return [...next, tourist];
      });
    });

    socket.on("PREDICTIVE_ALERT", (alert) => {
      setPredictiveAlerts((prev) => [alert, ...prev].slice(0, 25));
    });

    socket.on("ZONE_CONFIG_SYNC", (nextZone) => {
      const normalized = normalizeZoneConfig(nextZone);
      setZoneConfig(normalized);
      setZoneDraft(normalized);
      setZoneStatus(`Shared zones synced at ${normalized.updatedAt ? new Date(normalized.updatedAt).toLocaleTimeString() : "now"}`);
      setZoneSaving(false);
      setZoneLoading(false);
    });

    socket.on("ZONE_CONFIG_ERROR", (error) => {
      setZoneStatus(error?.message || "Zone update failed");
      setZoneSaving(false);
    });

    socket.on("AUTHORITY_BROADCAST_ACK", (payload) => {
      setBroadcastStatus(`Broadcast sent: ${payload.level}`);
      setBroadcastSending(false);
    });

    socket.on("AUTHORITY_BROADCAST_ERROR", (error) => {
      setBroadcastStatus(error?.message || "Broadcast failed");
      setBroadcastSending(false);
    });

    fetch("http://localhost:4000/api/monitoring/history?limit=20")
      .then(async (response) => {
        if (!response.ok) {
          const body = await response.json().catch(() => ({}));
          throw new Error(body?.error || "Failed to fetch monitoring history");
        }
        return response.json();
      })
      .then((data) => {
        setPredictiveAlerts(Array.isArray(data.rows) ? data.rows : []);
        setHistoryError("");
      })
      .catch((error) => {
        setHistoryError(error.message || "History unavailable");
      })
      .finally(() => {
        setHistoryLoading(false);
      });

    fetch("http://localhost:4000/api/tourists/live")
      .then(async (response) => {
        if (!response.ok) {
          const body = await response.json().catch(() => ({}));
          throw new Error(body?.error || "Failed to fetch live tourists");
        }
        return response.json();
      })
      .then((data) => {
        setLiveTourists(Array.isArray(data.tourists) ? data.tourists : []);
      })
      .catch(() => {
        setLiveTourists([]);
      });

    fetch("http://localhost:4000/api/zones/current")
      .then(async (response) => {
        if (!response.ok) {
          const body = await response.json().catch(() => ({}));
          throw new Error(body?.error || "Failed to fetch shared zones");
        }
        return response.json();
      })
      .then((data) => {
        const normalized = normalizeZoneConfig(data.zoneConfig);
        setZoneConfig(normalized);
        setZoneDraft(normalized);
        setZoneStatus("Shared zones loaded");
      })
      .catch((error) => {
        setZoneStatus(error.message || "Shared zones unavailable");
      })
      .finally(() => {
        setZoneLoading(false);
      });

    return () => {
      socket.disconnect();
      if (blinkTimerRef.current) clearTimeout(blinkTimerRef.current);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
    };
  }, []);

  const handleDispatchHelp = () => {
    // Stop everything
    setBlinking(false);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (blinkTimerRef.current) clearTimeout(blinkTimerRef.current);

    // Emit dispatch help event to server
    if (sosAlert && socketRef.current) {
      socketRef.current.emit("SOS_DISPATCH_HELP", {
        touristId: sosAlert.id,
        touristName: sosAlert.name,
        dispatchedAt: new Date().toISOString(),
      });
      console.log("Dispatching help to:", sosAlert);
    }
    
    // Close popup
    setShowPopup(false);
  };

  const handleDismiss = () => {
    setBlinking(false);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (blinkTimerRef.current) clearTimeout(blinkTimerRef.current);
    setShowPopup(false);
  };

  const updateZoneField = (field, value) => {
    setZoneDraft((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const updateZoneCenter = (field, value) => {
    setZoneDraft((prev) => ({
      ...prev,
      center: {
        ...prev.center,
        [field]: value,
      },
    }));
  };

  const handleApplyZoneConfig = async () => {
    const payload = {
      ...zoneDraft,
      center: {
        lat: Number(zoneDraft.center.lat),
        lng: Number(zoneDraft.center.lng),
      },
      safeRadiusM: Number(zoneDraft.safeRadiusM),
      cautionRadiusM: Number(zoneDraft.cautionRadiusM),
      dangerRadiusM: Number(zoneDraft.dangerRadiusM),
      updatedBy: "authority-ui",
    };

    setZoneSaving(true);
    setZoneStatus("Saving shared zones...");

    try {
      const response = await fetch("http://localhost:4000/api/zones/current", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body?.error || "Failed to update shared zones");
      }

      const data = await response.json();
      const normalized = normalizeZoneConfig(data.zoneConfig);
      setZoneConfig(normalized);
      setZoneDraft(normalized);
      setZoneStatus("Shared zones saved and broadcast to tourists");
    } catch (error) {
      setZoneStatus(error.message || "Zone save failed");
    } finally {
      setZoneSaving(false);
    }
  };

  const handleResetZoneDraft = () => {
    setZoneDraft(zoneConfig);
    setZoneStatus("Draft restored from current shared zones");
  };

  const handleZonePickFromMap = ({ lat, lng }) => {
    setZoneDraft((prev) => ({
      ...prev,
      center: {
        lat: Number(lat.toFixed(6)),
        lng: Number(lng.toFixed(6)),
      },
    }));
    setZoneStatus("Zone center picked from map. Save to broadcast.");
  };

  const handleBroadcastChange = (field, value) => {
    setBroadcastDraft((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSendBroadcast = async () => {
    const payload = {
      level: broadcastDraft.level,
      title: broadcastDraft.title.trim(),
      message: broadcastDraft.message.trim(),
      sentBy: "authority-ui",
    };

    if (!payload.message) {
      setBroadcastStatus("Message is required");
      return;
    }

    setBroadcastSending(true);
    setBroadcastStatus("Sending broadcast...");

    try {
      const response = await fetch("http://localhost:4000/api/broadcasts/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body?.error || "Failed to send broadcast");
      }

      const data = await response.json();
      setBroadcastStatus(`Broadcast sent: ${data.broadcast.level}`);
      setBroadcastDraft((prev) => ({ ...prev, title: "", message: "" }));
    } catch (error) {
      setBroadcastStatus(error.message || "Broadcast failed");
    } finally {
      setBroadcastSending(false);
    }
  };

  return (
    <>
      {/* Blinking overlay */}
      {blinking && (
        <div className="fixed inset-0 pointer-events-none z-998 animate-blink" 
             style={{ background: "radial-gradient(circle, rgba(239,68,68,0.4) 0%, rgba(239,68,68,0) 70%)" }} />
      )}

      {/* SOS Popup */}
      {showPopup && sosAlert && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-999 flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-[#0a0f1e] border-2 border-red-500 rounded-3xl max-w-md w-full overflow-hidden shadow-2xl shadow-red-500/30 animate-scaleIn">
            
            {/* Top accent bar */}
            <div className="h-1 bg-linear-to-r from-red-600 via-red-500 to-red-600 animate-pulse-slow" />

            {/* Header */}
            <div className="p-6 pb-4 flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="absolute inset-0 bg-red-500 rounded-2xl animate-ping opacity-40" />
                  <div className="relative w-14 h-14 rounded-2xl bg-red-500/20 border-2 border-red-500/40 
                                  flex items-center justify-center">
                    <Siren className="w-7 h-7 text-red-400 animate-pulse" strokeWidth={2.5} />
                  </div>
                </div>
                <div>
                  <h2 className="text-xl font-black text-white tracking-tight flex items-center gap-2">
                    EMERGENCY SOS
                    <span className="inline-block w-2 h-2 bg-red-500 rounded-full animate-ping" />
                  </h2>
                  <p className="text-xs text-red-400 font-semibold mt-0.5">Immediate assistance required</p>
                </div>
              </div>
              <button onClick={handleDismiss}
                className="text-slate-500 hover:text-slate-300 transition-colors p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Tourist info */}
            <div className="px-6 pb-5 space-y-3">
              <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-4">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-12 h-12 rounded-xl bg-slate-700 border border-slate-600 
                                  flex items-center justify-center text-lg font-black text-slate-200">
                    {sosAlert.name?.split(" ").map(n => n[0]).join("") || "?"}
                  </div>
                  <div>
                    <p className="text-base font-bold text-white">{sosAlert.name || "Unknown Tourist"}</p>
                    <p className="text-xs text-slate-400">Tourist ID #{sosAlert.id || "N/A"}</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <InfoRow icon={Navigation} label="Location" value={sosAlert.location || "Unknown location"} />
                  <InfoRow icon={AlertTriangle} label="Zone" value={sosAlert.zone || "Critical"} danger />
                  {sosAlert.phone && <InfoRow icon={Phone} label="Contact" value={sosAlert.phone} />}
                </div>
              </div>

              {/* CTA Buttons */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={handleDismiss}
                  className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl
                             bg-slate-800 border border-slate-700 text-slate-300 font-semibold text-sm
                             hover:bg-slate-700 transition-all duration-200 active:scale-95"
                >
                  Dismiss
                </button>
                <button
                  onClick={handleDispatchHelp}
                  className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl
                             bg-linear-to-r from-red-600 to-red-500 text-white font-bold text-sm
                             shadow-lg shadow-red-500/30 hover:shadow-xl hover:shadow-red-500/40
                             transition-all duration-200 active:scale-95 group"
                >
                  <Siren className="w-4 h-4 group-hover:animate-pulse" strokeWidth={2.5} />
                  Dispatch Help
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="p-6 space-y-6 overflow-auto">
        <BroadcastComposer
          draft={broadcastDraft}
          status={broadcastStatus}
          sending={broadcastSending}
          onChange={handleBroadcastChange}
          onSend={handleSendBroadcast}
        />
        <ZoneControlPanel
          zoneDraft={zoneDraft}
          zoneConfig={zoneConfig}
          loading={zoneLoading}
          saving={zoneSaving}
          status={zoneStatus}
          onUpdateField={updateZoneField}
          onUpdateCenter={updateZoneCenter}
          onApply={handleApplyZoneConfig}
          onReset={handleResetZoneDraft}
        />
        <AlertCards sosAlert={sosAlert} />
        <MapSection liveSOS={sosAlert} tourists={liveTourists} zoneConfig={zoneDraft} onZoneCenterPick={handleZonePickFromMap} />
        <TouristTable />
        <PredictiveAlertsPanel
          alerts={predictiveAlerts}
          loading={historyLoading}
          error={historyError}
        />
      </div>

      {/* CSS Animations */}
      <style>{`
        @keyframes blink {
          0%, 100% { opacity: 0; }
          50% { opacity: 1; }
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes scaleIn {
          from { transform: scale(0.9); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }
        @keyframes pulse-slow {
          0%, 100% { opacity: 0.6; }
          50% { opacity: 1; }
        }
        .animate-blink {
          animation: blink 0.4s ease-in-out infinite;
        }
        .animate-fadeIn {
          animation: fadeIn 0.2s ease-out;
        }
        .animate-scaleIn {
          animation: scaleIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
        }
        .animate-pulse-slow {
          animation: pulse-slow 2s ease-in-out infinite;
        }
      `}</style>
    </>
  );
}

function PredictiveAlertsPanel({ alerts, loading, error }) {
  const levelStyles = {
    high: "bg-red-500/15 text-red-300 border-red-500/30",
    medium: "bg-yellow-500/15 text-yellow-300 border-yellow-500/30",
    low: "bg-sky-500/15 text-sky-300 border-sky-500/30",
    normal: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  };

  return (
    <div className="bg-[#0a0f1e] border border-slate-800/60 rounded-2xl overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-800/60 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-fuchsia-500/10 border border-fuchsia-500/20">
            <Brain className="w-4 h-4 text-fuchsia-400" strokeWidth={2.5} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white tracking-wide">Predictive Monitoring Alerts</h3>
            <p className="text-[10px] text-slate-500">AI-like risk scoring based on inactivity, deviation, check-in gaps and speed anomalies</p>
          </div>
        </div>
        <div className="text-[11px] text-slate-500">{alerts.length} events</div>
      </div>

      {loading ? (
        <div className="px-5 py-8 text-xs text-slate-400">Loading monitoring history...</div>
      ) : error ? (
        <div className="px-5 py-8 text-xs text-red-400">{error}</div>
      ) : alerts.length === 0 ? (
        <div className="px-5 py-8 text-xs text-slate-400">No predictive alerts yet. Start a simulation from the tourist app.</div>
      ) : (
        <div className="divide-y divide-slate-800/40">
          {alerts.slice(0, 12).map((alert, index) => {
            const level = alert.level || "normal";
            const reasons = Array.isArray(alert.reasons) ? alert.reasons : [];
            const score = typeof alert.riskScore === "number" ? alert.riskScore.toFixed(3) : "--";
            const time = alert.createdAt ? new Date(alert.createdAt).toLocaleTimeString() : "--";

            return (
              <div key={`${alert.touristId || "unknown"}-${index}`} className="px-5 py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <ActivitySquare className="w-4 h-4 text-slate-500" />
                      <p className="text-sm font-semibold text-slate-200">{alert.touristName || "Unknown"}</p>
                      <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-lg border ${levelStyles[level] || levelStyles.normal}`}>
                        {level}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">
                      Scenario: {alert.scenario || "normal"} | Risk Score: {score}
                    </p>
                    <p className="text-xs text-slate-500">
                      Reasons: {reasons.length ? reasons.join(", ") : "weak anomaly signal"}
                    </p>
                  </div>
                  <div className="text-[11px] text-slate-500 whitespace-nowrap">{time}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function InfoRow({ icon: Icon, label, value, danger }) {
  return (
    <div className="flex items-center gap-2.5 text-xs">
      <Icon className={`w-3.5 h-3.5 shrink-0 ${danger ? "text-red-400" : "text-slate-500"}`} />
      <span className="text-slate-500 font-medium min-w-15">{label}:</span>
      <span className={`font-semibold ${danger ? "text-red-400" : "text-slate-200"}`}>{value}</span>
    </div>
  );
}

function ZoneControlPanel({ zoneDraft, zoneConfig, loading, saving, status, onUpdateField, onUpdateCenter, onApply, onReset }) {
  const currentLabel = zoneConfig?.name || DEFAULT_ZONE_CONFIG.name;

  return (
    <div className="bg-[#0a0f1e] border border-slate-800/60 rounded-2xl overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-800/60 flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-sky-500/10 border border-sky-500/20">
            <Move className="w-4 h-4 text-sky-400" strokeWidth={2.5} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white tracking-wide">Authority Zone Control</h3>
            <p className="text-[10px] text-slate-500">Click the map to move the center, then save to push the same zones to tourists.</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-[11px] font-semibold text-slate-300">{currentLabel}</p>
          <p className="text-[10px] text-slate-500">{status}</p>
        </div>
      </div>

      <div className="grid gap-4 p-5 md:grid-cols-[1.3fr_1fr]">
        <div className="grid gap-3 md:grid-cols-3">
          <Field label="Zone name" value={zoneDraft.name} onChange={(value) => onUpdateField("name", value)} />
          <Field label="Center latitude" value={zoneDraft.center.lat} type="number" step="0.000001" onChange={(value) => onUpdateCenter("lat", Number(value))} />
          <Field label="Center longitude" value={zoneDraft.center.lng} type="number" step="0.000001" onChange={(value) => onUpdateCenter("lng", Number(value))} />
          <Field label="Safe radius (m)" value={zoneDraft.safeRadiusM} type="number" step="10" onChange={(value) => onUpdateField("safeRadiusM", Number(value))} />
          <Field label="Caution radius (m)" value={zoneDraft.cautionRadiusM} type="number" step="10" onChange={(value) => onUpdateField("cautionRadiusM", Number(value))} />
          <Field label="Danger radius (m)" value={zoneDraft.dangerRadiusM} type="number" step="10" onChange={(value) => onUpdateField("dangerRadiusM", Number(value))} />
        </div>

        <div className="rounded-2xl border border-slate-800/70 bg-slate-950/60 p-4 flex flex-col gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <MapPin className="w-3.5 h-3.5 text-sky-400" />
            <span>Tap anywhere on the authority map to move the zone center.</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <StatChip label="Safe" value={`${zoneDraft.safeRadiusM} m`} tone="emerald" />
            <StatChip label="Caution" value={`${zoneDraft.cautionRadiusM} m`} tone="yellow" />
            <StatChip label="Danger" value={`${zoneDraft.dangerRadiusM} m`} tone="red" />
            <StatChip label={loading ? "Loading" : "Live"} value={loading ? "Syncing" : "Ready"} tone="sky" />
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              onClick={onReset}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset draft
            </button>
            <button
              onClick={onApply}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-linear-to-r from-sky-600 to-cyan-500 px-3 py-2 text-xs font-bold text-white hover:from-sky-500 hover:to-cyan-400 disabled:opacity-60 transition-colors"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? "Saving..." : "Save zones"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({ label, value, type = "text", step, onChange }) {
  return (
    <label className="flex flex-col gap-1.5 rounded-2xl border border-slate-800/70 bg-slate-950/60 p-3">
      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">{label}</span>
      <input
        type={type}
        step={step}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="rounded-xl border border-slate-700/80 bg-slate-900 px-3 py-2 text-sm font-semibold text-slate-100 outline-none focus:border-sky-500"
      />
    </label>
  );
}

function StatChip({ label, value, tone }) {
  const styles = {
    emerald: "bg-emerald-500/10 text-emerald-300 border-emerald-500/20",
    yellow: "bg-yellow-500/10 text-yellow-300 border-yellow-500/20",
    red: "bg-red-500/10 text-red-300 border-red-500/20",
    sky: "bg-sky-500/10 text-sky-300 border-sky-500/20",
  };

  return (
    <div className={`rounded-xl border px-3 py-2 ${styles[tone]}`}>
      <p className="text-[10px] uppercase tracking-wider opacity-80">{label}</p>
      <p className="text-xs font-bold">{value}</p>
    </div>
  );
}

function BroadcastComposer({ draft, status, sending, onChange, onSend }) {
  return (
    <div className="bg-[#0a0f1e] border border-slate-800/60 rounded-2xl overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-800/60 flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20">
            <Send className="w-4 h-4 text-amber-400" strokeWidth={2.5} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white tracking-wide">Authority Broadcast</h3>
            <p className="text-[10px] text-slate-500">Send an info, warning, or emergency message to every connected tourist.</p>
          </div>
        </div>
        <div className="text-[11px] text-slate-500">{status}</div>
      </div>

      <div className="grid gap-4 p-5 md:grid-cols-[1fr_1.2fr_auto] md:items-end">
        <label className="flex flex-col gap-1.5 rounded-2xl border border-slate-800/70 bg-slate-950/60 p-3">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Level</span>
          <select
            value={draft.level}
            onChange={(event) => onChange("level", event.target.value)}
            className="rounded-xl border border-slate-700/80 bg-slate-900 px-3 py-2 text-sm font-semibold text-slate-100 outline-none focus:border-sky-500"
          >
            <option value="green">Green - Safe / Info</option>
            <option value="yellow">Yellow - Warning</option>
            <option value="red">Red - Immediate Threat</option>
          </select>
        </label>

        <label className="flex flex-col gap-1.5 rounded-2xl border border-slate-800/70 bg-slate-950/60 p-3">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Title</span>
          <input
            type="text"
            value={draft.title}
            onChange={(event) => onChange("title", event.target.value)}
            placeholder="Optional short heading"
            className="rounded-xl border border-slate-700/80 bg-slate-900 px-3 py-2 text-sm font-semibold text-slate-100 outline-none focus:border-sky-500"
          />
        </label>

        <label className="flex flex-col gap-1.5 rounded-2xl border border-slate-800/70 bg-slate-950/60 p-3 md:col-span-1">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Message</span>
          <textarea
            value={draft.message}
            onChange={(event) => onChange("message", event.target.value)}
            placeholder="Write the message tourists should see"
            rows={3}
            className="rounded-xl border border-slate-700/80 bg-slate-900 px-3 py-2 text-sm font-semibold text-slate-100 outline-none focus:border-sky-500 resize-none"
          />
        </label>

        <button
          onClick={onSend}
          disabled={sending}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-linear-to-r from-amber-600 to-orange-500 px-4 text-sm font-bold text-white hover:from-amber-500 hover:to-orange-400 disabled:opacity-60 transition-colors"
        >
          <Send className="w-4 h-4" />
          {sending ? "Sending..." : "Broadcast"}
        </button>
      </div>
    </div>
  );
}