import { ShieldCheck, MapPin, Brain, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { isLoggedIn } from "../utils/session";
import LanguageSelector from "../components/LanguageSelector";
import { useLanguage } from "../i18n/LanguageContext";

export default function LandingPage() {
  const navigate=useNavigate();
  const loggedIn = isLoggedIn();
  const { t } = useLanguage();
  return (
    <div className="min-h-screen bg-linear-to-b from-sky-50 via-white to-slate-50 text-slate-800">
      
      {/* Header */}
      <header className="flex items-center justify-between gap-3 px-5 py-4 max-w-md mx-auto">
        <div className="flex items-center gap-2">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/80 shadow-sm border border-slate-200/60 backdrop-blur">
            <img src="/mainLogo.png" alt="" height={34} width={34} />
          </div>
          <div className="leading-tight">
            <span className="block font-black tracking-tight text-lg">S.U.R.A.K.S.H.A</span>
            <span className="block text-[11px] font-bold uppercase tracking-[0.22em] text-slate-400">{t("touristSafety")}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="rounded-full bg-white/70 backdrop-blur-xl shadow-sm border border-slate-200/60">
            <LanguageSelector compact className="border-0 bg-transparent shadow-none" />
          </div>
          <button
            className="text-sm font-black text-sky-700 hover:text-sky-800 transition"
            onClick={() => navigate(loggedIn ? "/app" : "/register")}
          >
            {t("login")}
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="px-5 mt-6 max-w-md mx-auto">
        <h1 className="text-[34px] font-black leading-tight tracking-tight">
          {t("landingTitleLine1")}
          <br />
          <span className="text-sky-600">{t("landingTitleLine2")}</span>
        </h1>

        <p className="mt-4 text-sm text-slate-600 leading-relaxed">
          {t("landingSubtitle")}
        </p>

        {/* Hero Image */}
        <div className="mt-6">
          <div className="relative w-full h-56 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
            <img
              src="https://imgs.search.brave.com/hpvKuTb9Wc-NWGc1CQwl73cAJRtiQz0U_cUK6Bujrk8/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly9tZWRp/YS5nZXR0eWltYWdl/cy5jb20vaWQvMTI1/ODcxMzk0Ni9waG90/by9pbmRpYW4tdG91/cmlzdHMtYW5kLWxv/Y2Fscy1yZXN0LWlu/LWEtZ2FyZGVuLWR1/cmluZy1hLXN1bm55/LWRheS1hdC10aGUt/YXJ1LXZhbGxleS1p/bi1wYWhhbGdhbS5q/cGc_cz02MTJ4NjEy/Jnc9MCZrPTIwJmM9/TnhKdXdmZzRJckVC/U2Z5cHhfOEhvcnVu/TTlMMGtzMHBfNkFy/WUZHSVczQT0"
              alt=""
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-linear-to-t from-slate-900/30 via-transparent to-transparent" />
          </div>
        </div>

        {/* CTA */}
        <button className="mt-6 w-full flex items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-sky-600 to-sky-500 py-3.5 text-white font-black shadow-lg shadow-sky-500/25 active:scale-[0.98] transition" onClick={()=>navigate('/register')}>
          {t("getStarted")}
          <ArrowRight className="w-4 h-4" />
        </button>
      </section>

      {/* Features */}
      <section className="mt-10 px-5 max-w-md mx-auto">
        <h2 className="text-base font-black tracking-tight mb-3">{t("landingWhyTitle")}</h2>

        <div className="space-y-3">
          {[{
            title: t("feature1Title"),
            desc: t("feature1Desc"),
            Icon: MapPin,
          }, {
            title: t("feature2Title"),
            desc: t("feature2Desc"),
            Icon: Brain,
          }, {
            title: t("feature3Title"),
            desc: t("feature3Desc"),
            Icon: ShieldCheck,
          }].map(({ title, desc, Icon }) => (
            <div key={title} className="rounded-3xl border border-slate-200 bg-white/80 p-4 shadow-sm backdrop-blur">
              <div className="flex gap-3 items-start">
                <div className="p-2.5 rounded-2xl bg-sky-600/10">
                  <Icon className="w-5 h-5 text-sky-700" />
                </div>
                <div className="min-w-0">
                  <p className="font-black text-slate-900">{title}</p>
                  <p className="mt-1 text-sm text-slate-600 leading-6">{desc}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="mt-10 px-5 pb-12 max-w-md mx-auto">
        <div className="rounded-3xl bg-linear-to-br from-sky-600 to-sky-500 p-6 text-white shadow-2xl shadow-sky-500/25">
          <h3 className="text-xl font-black tracking-tight">{t("landingBottomTitle")}</h3>
          <p className="mt-2 text-sm text-sky-100 leading-6">{t("landingBottomDesc")}</p>

          <button
            className="mt-4 w-full rounded-2xl bg-white py-3.5 text-sky-700 font-black shadow-sm active:scale-[0.98] transition"
            onClick={()=>navigate('/register')}
          >
            {t("registerNow")}
          </button>
        </div>
      </section>
    </div>
  );
}
