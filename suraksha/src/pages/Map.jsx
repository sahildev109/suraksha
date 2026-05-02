import React from "react";
import { io } from "socket.io-client";
import { Navigation } from "lucide-react";
import { useLanguage } from "../i18n/LanguageContext";

const DEFAULT_ZONE_CONFIG = {
  name: "Authority Controlled Zone",
  center: { lat: 18.975, lng: 72.8258 },
  safeRadiusM: 250,
  cautionRadiusM: 550,
  dangerRadiusM: 900,
};

function normalizeZoneConfig(config = {}) {
  const center = config.center || {};
  const lat = Number(center.lat ?? config.lat ?? DEFAULT_ZONE_CONFIG.center.lat);
  const lng = Number(center.lng ?? config.lng ?? DEFAULT_ZONE_CONFIG.center.lng);

  return {
    name: String(config.name || DEFAULT_ZONE_CONFIG.name),
    center: {
      lat: Number.isFinite(lat) ? Number(lat.toFixed(6)) : DEFAULT_ZONE_CONFIG.center.lat,
      lng: Number.isFinite(lng) ? Number(lng.toFixed(6)) : DEFAULT_ZONE_CONFIG.center.lng,
    },
    safeRadiusM: Number(config.safeRadiusM ?? DEFAULT_ZONE_CONFIG.safeRadiusM),
    cautionRadiusM: Number(config.cautionRadiusM ?? DEFAULT_ZONE_CONFIG.cautionRadiusM),
    dangerRadiusM: Number(config.dangerRadiusM ?? DEFAULT_ZONE_CONFIG.dangerRadiusM),
    updatedAt: config.updatedAt || null,
  };
}

function toRad(deg) {
  return (deg * Math.PI) / 180;
}

function haversineMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function createGeodesicRing(center, radiusMeters, segments = 48) {
  const earthRadius = 6371000;
  const lat1 = (center.lat * Math.PI) / 180;
  const lng1 = (center.lng * Math.PI) / 180;
  const points = [];

  for (let i = 0; i < segments; i += 1) {
    const bearing = (2 * Math.PI * i) / segments;
    const angularDistance = radiusMeters / earthRadius;

    const lat2 = Math.asin(
      Math.sin(lat1) * Math.cos(angularDistance) +
        Math.cos(lat1) * Math.sin(angularDistance) * Math.cos(bearing),
    );
    const lng2 =
      lng1 +
      Math.atan2(
        Math.sin(bearing) * Math.sin(angularDistance) * Math.cos(lat1),
        Math.cos(angularDistance) - Math.sin(lat1) * Math.sin(lat2),
      );

    points.push([Number((lat2 * 180 / Math.PI).toFixed(6)), Number((lng2 * 180 / Math.PI).toFixed(6))]);
  }

  return points;
}

function getZoneStatus(userPos, zoneConfig) {
  if (!userPos || !zoneConfig) return "Safe";
  const distance = haversineMeters(userPos.lat, userPos.lng, zoneConfig.center.lat, zoneConfig.center.lng);
  if (distance <= zoneConfig.safeRadiusM) return "Safe";
  if (distance <= zoneConfig.cautionRadiusM) return "Caution";
  return "Danger";
}

