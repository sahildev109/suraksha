import { MapPin, Navigation, Layers, ZoomIn, ZoomOut, RefreshCw, Users, Siren } from "lucide-react";
import React from "react";

const STATUS_COLOR = {
  SOS:     { pin: "#ef4444", ring: "#fca5a5", bg: "bg-red-500/15",     text: "text-red-400",     border: "border-red-500/25"     },
  Caution: { pin: "#eab308", ring: "#fde68a", bg: "bg-yellow-500/15",  text: "text-yellow-400",  border: "border-yellow-500/25"  },
  Safe:    { pin: "#10b981", ring: "#6ee7b7", bg: "bg-emerald-500/15", text: "text-emerald-400", border: "border-emerald-500/25" },
};

export default function MapSection({ liveSOS, tourists = [], zoneConfig, onZoneCenterPick }) {
  const mapRef = React.useRef(null);
  const leafletMap = React.useRef(null);
  const markersRef = React.useRef([]);
  const touristMarkersRef = React.useRef([]);
  const userMarkerRef = React.useRef(null);
  const liveSosMarkerRef = React.useRef(null);
  const zoneCirclesRef = React.useRef([]);
  const zoneCenterMarkerRef = React.useRef(null);
  const [userPos, setUserPos] = React.useState(null);
  const [selected, setSelected] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [mapStyle, setMapStyle] = React.useState("dark");
  const [mapReady, setMapReady] = React.useState(false);

  const normalizedTourists = React.useMemo(() => {
    return (Array.isArray(tourists) ? tourists : []).map((tourist) => {
      const status = tourist?.status === "SOS" || tourist?.zone === "Critical"
        ? "SOS"
        : tourist?.status === "Caution" || tourist?.zone === "Caution"
          ? "Caution"
          : "Safe";

      const name = String(tourist?.name || "Unknown Tourist");
      const initials = String(tourist?.initials || name.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]).join("") || "?");

      return {
        touristId: String(tourist?.touristId || tourist?.id || name),
        name,
        status,
        zone: String(tourist?.zone || status),
        location: String(tourist?.location || "Unknown location"),
        lastActive: String(tourist?.lastActive || "Just now"),
        lat: Number(tourist?.lat),
        lng: Number(tourist?.lng),
        initials,
        flag: String(tourist?.flag || ""),
      };
    }).filter((tourist) => Number.isFinite(tourist.lat) && Number.isFinite(tourist.lng));
  }, [tourists]);

  function getNormalizedZoneCenter(config) {
    const lat = Number(config?.center?.lat);
    const lng = Number(config?.center?.lng);

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return null;
    }

    return [Number(lat.toFixed(6)), Number(lng.toFixed(6))];
  }

  function toLatLng(L, point) {
    if (!Array.isArray(point) || point.length !== 2) {
      return null;
    }

    const lat = Number(point[0]);
    const lng = Number(point[1]);

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return null;
    }

    return L.latLng(lat, lng);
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

  function getNormalizedPoint(point) {
    const lat = Number(point?.lat);
    const lng = Number(point?.lng);

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return null;
    }

    return [Number(lat.toFixed(6)), Number(lng.toFixed(6))];
  }

  function getTouristTooltipHtml(tourist) {
    const statusColor = STATUS_COLOR[tourist.status] || STATUS_COLOR.Safe;
    return `
      <div style="min-width:180px;padding:8px 10px;color:#e2e8f0;font-family:Inter,ui-sans-serif,system-ui,sans-serif;">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
          <div style="width:10px;height:10px;border-radius:999px;background:${statusColor.pin};box-shadow:0 0 0 6px ${statusColor.pin}22;"></div>
          <div style="font-size:12px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;">${tourist.status}</div>
        </div>
        <div style="font-size:14px;font-weight:800;color:white;line-height:1.2;">${tourist.name}</div>
        <div style="margin-top:4px;font-size:11px;color:#cbd5e1;">ID: ${tourist.touristId}</div>
        <div style="margin-top:4px;font-size:11px;color:#cbd5e1;">Zone: ${tourist.zone}</div>
        <div style="margin-top:4px;font-size:11px;color:#cbd5e1;">Location: ${tourist.location}</div>
        <div style="margin-top:4px;font-size:11px;color:#cbd5e1;">Last active: ${tourist.lastActive}</div>
      </div>
    `;
  }

  function makeTouristIcon(L, color, pulse = false) {
    return L.divIcon({
      className: "",
      iconSize: [36, 36],
      iconAnchor: [18, 18],
      html: `
        <div style="position:relative;width:36px;height:36px;display:flex;align-items:center;justify-content:center;">
          ${pulse ? `<div style="position:absolute;inset:0;border-radius:50%;background:${color};animation:ping 1.2s cubic-bezier(0,0,0.2,1) infinite;opacity:0.35;"></div>` : ""}
          <div style="width:22px;height:22px;border-radius:50%;background:${color};border:3px solid white;box-shadow:0 2px 8px ${color}88;"></div>
        </div>
      `,
    });
  }

  React.useEffect(() => {
    if (!leafletMap.current || !mapReady) return;

    const map = leafletMap.current;
    const L = window.L;

    touristMarkersRef.current.forEach((marker) => map.removeLayer(marker));
    touristMarkersRef.current = [];

    normalizedTourists.forEach((tourist) => {
      const cfg = STATUS_COLOR[tourist.status] || STATUS_COLOR.Safe;
      const marker = L.marker([tourist.lat, tourist.lng], {
        icon: makeTouristIcon(L, cfg.pin, tourist.status === "SOS"),
      }).addTo(map);

      marker.bindTooltip(getTouristTooltipHtml(tourist), {
        direction: "top",
        sticky: true,
        opacity: 1,
        className: "tourist-tooltip",
      });

      marker.on("mouseover", () => marker.openTooltip());
      marker.on("mouseout", () => marker.closeTooltip());
      marker.on("click", () => setSelected(tourist));

      touristMarkersRef.current.push(marker);
    });
  }, [normalizedTourists, mapReady]);

  React.useEffect(() => {
    if (!liveSOS || !leafletMap.current) return;

    const L = window.L;
    const location = getNormalizedPoint(liveSOS);
    const liveSosId = String(liveSOS?.touristId || liveSOS?.id || "");
    const touristMatch = normalizedTourists.find((tourist) => String(tourist.touristId) === liveSosId);

    if (!location) {
      return;
    }

    if (touristMatch) {
      leafletMap.current.flyTo([touristMatch.lat, touristMatch.lng], 15);
      return;
    }

    if (liveSosMarkerRef.current) {
      leafletMap.current.removeLayer(liveSosMarkerRef.current);
      liveSosMarkerRef.current = null;
    }

    const sosIcon = L.divIcon({
      className: "",
      iconSize: [36, 36],
      iconAnchor: [18, 18],
      html: `
        <div style="position:relative;width:36px;height:36px;">
          <div style="position:absolute;inset:0;border-radius:50%;background:#ef4444;animation:ping 1.2s infinite;opacity:0.4;"></div>
          <div style="width:20px;height:20px;border-radius:50%;background:#ef4444;border:3px solid white;"></div>
        </div>
      `,
    });

    const liveSosPoint = toLatLng(L, location);
    if (!liveSosPoint) {
      return;
    }

    liveSosMarkerRef.current = L.marker(liveSosPoint, { icon: sosIcon }).addTo(leafletMap.current);

    leafletMap.current.flyTo(liveSosPoint, 15);

  }, [liveSOS]);

  const TILES = {
    dark:  { url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",  attr: "© CartoDB" },
    light: { url: "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", attr: "© CartoDB" },
    sat:   { url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", attr: "© Esri" },
  };

  // Load Leaflet dynamically
  React.useEffect(() => {
    const link = document.createElement("link");
    link.rel  = "stylesheet";
    link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
    document.head.appendChild(link);

    const script = document.createElement("script");
    script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    script.onload = () => { setLoading(false); initMap(); };
    document.head.appendChild(script);

    return () => { document.head.removeChild(link); document.head.removeChild(script); };
  }, []);

  React.useEffect(() => {
    if (!leafletMap.current || !zoneConfig || !mapReady) return;

    const map = leafletMap.current;
    const L = window.L;

    zoneCirclesRef.current.forEach(circle => map.removeLayer(circle));
    zoneCirclesRef.current = [];

    if (zoneCenterMarkerRef.current) {
      map.removeLayer(zoneCenterMarkerRef.current);
      zoneCenterMarkerRef.current = null;
    }

    const center = getNormalizedZoneCenter(zoneConfig);
    if (!center) return;

    const centerPoint = toLatLng(L, center);
    if (!centerPoint) return;

    const safeRadius = Number(zoneConfig.safeRadiusM);
    const cautionRadius = Number(zoneConfig.cautionRadiusM);
    const dangerRadius = Number(zoneConfig.dangerRadiusM);

    if (![safeRadius, cautionRadius, dangerRadius].every(Number.isFinite)) return;

    const dangerPolygon = L.polygon(createGeodesicRing(centerPoint, dangerRadius), {
      color: "#ef4444",
      fillColor: "#ef4444",
      fillOpacity: 0.07,
      weight: 2,
      dashArray: "6 5",
    }).addTo(map);
    zoneCirclesRef.current.push(dangerPolygon);

    const cautionPolygon = L.polygon(createGeodesicRing(centerPoint, cautionRadius), {
      color: "#eab308",
      fillColor: "#eab308",
      fillOpacity: 0.10,
      weight: 2,
      dashArray: "6 5",
    }).addTo(map);
    zoneCirclesRef.current.push(cautionPolygon);

    const safePolygon = L.polygon(createGeodesicRing(centerPoint, safeRadius), {
      color: "#22c55e",
      fillColor: "#22c55e",
      fillOpacity: 0.14,
      weight: 2.5,
    }).addTo(map);
    zoneCirclesRef.current.push(safePolygon);

    const zoneCenterIcon = L.divIcon({
      className: "",
      iconSize: [32, 32],
      iconAnchor: [16, 16],
      html: `
        <div style="position:relative;width:32px;height:32px;display:flex;align-items:center;justify-content:center;">
          <div style="position:absolute;inset:0;border-radius:50%;background:#8b5cf6;animation:ping 1.4s cubic-bezier(0,0,0.2,1) infinite;opacity:0.3;"></div>
          <div style="position:absolute;inset:2px;border-radius:50%;background:linear-gradient(135deg, #a78bfa 0%, #7c3aed 100%);opacity:0.5;animation:pulse 2s ease-in-out infinite;"></div>
          <div style="width:16px;height:16px;border-radius:50%;background:linear-gradient(135deg, #c4b5fd 0%, #8b5cf6 100%);border:3px solid white;box-shadow:0 0 12px #8b5cf666, inset 0 0 4px rgba(255,255,255,0.4);"></div>
        </div>
      `,
    });

    zoneCenterMarkerRef.current = L.marker(centerPoint, { icon: zoneCenterIcon }).addTo(map);

    map.setView(centerPoint, map.getZoom() || 14);
  }, [zoneConfig, userPos, mapReady]);

  React.useEffect(() => {
    if (!leafletMap.current || !onZoneCenterPick || !mapReady) return;

    const map = leafletMap.current;
    const handleClick = (event) => {
      onZoneCenterPick({ lat: event.latlng.lat, lng: event.latlng.lng });
    };

    map.on("click", handleClick);

    return () => {
      map.off("click", handleClick);
    };
  }, [onZoneCenterPick, mapReady]);

  function initMap() {
    if (!mapRef.current || leafletMap.current) return;
    const L = window.L;

    const map = L.map(mapRef.current, { zoomControl: false, attributionControl: false })
                 .setView([18.9750, 72.8258], 12);

    L.tileLayer(TILES.dark.url, { attribution: TILES.dark.attr, maxZoom: 19 }).addTo(map);
    leafletMap.current = map;

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          setUserPos({ lat: latitude, lng: longitude });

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

          if (userMarkerRef.current) {
            map.removeLayer(userMarkerRef.current);
          }
          userMarkerRef.current = L.marker([latitude, longitude], { icon: userIcon }).addTo(map);
        },
        () => {},
        { enableHighAccuracy: true }
      );
    }

    // Inject ping keyframes
    const style = document.createElement("style");
    style.innerHTML = `@keyframes ping{75%,100%{transform:scale(2);opacity:0}}`;
    document.head.appendChild(style);

    setMapReady(true);
  }

  // Swap tile layer on style change
  React.useEffect(() => {
    if (!leafletMap.current || loading) return;
    const L = window.L;
    leafletMap.current.eachLayer((l) => {
      if (l instanceof L.TileLayer) leafletMap.current.removeLayer(l);
    });
    L.tileLayer(TILES[mapStyle].url, { attribution: TILES[mapStyle].attr, maxZoom: 19 })
     .addTo(leafletMap.current);
  }, [mapStyle]);

  const flyTo = (lat, lng) => {
    leafletMap.current?.flyTo([lat, lng], 15, { animate: true, duration: 1 });
  };

  const flyToUser = () => {
    if (userPos) flyTo(userPos.lat, userPos.lng);
  };

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1200);
  };

  const sos   = normalizedTourists.filter(t => t.status === "SOS").length;
  const safe  = normalizedTourists.filter(t => t.status === "Safe").length;
  const caut  = normalizedTourists.filter(t => t.status === "Caution").length;

  return (
    <div className="bg-[#0a0f1e] border border-slate-800/60 rounded-2xl overflow-hidden">

      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-800/60 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-sky-500/10 border border-sky-500/20">
            <MapPin className="w-4 h-4 text-sky-400" strokeWidth={2.5} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white tracking-wide">Live Tourist Locations</h3>
            <p className="text-[10px] text-slate-500">{normalizedTourists.length} tourists tracked · real-time GPS</p>
          </div>
        </div>

        {/* Stats pills */}
        <div className="flex items-center gap-2">
          <Pill color="red"    label={`${sos} SOS`} pulse />
          <Pill color="yellow" label={`${caut} Caution`} />
          <Pill color="green"  label={`${safe} Safe`} />
        </div>
      </div>

      {/* Map Container */}
      <div className="relative">
        <div ref={mapRef} className="w-full h-105" />

        {/* Loading overlay */}
        {loading && (
          <div className="absolute inset-0 bg-[#0a0f1e] flex items-center justify-center z-1000">
            <div className="text-center space-y-3">
              <div className="w-8 h-8 border-2 border-sky-500 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs text-slate-500">Loading map...</p>
            </div>
          </div>
        )}

        {/* Map Controls — top right */}
        <div className="absolute top-3 right-3 z-999 flex flex-col gap-2">
          {/* Zoom */}
          <div className="flex flex-col rounded-xl overflow-hidden border border-slate-700/60 shadow-xl">
            <MapBtn onClick={() => leafletMap.current?.zoomIn()}><ZoomIn className="w-4 h-4" /></MapBtn>
            <div className="h-px bg-slate-700/60" />
            <MapBtn onClick={() => leafletMap.current?.zoomOut()}><ZoomOut className="w-4 h-4" /></MapBtn>
          </div>

          {/* Locate me */}
          <MapBtn onClick={flyToUser} title="My location">
            <Navigation className="w-4 h-4 text-sky-400" />
          </MapBtn>

          {/* Refresh */}
          <MapBtn onClick={handleRefresh}>
            <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin text-sky-400" : "text-slate-400"}`} />
          </MapBtn>

          {/* Layer switcher */}
          <div className="relative group">
            <MapBtn><Layers className="w-4 h-4 text-slate-400" /></MapBtn>
            <div className="absolute right-full mr-2 top-0 hidden group-hover:flex flex-col
                            bg-[#0a0f1e] border border-slate-700/60 rounded-xl overflow-hidden shadow-xl">
              {["dark","light","sat"].map((s) => (
                <button key={s} onClick={() => setMapStyle(s)}
                  className={`px-4 py-2 text-[11px] font-semibold whitespace-nowrap transition-colors
                              ${mapStyle === s ? "text-sky-400 bg-sky-500/10" : "text-slate-400 hover:text-slate-200 hover:bg-slate-800"}`}>
                  {s === "dark" ? "🌑 Dark" : s === "light" ? "☀️ Light" : "🛰 Satellite"}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Legend — bottom left */}
        <div className="absolute bottom-3 left-3 z-999 bg-[#0a0f1e]/90 backdrop-blur-sm
                        border border-slate-700/60 rounded-xl px-3 py-2.5 space-y-1.5">
          {[
            ["#ef4444","SOS"],
            ["#eab308","Caution"],
            ["#10b981","Safe"],
            ["#0ea5e9","You"],
            ["#22c55e",`Safe Zone (${zoneConfig?.safeRadiusM ?? 250}m)`],
            ["#eab308",`Caution Zone (${zoneConfig?.cautionRadiusM ?? 550}m)`],
            ["#ef4444",`Danger Zone (${zoneConfig?.dangerRadiusM ?? 900}m)`]
          ].map(([c,l]) => (
            <div key={l} className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full shrink-0" style={{ background: c }} />
              <span className="text-[10px] text-slate-400 font-medium">{l}</span>
            </div>
          ))}
        </div>

        {/* Tourist popup — bottom right */}
        {selected && (
          <div className="absolute bottom-3 right-3 z-999 w-56
                          bg-[#0a0f1e]/95 backdrop-blur-sm border border-slate-700/60
                          rounded-2xl overflow-hidden shadow-2xl">
            <div className={`h-0.5 ${selected.status === "SOS" ? "bg-red-500" : selected.status === "Caution" ? "bg-yellow-500" : "bg-emerald-500"}`} />
            <div className="p-3 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-bold text-slate-300">
                    {selected.initials}
                    <span className="absolute text-[10px] translate-x-3 translate-y-2">{selected.flag}</span>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-white">{selected.name}</p>
                    <span className={`text-[10px] font-semibold ${STATUS_COLOR[selected.status].text}`}>
                      {selected.status}
                    </span>
                  </div>
                </div>
                <button onClick={() => setSelected(null)}
                  className="text-slate-600 hover:text-slate-300 text-lg leading-none">×</button>
              </div>
              <button
                onClick={() => flyTo(selected.lat, selected.lng)}
                className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg
                           bg-sky-500/15 border border-sky-500/25 text-sky-400
                           text-[11px] font-semibold hover:bg-sky-500/25 transition-colors">
                <Navigation className="w-3 h-3" /> Fly to location
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Tourist list strip */}
      <div className="border-t border-slate-800/60 px-4 py-3 flex gap-2 overflow-x-auto">
        {normalizedTourists.map((t) => {
          const cfg = STATUS_COLOR[t.status];
          return (
            <button
              key={t.touristId}
              onClick={() => { flyTo(t.lat, t.lng); setSelected(t); }}
              className={`shrink-0 flex items-center gap-2 px-3 py-2 rounded-xl border
                          transition-all duration-200 ${cfg.bg} ${cfg.border}
                          hover:scale-105 active:scale-95`}
            >
              <div className="relative w-2 h-2">
                {t.status === "SOS" && <div className={`absolute inset-0 rounded-full ${cfg.text.replace("text","bg")} animate-ping opacity-60`} />}
                <div className={`w-2 h-2 rounded-full`} style={{ background: STATUS_COLOR[t.status].pin }} />
              </div>
              <span className={`text-[11px] font-bold ${cfg.text}`}>{t.name.split(" ")[0]}</span>
            </button>
          );
        })}
      </div>

    </div>
  );
}

function Pill({ color, label, pulse }) {
  const colors = {
    red:    "bg-red-500/15 text-red-400 border-red-500/25",
    yellow: "bg-yellow-500/15 text-yellow-400 border-yellow-500/25",
    green:  "bg-emerald-500/15 text-emerald-400 border-emerald-500/25",
  };
  const dots = { red: "bg-red-500", yellow: "bg-yellow-500", green: "bg-emerald-500" };
  return (
    <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold ${colors[color]}`}>
      <div className="relative w-1.5 h-1.5">
        {pulse && <div className={`absolute inset-0 rounded-full ${dots[color]} animate-ping opacity-60`} />}
        <div className={`w-1.5 h-1.5 rounded-full ${dots[color]}`} />
      </div>
      {label}
    </div>
  );
}

function MapBtn({ onClick, children, title }) {
  return (
    <button onClick={onClick} title={title}
      className="w-9 h-9 flex items-center justify-center
                 bg-[#0a0f1e]/90 backdrop-blur-sm text-slate-400
                 hover:text-white hover:bg-slate-800 transition-all duration-200">
      {children}
    </button>
  );
}