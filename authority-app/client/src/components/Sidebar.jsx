import { Shield, Users, Map, Bell, LogOut, ChevronRight, Activity } from "lucide-react";
import { NavLink } from "react-router-dom";

export default function Sidebar() {
  return (
    <div className="w-72 min-h-screen bg-[#0a0f1e] text-slate-300 flex flex-col border-r border-slate-800/60">

      {/* Logo / Brand */}
      <div className="px-6 pt-8 pb-6 border-b border-slate-800/60">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20">
            <Shield className="w-5 h-5 text-red-500" strokeWidth={2.5} />
          </div>
          <div>
            <h1 className="font-bold text-white text-sm tracking-wide leading-tight">
              AUTHORITY CONTROL
            </h1>
            <p className="text-[10px] text-slate-500 tracking-widest uppercase mt-0.5">
              Safety Command Center
            </p>
          </div>
        </div>

        {/* Live status indicator */}
        <div className="mt-5 flex items-center gap-2 bg-slate-800/50 rounded-xl px-3 py-2.5 border border-slate-700/40">
          <div className="relative flex items-center justify-center">
            <div className="w-2 h-2 rounded-full bg-emerald-400" />
            <div className="absolute w-2 h-2 rounded-full bg-emerald-400 animate-ping opacity-60" />
          </div>
          <div className="flex-1">
            <p className="text-[11px] font-semibold text-emerald-400">System Operational</p>
            <p className="text-[10px] text-slate-500">All services running</p>
          </div>
          <Activity className="w-3.5 h-3.5 text-slate-500" />
        </div>
      </div>

      {/* Navigation */}
      <div className="flex-1 px-4 py-6">
        <p className="text-[10px] font-semibold text-slate-600 tracking-[0.15em] uppercase px-3 mb-3">
          Navigation
        </p>

        <nav className="space-y-1">
          <SidebarItem to="/" icon={Map} label="Dashboard" badge={null} end />
          <SidebarItem to="/tourists" icon={Users} label="Tourists" badge="128" />
          <SidebarItem to="/incidents" icon={Bell} label="Incidents" badge="3" badgeAlert />
        </nav>
      </div>

      {/* Footer */}
      <div className="px-4 pb-6 border-t border-slate-800/60 pt-4">
        <div className="flex items-center gap-3 px-3 py-3 rounded-xl mb-3 bg-slate-800/30">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-slate-600 to-slate-700 flex items-center justify-center text-xs font-bold text-white">
            AD
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-slate-200 truncate">Admin Officer</p>
            <p className="text-[10px] text-slate-500 truncate">admin@safetygov.in</p>
          </div>
        </div>

        <button className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl
                          text-slate-500 hover:text-red-400 hover:bg-red-500/5
                          border border-transparent hover:border-red-500/10
                          transition-all duration-200 group text-sm">
          <LogOut className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          <span className="font-medium">Sign Out</span>
        </button>
      </div>

    </div>
  );
}

function SidebarItem({ to, icon: Icon, label, badge, badgeAlert, end }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        `relative flex items-center gap-3 px-3 py-3 rounded-xl cursor-pointer
         transition-all duration-200 group
         ${isActive
           ? "bg-gradient-to-r from-sky-600/20 to-sky-500/5 text-sky-400 border border-sky-500/20"
           : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent"
         }`
      }
    >
      {({ isActive }) => (
        <>
          {/* Active left bar */}
          {isActive && (
            <div className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-full bg-sky-400" />
          )}

          {/* Icon */}
          <div className={`flex items-center justify-center w-8 h-8 rounded-lg transition-all duration-200
                          ${isActive
                            ? "bg-sky-500/15 text-sky-400"
                            : "text-slate-500 group-hover:text-slate-300 group-hover:bg-slate-700/60"
                          }`}>
            <Icon className="w-4 h-4" strokeWidth={isActive ? 2.5 : 2} />
          </div>

          {/* Label */}
          <span className={`flex-1 text-sm font-medium transition-colors duration-200
                          ${isActive ? "text-sky-300" : ""}`}>
            {label}
          </span>

          {/* Badge */}
          {badge && (
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full
                            ${badgeAlert
                              ? "bg-red-500/15 text-red-400 border border-red-500/20"
                              : "bg-slate-700/80 text-slate-400 border border-slate-600/40"
                            }`}>
              {badge}
            </span>
          )}

          {/* Arrow on hover */}
          {!badge && (
            <ChevronRight className={`w-3.5 h-3.5 transition-all duration-200
                                    ${isActive
                                      ? "text-sky-500 opacity-100"
                                      : "text-slate-600 opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5"
                                    }`} />
          )}
        </>
      )}
    </NavLink>
  );
}