export default function MapPage() {
  const mapRef = React.useRef(null);
  const leafletMap = React.useRef(null);
  const zoneLayersRef = React.useRef([]);
  const zoneCenterMarkerRef = React.useRef(null);
  const userMarkerRef = React.useRef(null);
  const [mapReady, setMapReady] = React.useState(false);
  const [userPos, setUserPos] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [gpsError, setGpsError] = React.useState(false);
  const [zoneConfig, setZoneConfig] = React.useState(DEFAULT_ZONE_CONFIG);
  const [zoneStatus, setZoneStatus] = React.useState({ kind: "loading" });
  const [status, setStatus] = React.useState("Safe");
  const { t } = useLanguage();

  React.useEffect(() => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
    document.head.appendChild(link);

    const script = document.createElement("script");
    script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    script.onload = () => initMap();
    document.head.appendChild(script);

    const style = document.createElement("style");
    style.innerHTML = `
      @keyframes ping { 75%,100% { transform:scale(2.2); opacity:0; } }
      @keyframes pulse-slow { 0%,100% { opacity:0.5; } 50% { opacity:1; } }
      .leaflet-container { font-family: inherit; }
      .leaflet-control-attribution { display: none !important; }
    `;
    document.head.appendChild(style);

    const socket = io("http://localhost:4000");
    socket.on("ZONE_CONFIG_SYNC", (nextZone) => {
      const normalized = normalizeZoneConfig(nextZone);
      setZoneConfig(normalized);
      setZoneStatus({ kind: "synced", name: normalized.name });
      setLoading(false);
    });

    fetch("http://localhost:4000/api/zones/current")
      .then(async (response) => {
        if (!response.ok) {
          const body = await response.json().catch(() => ({}));
          throw new Error(body?.error || t("errorLoadSharedZones"));
        }
        return response.json();
      })
      .then((data) => {
        const normalized = normalizeZoneConfig(data.zoneConfig);
        setZoneConfig(normalized);
        setZoneStatus({ kind: "loaded", name: normalized.name });
      })
      .catch((error) => {
        setZoneStatus({ kind: "error", message: error?.message });
      });

    return () => {
      if (leafletMap.current) {
        leafletMap.current.remove();
        leafletMap.current = null;
      }
      socket.disconnect();
    };
  }, []);

  function initMap() {
    if (!mapRef.current || leafletMap.current) return;
    const L = window.L;

    const map = L.map(mapRef.current, {
      zoomControl: false,
      attributionControl: false,
    }).setView([18.9750, 72.8258], 14);

    L.tileLayer("https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png", {
      maxZoom: 19,
    }).addTo(map);

    leafletMap.current = map;

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude: lat, longitude: lng } = pos.coords;
          setUserPos({ lat, lng });
          setLoading(false);
        },
        () => {
          setGpsError(true);
          setLoading(false);
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    } else {
      setLoading(false);
    }

    setMapReady(true);
  }

  React.useEffect(() => {
    if (!leafletMap.current || !zoneConfig || !mapReady) return;

    const map = leafletMap.current;
    const L = window.L;

    zoneLayersRef.current.forEach((layer) => map.removeLayer(layer));
    zoneLayersRef.current = [];

    if (zoneCenterMarkerRef.current) {
      map.removeLayer(zoneCenterMarkerRef.current);
      zoneCenterMarkerRef.current = null;
    }

    const center = [zoneConfig.center.lat, zoneConfig.center.lng];
    const centerPoint = L.latLng(center[0], center[1]);

    const dangerPolygon = L.polygon(createGeodesicRing(centerPoint, zoneConfig.dangerRadiusM), {
      color: "#ef4444",
      fillColor: "#ef4444",
      fillOpacity: 0.07,
      weight: 2,
      dashArray: "6 5",
    }).addTo(map);

    const cautionPolygon = L.polygon(createGeodesicRing(centerPoint, zoneConfig.cautionRadiusM), {
      color: "#eab308",
      fillColor: "#eab308",
      fillOpacity: 0.10,
      weight: 2,
      dashArray: "6 5",
    }).addTo(map);

    const safePolygon = L.polygon(createGeodesicRing(centerPoint, zoneConfig.safeRadiusM), {
      color: "#22c55e",
      fillColor: "#22c55e",
      fillOpacity: 0.14,
      weight: 2.5,
    }).addTo(map);

    zoneLayersRef.current.push(dangerPolygon, cautionPolygon, safePolygon);

    const zoneIcon = L.divIcon({
      className: "",
      iconSize: [32, 32],
      iconAnchor: [16, 16],
      html: `
        <div style="width:32px;height:32px;display:flex;align-items:center;justify-content:center;position:relative;">
          <div style="position:absolute;inset:0;border-radius:50%;background:#8b5cf6;animation:ping 1.5s cubic-bezier(0,0,0.2,1) infinite;opacity:0.3;"></div>
          <div style="position:absolute;inset:2px;border-radius:50%;background:linear-gradient(135deg, #a78bfa 0%, #7c3aed 100%);opacity:0.5;animation:pulse 2s ease-in-out infinite;"></div>
          <div style="width:16px;height:16px;border-radius:50%;background:linear-gradient(135deg, #c4b5fd 0%, #8b5cf6 100%);border:3px solid white;box-shadow:0 0 12px #8b5cf666, inset 0 0 4px rgba(255,255,255,0.4);"></div>
        </div>
      `,
    });

    zoneCenterMarkerRef.current = L.marker(centerPoint, { icon: zoneIcon }).addTo(map);

    if (userMarkerRef.current) {
      map.removeLayer(userMarkerRef.current);
      userMarkerRef.current = null;
    }

    if (userPos) {
      const userIcon = L.divIcon({
        className: "",
        iconSize: [20, 20],
        iconAnchor: [10, 10],
        html: `
          <div style="position:relative;width:20px;height:20px;display:flex;align-items:center;justify-content:center;">
            <div style="position:absolute;inset:0;border-radius:50%;background:#38bdf8;animation:ping 1.5s cubic-bezier(0,0,0.2,1) infinite;opacity:0.4;"></div>
            <div style="width:14px;height:14px;border-radius:50%;background:#0ea5e9;border:2.5px solid white;box-shadow:0 0 8px #38bdf880;"></div>
          </div>
        `,
      });

      userMarkerRef.current = L.marker([userPos.lat, userPos.lng], { icon: userIcon }).addTo(map);
    }

    map.setView(centerPoint, 14);
    setStatus(getZoneStatus(userPos, zoneConfig));
  }, [zoneConfig, userPos, mapReady]);

  const statusMeta = {
    Safe: {
      color: "text-emerald-600",
      bg: "bg-emerald-50",
      border: "border-emerald-200",
      dot: "bg-emerald-500",
      label: t("safeZoneLabel"),
      sub: t("safeZoneSub"),
    },
    Caution: {
      color: "text-yellow-600",
      bg: "bg-yellow-50",
      border: "border-yellow-200",
      dot: "bg-yellow-500",
      label: t("cautionZoneLabel"),
      sub: t("cautionZoneSub"),
    },
    Danger: {
      color: "text-red-600",
      bg: "bg-red-50",
      border: "border-red-200",
      dot: "bg-red-500",
      label: t("dangerZoneLabel"),
      sub: t("dangerZoneSub"),
    },
  };

  const meta = statusMeta[status];

  const zoneDisplayName =
    zoneConfig?.name === DEFAULT_ZONE_CONFIG.name ? t("authorityControlledZone") : zoneConfig?.name;

  const handleFlyToCurrentLocation = () => {
    if (userPos && leafletMap.current) {
      leafletMap.current.flyTo([userPos.lat, userPos.lng], 15, {
        animate: true,
        duration: 1,
      });
    }
  };

  const zoneStatusText = (() => {
    if (!zoneStatus || zoneStatus.kind === "loading") return t("loadingSharedZones");
    if (zoneStatus.kind === "synced") {
      return t("authorityZoneSynced", { name: zoneStatus.name === DEFAULT_ZONE_CONFIG.name ? t("authorityControlledZone") : zoneStatus.name });
    }
    if (zoneStatus.kind === "loaded") {
      return t("authorityZoneLoaded", { name: zoneStatus.name === DEFAULT_ZONE_CONFIG.name ? t("authorityControlledZone") : zoneStatus.name });
    }
    if (zoneStatus.kind === "error") {
      return zoneStatus.message || t("sharedZonesUnavailable");
    }
    return t("sharedZonesUnavailable");
  })();

  return (
    <div className="flex flex-col h-screen bg-slate-50">
      <div className="px-5 pt-10 pb-3 bg-white border-b border-slate-100">
        <p className="text-[11px] font-semibold text-slate-400 tracking-widest uppercase mb-0.5">
          {t("touristSafety")}
        </p>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">{t("safetyMapTitle")}</h1>
      </div>

      <div className={`mx-4 mt-3 flex items-center gap-3 px-4 py-3 rounded-2xl border ${meta.bg} ${meta.border}`}>
        <div className="relative shrink-0 w-3 h-3">
          <div className={`absolute inset-0 rounded-full ${meta.dot} opacity-50 animate-ping`} />
          <div className={`w-3 h-3 rounded-full ${meta.dot}`} />
        </div>
        <div className="flex-1 min-w-0">
          <p className={`text-sm font-bold ${meta.color}`}>{meta.label}</p>
          <p className={`text-xs ${meta.color} opacity-70`}>{meta.sub}</p>
          <p className="text-[10px] font-semibold text-slate-500 mt-1">{zoneStatusText}</p>
        </div>
      </div>

      <div className="mx-4 mt-3 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs text-sky-800">
        <p className="font-bold">{t("authorityZone", { name: zoneDisplayName })}</p>
        <p className="mt-1 text-[11px] opacity-80">
          {t("authorityZoneRadii", {
            safe: zoneConfig.safeRadiusM,
            caution: zoneConfig.cautionRadiusM,
            danger: zoneConfig.dangerRadiusM,
          })}
        </p>
      </div>

      <div className="relative flex-1 mx-4 mt-3 mb-3 rounded-3xl overflow-hidden shadow-xl border border-slate-200">
        <div ref={mapRef} className="w-full h-full" />

        {/* Fly to Current Location Button */}
        <button
          onClick={handleFlyToCurrentLocation}
          disabled={!userPos}
          className="absolute top-4 right-4 z-[9999] bg-white hover:bg-slate-50 disabled:bg-slate-100 border border-slate-200 rounded-xl p-2.5 shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          title="Fly to current location"
        >
          <Navigation className="w-5 h-5 text-slate-700" />
        </button>

        {loading && (
          <div className="absolute inset-0 bg-slate-100 flex flex-col items-center justify-center gap-3 z-1000">
            <div className="w-10 h-10 rounded-full border-4 border-sky-500 border-t-transparent animate-spin" />
            <p className="text-sm font-semibold text-slate-500">{t("gettingLocation")}</p>
          </div>
        )}

        {gpsError && !loading && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-1000 bg-white border border-orange-200 rounded-2xl px-4 py-2.5 shadow-lg flex items-center gap-2 whitespace-nowrap">
            <span className="text-lg">📍</span>
            <p className="text-xs font-semibold text-orange-600">{t("gpsUnavailable")}</p>
          </div>
        )}
      </div>

      <div className="px-4 pb-32 grid grid-cols-3 gap-2">
        {[
          { color: "bg-emerald-500", lightBg: "bg-emerald-50", border: "border-emerald-200", textColor: "text-emerald-700", label: t("safeCard"), radius: t("radius250"), desc: t("allClear") },
          { color: "bg-yellow-500", lightBg: "bg-yellow-50", border: "border-yellow-200", textColor: "text-yellow-700", label: t("cautionCard"), radius: t("radius550"), desc: t("stayAlert") },
          { color: "bg-red-500", lightBg: "bg-red-50", border: "border-red-200", textColor: "text-red-700", label: t("dangerCard"), radius: t("radius900"), desc: t("moveAway") },
        ].map(({ color, lightBg, border, textColor, label, radius, desc }) => (
          <div key={label} className={`${lightBg} ${border} border rounded-2xl px-3 py-3 flex flex-col gap-1`}>
            <div className="flex items-center gap-1.5">
              <div className={`w-2.5 h-2.5 rounded-full ${color}`} />
              <span className={`text-xs font-bold ${textColor}`}>{label}</span>
            </div>
            <p className="text-[10px] font-bold text-slate-500">{radius}</p>
            <p className="text-[10px] text-slate-400">{desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}