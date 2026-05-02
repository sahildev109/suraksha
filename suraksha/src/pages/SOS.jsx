import { io } from "socket.io-client";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "../i18n/LanguageContext";
import { Siren, ShieldAlert } from "lucide-react";
import { getSession } from "../utils/session";
import NotificationToast from "../components/NotificationToast";

export default function SOS() {
  const socketRef = useRef(null);
  const { t } = useLanguage();
  const [notification, setNotification] = useState(null);

  useEffect(() => {
    socketRef.current = io();
  }, []);

  useEffect(() => {
    if (!socketRef.current) return;

    socketRef.current.on("SOS_ACKNOWLEDGED", (data) => {
      setNotification({
        type: "success",
        title: "Help is on the way! 🚨",
        message: data.message || "Emergency services have been dispatched to your location.",
      });
      console.log("SOS Acknowledged:", data);
    });

    return () => {
      socketRef.current?.off("SOS_ACKNOWLEDGED");
    };
  }, []);

  const triggerSOS = () => {
    navigator.geolocation.getCurrentPosition((pos) => {
      const session = getSession();
      window.localStorage.setItem("suraksha_active_sos", "true");
      
      const sosData = {
        id: session?.profileId || `TOURIST_${Date.now()}`,
        name: session?.fullName || "Tourist User",
        phone: session?.phone || undefined,
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
        time: new Date().toISOString(),
        isEmergency: true,
      };

      socketRef.current.emit("SOS_TRIGGERED", sosData);
    });
  };

  return (
    <div className="px-5 pt-7 pb-10">
      <NotificationToast 
        notification={notification} 
        onClose={() => setNotification(null)}
      />
      <div className="rounded-3xl border border-red-200 bg-linear-to-b from-red-50 to-white p-5 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-10 w-10 items-center justify-center rounded-2xl bg-red-600/10">
            <ShieldAlert className="h-5 w-5 text-red-700" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-black uppercase tracking-[0.22em] text-red-500">{t("emergency")}</p>
            <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-900">{t("sosTitle")}</h1>
            <p className="mt-2 text-sm leading-6 text-slate-600">{t("sosWarning")}</p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-center">
          <button
            onClick={triggerSOS}
            className="relative grid h-44 w-44 place-items-center rounded-full bg-linear-to-br from-red-500 to-red-700 text-white shadow-2xl shadow-red-500/30 transition active:scale-[0.97]"
            aria-label={t("triggerSos")}
          >
            <div className="absolute inset-0 rounded-full bg-red-500/20 animate-ping" />
            <div className="absolute inset-0 rounded-full ring-8 ring-red-500/10" />
            <div className="relative flex flex-col items-center">
              <Siren className="h-8 w-8" strokeWidth={2.5} />
              <span className="mt-2 text-xl font-black tracking-wide">SOS</span>
              <span className="mt-1 text-[11px] font-bold uppercase tracking-[0.24em] text-red-100/90">{t("tapOnce")}</span>
            </div>
          </button>
        </div>

        <p className="mt-6 text-center text-xs text-slate-500">
          {t("sosFooter")}
        </p>
      </div>
    </div>
  );
}
