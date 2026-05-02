import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import { io } from "socket.io-client";
import BottomNav from "../components/BottomNav";
import BroadcastOverlay from "../components/BroadcastOverlay";
import LanguageSelector from "../components/LanguageSelector";
import { getSession } from "../utils/session";

function createToneScheduler() {
  let audioContext = null;
  const pendingTimers = [];
  let loopIntervalId = null;

  const ensureContext = async () => {
    if (!audioContext) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      audioContext = new AudioContextClass();
    }

    if (audioContext.state === "suspended") {
      try {
        await audioContext.resume();
      } catch {
        return audioContext;
      }
    }

    return audioContext;
  };

  const clear = () => {
    pendingTimers.splice(0).forEach((timerId) => window.clearTimeout(timerId));
    if (loopIntervalId) {
      window.clearInterval(loopIntervalId);
      loopIntervalId = null;
    }
  };

  const beep = async (frequency, durationMs, startDelayMs = 0, gainValue = 0.15) => {
    const context = await ensureContext();
    if (!context) return;

    const timerId = window.setTimeout(() => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();

      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      gain.gain.value = 0.0001;

      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();

      const currentTime = context.currentTime;
      gain.gain.exponentialRampToValueAtTime(gainValue, currentTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, currentTime + durationMs / 1000);
      oscillator.stop(currentTime + durationMs / 1000 + 0.05);
    }, startDelayMs);

    pendingTimers.push(timerId);
  };

  const schedulePattern = async (level) => {
    const pattern = {
      green: { frequency: 720, count: 1, gap: 260, duration: 130, gain: 0.08 },
      yellow: { frequency: 890, count: 3, gap: 170, duration: 150, gain: 0.16 },
      red: { frequency: 1080, count: 5, gap: 130, duration: 170, gain: 0.22 },
    }[level] || { frequency: 720, count: 1, gap: 260, duration: 130, gain: 0.08 };

    for (let index = 0; index < pattern.count; index += 1) {
      await beep(pattern.frequency, pattern.duration, index * pattern.gap, pattern.gain);
    }

    return pattern.count * pattern.gap + pattern.duration;
  };

  const startLoop = async (level) => {
    clear();
    const normalizedLevel = String(level || "green").toLowerCase();
    const cycleMs = await schedulePattern(normalizedLevel);

    if (normalizedLevel === "yellow" || normalizedLevel === "red") {
      loopIntervalId = window.setInterval(() => {
        schedulePattern(normalizedLevel);
      }, Math.max(cycleMs + 180, 700));
    }
  };

  const destroy = () => {
    clear();
    if (audioContext) {
      audioContext.close().catch(() => {});
      audioContext = null;
    }
  };

  return { ensureContext, startLoop, clear, destroy };
}

export default function TouristLayout() {
  const session = getSession();
  const [broadcast, setBroadcast] = React.useState(null);
  const [broadcastVersion, setBroadcastVersion] = React.useState(0);
  const audioSchedulerRef = React.useRef(null);
  const socketRef = React.useRef(null);
  const watchIdRef = React.useRef(null);
  const lastCoordsRef = React.useRef(null);

  const touristId = session?.profileId || "demo-tourist-1";
  const touristName = session?.fullName || "Tourist User";
  const touristPhone = session?.phone || "";

  const emitLocationUpdate = React.useCallback((coords) => {
    if (!socketRef.current || !coords) return;

    const lat = Number(coords.latitude ?? coords.lat);
    const lng = Number(coords.longitude ?? coords.lng);

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return;
    }

    const isEmergency = window.localStorage.getItem("suraksha_active_sos") === "true";

    socketRef.current.emit("TOURIST_LOCATION_UPDATE", {
      touristId,
      name: touristName,
      phone: touristPhone,
      lat,
      lng,
      initials: touristName
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0])
        .join("")
        .toUpperCase(),
      flag: session?.countryFlag || "",
      isEmergency,
      updatedAt: new Date().toISOString(),
    });
  }, [session?.countryFlag, touristId, touristName, touristPhone]);

  React.useEffect(() => {
    audioSchedulerRef.current = createToneScheduler();

    const unlock = () => {
      audioSchedulerRef.current?.ensureContext();
    };

    document.addEventListener("pointerdown", unlock, { passive: true });
    document.addEventListener("keydown", unlock);

    const socket = io("http://localhost:4000");
    socketRef.current = socket;

    socket.on("AUTHORITY_BROADCAST", (payload) => {
      setBroadcast(payload);
      setBroadcastVersion((value) => value + 1);
      audioSchedulerRef.current?.startLoop(String(payload?.level || "green").toLowerCase()).catch(() => {});
    });

    const pushLocation = () => {
      if (!navigator.geolocation) return;

      navigator.geolocation.getCurrentPosition(
        (position) => {
          lastCoordsRef.current = position.coords;
          emitLocationUpdate(position.coords);
        },
        () => {},
        { enableHighAccuracy: true, maximumAge: 10000, timeout: 8000 },
      );
    };

    pushLocation();

    if (navigator.geolocation?.watchPosition) {
      watchIdRef.current = navigator.geolocation.watchPosition(
        (position) => {
          lastCoordsRef.current = position.coords;
          emitLocationUpdate(position.coords);
        },
        () => {},
        { enableHighAccuracy: true, maximumAge: 10000, timeout: 8000 },
      );
    }

    const refreshTimer = window.setInterval(() => {
      if (lastCoordsRef.current) {
        emitLocationUpdate(lastCoordsRef.current);
      } else {
        pushLocation();
      }
    }, 12000);

    return () => {
      document.removeEventListener("pointerdown", unlock);
      document.removeEventListener("keydown", unlock);
      if (watchIdRef.current !== null && navigator.geolocation?.clearWatch) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      window.clearInterval(refreshTimer);
      socket.disconnect();
      audioSchedulerRef.current?.destroy();
    };
  }, [emitLocationUpdate]);

  const clearBroadcast = React.useCallback(() => {
    setBroadcast(null);
    audioSchedulerRef.current?.clear();
  }, []);

  if (!session) {
    return <Navigate to="/register" replace />;
  }

  return (
    <div className="min-h-screen pb-24 tap-highlight-none bg-linear-to-b from-slate-50 via-white to-sky-50">
      <div className="fixed right-4 top-4 z-50">
        <div className="rounded-full bg-white/70 backdrop-blur-xl shadow-sm border border-slate-200/60">
          <LanguageSelector compact className="border-0 bg-transparent shadow-none" />
        </div>
      </div>
      <BroadcastOverlay key={broadcastVersion} broadcast={broadcast} onDismiss={clearBroadcast} />
      <div className="mx-auto w-full max-w-md">
        <Outlet />
      </div>
      <BottomNav />
    </div>
  );
}