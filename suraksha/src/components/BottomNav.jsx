import { NavLink } from "react-router-dom";
import '../index.css';  
import {
  Home,
  MapPin,
  Siren,
  Bell,
  User
} from "lucide-react";
import { useLanguage } from "../i18n/LanguageContext";

export default function BottomNav() {
  const { t } = useLanguage();

  return (
    <>
      {/* Backdrop blur for floating effect */}
      <div className="fixed bottom-0 left-0 right-0 h-24 bg-linear-to-t from-white via-white/50 to-transparent pointer-events-none" />
      
      {/* Main Navigation */}
      <nav className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[92%] max-w-md z-50">
        <div className="relative bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-slate-200/50 px-3 py-4">
          {/* Tabs Container */}
          <div className="flex justify-between items-center relative">
            
            <Tab to="/app" icon={Home} label={t("navHome")} end/>

            <Tab to="/app/map" icon={MapPin} label={t("navMap")} />

            {/* SOS Button - Elevated */}
            <div className="relative -mt-8">
              <NavLink
                to="/app/sos"
                className="flex flex-col items-center group"
              >
                {/* Pulse animation ring */}
                <div className="absolute inset-0 rounded-full bg-red-500 animate-ping opacity-20" />
                
                {/* Main SOS button */}
                <div className="relative flex items-center justify-center w-16 h-16 rounded-full 
                              bg-linear-to-br from-red-500 to-red-600 
                              text-white shadow-2xl shadow-red-500/50
                              border-4 border-white
                              group-active:scale-95 transition-transform duration-150
                              group-hover:shadow-red-500/60">
                  <Siren className="w-7 h-7" strokeWidth={2.5} />
                </div>
                
                {/* Label */}
                <span className="text-[10px] font-bold text-red-600 mt-1.5 tracking-wide">
                  {t("navSos")}
                </span>
              </NavLink>
            </div>

            <Tab to="/app/alerts" icon={Bell} label={t("navAlerts")} />

            <Tab to="/app/account" icon={User} label={t("navAccount")} />
          </div>
        </div>
      </nav>
    </>
  );
}

function Tab({ to, icon: Icon, label,end }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        `flex flex-col items-center gap-1 px-3 py-2 rounded-2xl transition-all duration-200 group
         ${isActive 
           ? "text-sky-600" 
           : "text-slate-400 active:scale-95"
         }`
      }
    >
      {({ isActive }) => (
        <>
          {/* Icon with background */}
          <div className={`relative transition-all duration-200
                         ${isActive 
                           ? "scale-100" 
                           : "group-hover:scale-105"
                         }`}>
            {/* Active indicator background */}
            {isActive && (
              <div className="absolute inset-0 -m-2 bg-sky-100 rounded-xl" />
            )}
            
            {/* Icon */}
            <Icon 
              className={`relative w-6 h-6 transition-all duration-200
                         ${isActive ? "stroke-[2.5]" : "stroke-2"}`}
            />
          </div>
          
          {/* Label */}
          <span className={`text-[10px] font-medium tracking-wide transition-all duration-200
                          ${isActive 
                            ? "font-semibold" 
                            : "group-hover:text-slate-600"
                          }`}>
            {label}
          </span>
          
          {/* Active dot indicator */}
          {isActive && (
            <div className="absolute -bottom-1 w-1 h-1 rounded-full bg-sky-600" />
          )}
        </>
      )}
    </NavLink>
  );

  
}

