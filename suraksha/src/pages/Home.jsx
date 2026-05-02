import { useLanguage } from "../i18n/LanguageContext";
import { useEffect, useMemo, useRef, useState } from "react";
import { io } from "socket.io-client";
import { getSession } from "../utils/session";
import { Activity, ShieldCheck } from "lucide-react";

export default function Home() {
  const { t } = useLanguage();
  const socketRef = useRef(null);
  const timerRef = useRef(null);
  const tickRef = useRef(0);

  const session = useMemo(() => getSession(), []);
  const [scenario, setScenario] = useState("normal");
  const [running, setRunning] = useState(false);
  const [lastSentAt, setLastSentAt] = useState(null);
  const [eventsSent, setEventsSent] = useState(0);

  const touristId = session?.profileId || "demo-tourist-1";
  const touristName = session?.fullName || t("demoTouristName");

  const scenarioLabels = useMemo(
    () => ({
      normal: t("scenarioNormal"),
      inactive: t("scenarioInactive"),
      deviation: t("scenarioDeviation"),
      distress: t("scenarioDistress"),
    }),
    [t],
  );

  useEffect(() => {
    socketRef.current = io();

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      socketRef.current?.disconnect();
    };
  }, []);

  const center = { lat: 18.922, lng: 72.8347 };

  function buildPayload(scenarioName, tick) {
    const drift = 0.00022;
    const normalLat = center.lat + Math.sin(tick / 2) * drift;
    const normalLng = center.lng + Math.cos(tick / 2) * drift;

    if (scenarioName === "inactive") {
      const freezeLat = center.lat + 0.00035;
      const freezeLng = center.lng + 0.0002;
      return {
        lat: freezeLat,
        lng: freezeLng,
        expectedLat: center.lat + 0.0003,
        expectedLng: center.lng + 0.0003,
      };
    }

    if (scenarioName === "deviation") {
      return {
        lat: center.lat + 0.00025 + tick * 0.00032,
        lng: center.lng + 0.0002 + tick * 0.00028,
        expectedLat: center.lat + Math.sin(tick / 2) * drift,
        expectedLng: center.lng + Math.cos(tick / 2) * drift,
      };
    }

    if (scenarioName === "distress") {
      const jump = tick % 4 === 0 ? 0.0012 : 0.00005;
      return {
        lat: center.lat + Math.sin(tick * 1.7) * jump,
        lng: center.lng + Math.cos(tick * 1.3) * jump,
        expectedLat: normalLat,
        expectedLng: normalLng,
      };
    }

    return {
      lat: normalLat,
      lng: normalLng,
      expectedLat: normalLat,
      expectedLng: normalLng,
    };
  }

  function emitTelemetry() {
    const tick = tickRef.current + 1;
    tickRef.current = tick;

    // Distress scenario intentionally skips check-ins to simulate telemetry silence.
    if (scenario === "distress" && (tick % 6 === 0 || tick % 6 === 1)) {
      return;
    }

    const point = buildPayload(scenario, tick);

    const payload = {
      touristId,
      touristName,
      scenario,
      ...point,
      emittedAt: new Date().toISOString(),
    };

    socketRef.current?.emit("SIMULATION_TELEMETRY", payload);
    setLastSentAt(payload.emittedAt);
    setEventsSent((prev) => prev + 1);
  }

  function startSimulation() {
    if (running) return;
    setRunning(true);
    emitTelemetry();
    timerRef.current = setInterval(emitTelemetry, 5000);
  }

  function stopSimulation() {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setRunning(false);
  }

  return (
    <div className="px-5 pt-7 pb-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-black uppercase tracking-[0.22em] text-slate-400">{t("touristSafety")}</p>
          <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-900">{t("homeTitle")}</h1>
        </div>
        <div className="shrink-0 rounded-2xl border border-slate-200 bg-white/70 px-3 py-2 shadow-sm backdrop-blur">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">{t("status")}</p>
          <p className="mt-0.5 text-xs font-bold text-emerald-700">{t("homeStatus")}</p>
        </div>
      </div>

      <div className="mt-4 overflow-hidden rounded-3xl border border-emerald-200/70 bg-linear-to-br from-emerald-50 to-white p-5 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-600/10">
            <ShieldCheck className="h-5 w-5 text-emerald-700" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-emerald-900">{t("homeMonitoring")}</p>
            <p className="mt-1 text-xs leading-5 text-emerald-800/80">
              {t("homeMonitoringDesc")}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-5 rounded-3xl border border-slate-200 bg-white/80 p-4 shadow-sm backdrop-blur">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-600/10">
            <Activity className="h-5 w-5 text-sky-700" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-400">{t("currentLocation")}</p>
            <p className="mt-1 text-sm font-bold text-slate-900">{t("demoLocation")}</p>
            <p className="mt-1 text-[11px] text-slate-500">{t("lastUpdated")}</p>
          </div>
        </div>
      </div>

      <div className="mt-5 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-black uppercase tracking-[0.22em] text-slate-400">{t("demo")}</p>
            <p className="mt-1 text-sm font-black tracking-tight text-slate-900">{t("predictiveSimulatorTitle")}</p>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              {t("predictiveSimulatorDesc")}
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {[
            { id: "normal", label: t("scenarioNormal") },
            { id: "inactive", label: t("scenarioInactive") },
            { id: "deviation", label: t("scenarioDeviation") },
            { id: "distress", label: t("scenarioDistress") },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setScenario(item.id)}
              className={`rounded-2xl border px-3 py-2 text-xs font-bold transition-all active:scale-[0.98] ${
                scenario === item.id
                  ? "border-sky-600 bg-sky-50 text-sky-700 shadow-sm"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="mt-4 flex gap-2">
          <button
            onClick={startSimulation}
            disabled={running}
            className="flex-1 rounded-2xl bg-linear-to-r from-emerald-600 to-emerald-500 px-4 py-3 text-xs font-black text-white shadow-lg shadow-emerald-500/25 transition active:scale-[0.98] disabled:opacity-60"
          >
            {t("start")}
          </button>
          <button
            onClick={stopSimulation}
            disabled={!running}
            className="flex-1 rounded-2xl bg-slate-900 px-4 py-3 text-xs font-black text-white shadow-sm transition active:scale-[0.98] disabled:opacity-60"
          >
            {t("stop")}
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
          <div className="rounded-2xl bg-slate-50 p-3">
            <p className="text-slate-500">{t("tourist")}</p>
            <p className="font-semibold text-slate-800">{touristName}</p>
          </div>
          <div className="rounded-2xl bg-slate-50 p-3">
            <p className="text-slate-500">{t("scenario")}</p>
            <p className="font-semibold text-slate-800">{scenarioLabels[scenario] || scenario}</p>
          </div>
          <div className="rounded-2xl bg-slate-50 p-3">
            <p className="text-slate-500">{t("telemetrySent")}</p>
            <p className="font-semibold text-slate-800">{eventsSent}</p>
          </div>
          <div className="rounded-2xl bg-slate-50 p-3">
            <p className="text-slate-500">{t("lastEvent")}</p>
            <p className="font-semibold text-slate-800">{lastSentAt ? new Date(lastSentAt).toLocaleTimeString() : "--"}</p>
          </div>
        </div>

        <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
          <p className="font-semibold">{t("pipelineDemo")}</p>
          <ol className="mt-1 list-decimal pl-5 space-y-1">
            <li>{t("pipelineStep1")}</li>
            <li>{t("pipelineStep2")}</li>
            <li>{t("pipelineStep3")}</li>
            <li>{t("pipelineStep4")}</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
