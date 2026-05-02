import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { clearSession, getSession } from "../utils/session";
import { useLanguage } from "../i18n/LanguageContext";
import { FileText, IdCard, LogOut, ShieldCheck, UserRound } from "lucide-react";

function formatDateTime(value) {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleString();
}

function formatDocType(value, t) {
  const raw = String(value || "").toUpperCase();
  if (raw === "AADHAAR_FRONT") return t?.("docTypeAadhaarFront") || "Aadhaar (Front)";
  if (raw === "AADHAAR_BACK") return t?.("docTypeAadhaarBack") || "Aadhaar (Back)";
  if (raw === "PASSPORT") return t?.("docTypePassport") || "Passport";
  return value || t?.("docTypeDocument") || "Document";
}

function ellipsizeMiddle(value, head = 10, tail = 6) {
  if (!value) return "—";
  const str = String(value);
  if (str.length <= head + tail + 3) return str;
  return `${str.slice(0, head)}...${str.slice(-tail)}`;
}

export default function Account() {
  const navigate = useNavigate();
  const session = useMemo(() => getSession(), []);
  const { t } = useLanguage();

  const [profile, setProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [profileError, setProfileError] = useState("");

  const handleLogout = () => {
    clearSession();
    navigate("/", { replace: true });
  };

  useEffect(() => {
    if (!session) return;

    let cancelled = false;

    async function loadProfile() {
      try {
        setLoadingProfile(true);
        setProfileError("");

        const profileId = session?.profileId;
        let response;

        if (profileId) {
          response = await fetch(`/api/kyc/profile/${encodeURIComponent(profileId)}`);
        } else if (session?.phone) {
          response = await fetch(`/api/kyc/profile-by-phone/${encodeURIComponent(session.phone)}`);
        } else {
          return;
        }

        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(data?.error || t("errorLoadProfile"));
        }

        if (!cancelled) {
          setProfile(data);
        }
      } catch (error) {
        if (!cancelled) {
          setProfileError(error?.message || t("errorLoadProfile"));
        }
      } finally {
        if (!cancelled) {
          setLoadingProfile(false);
        }
      }
    }

    loadProfile();

    return () => {
      cancelled = true;
    };
  }, [session]);

  if (!session) {
    return (
      <div className="px-5 pt-7 pb-10">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-black uppercase tracking-[0.22em] text-slate-400">{t("profileSectionLabel")}</p>
            <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-900">{t("accountTitle")}</h1>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-white/80 shadow-sm backdrop-blur">
            <UserRound className="h-5 w-5 text-slate-700" />
          </div>
        </div>

        <div className="mt-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-slate-600">{t("noUserLoggedIn")}</p>
        </div>

        <button
          onClick={() => navigate("/register")}
          className="mt-5 w-full rounded-2xl bg-linear-to-r from-sky-600 to-sky-500 py-3.5 text-sm font-black text-white shadow-lg shadow-sky-500/25 transition active:scale-[0.98]"
        >
          {t("goToRegister")}
        </button>
      </div>
    );
  }

  const view = profile?.ok ? profile : null;
  const name = view?.fullName || session.fullName;
  const phone = view?.phone || session.phone;
  const isForeigner = typeof view?.isForeigner === "boolean" ? view.isForeigner : session.isForeigner;
  const age = view?.age ?? null;
  const gender = view?.gender ?? null;
  const aadhaarMasked = view?.aadhaar?.maskedNumber ?? null;
  const docs = Array.isArray(view?.kycDocuments)
    ? view.kycDocuments
    : Array.isArray(session.kycDocuments)
      ? session.kycDocuments
      : [];

  const totalDocs = docs.length;
  const anchoredDocs = docs.filter((doc) => doc?.anchored).length;
  const allAnchored = totalDocs > 0 && anchoredDocs === totalDocs;

  return (
    <div className="px-5 pt-7 pb-10">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-black uppercase tracking-[0.22em] text-slate-400">{t("profileSectionLabel")}</p>
          <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-900">{t("accountTitle")}</h1>
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-white/80 shadow-sm backdrop-blur">
          <UserRound className="h-5 w-5 text-slate-700" />
        </div>
      </div>

      {profileError ? (
        <div className="mt-4 rounded-3xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {profileError}
        </div>
      ) : null}

      <div className="mt-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-600/10">
            <IdCard className="h-5 w-5 text-sky-700" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-400">{t("loggedInAs")}</p>
            <p className="mt-1 text-base font-black tracking-tight text-slate-900">
              {loadingProfile ? <span className="inline-block h-5 w-44 animate-pulse rounded bg-slate-200" /> : name}
            </p>
            <div className="mt-2 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-2xl bg-slate-50 p-3">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-400">{t("phone")}</p>
                <p className="mt-1 font-bold text-slate-900">{loadingProfile ? "—" : phone}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-3">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-400">{t("profileId")}</p>
                <p className="mt-1 w-full truncate font-mono text-[12px] font-bold text-slate-900">
                  {ellipsizeMiddle(session.profileId, 10, 8)}
                </p>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-2xl bg-slate-50 p-3">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-400">{t("age")}</p>
                <p className="mt-1 font-bold text-slate-900">{age ?? "—"}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-3">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-400">{t("gender")}</p>
                <p className="mt-1 font-bold text-slate-900">{gender ? String(gender) : "—"}</p>
              </div>
            </div>

            <div className="mt-3 rounded-2xl border border-slate-200 bg-white p-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-400">{t("touristType")}</p>
              <p className="mt-1 font-bold text-slate-900">{isForeigner ? t("touristTypeForeign") : t("touristTypeLocal")}</p>
              {!isForeigner && aadhaarMasked ? (
                <p className="mt-1 text-xs text-slate-600">
                  {t("aadhaarLabel")}: <span className="font-mono font-bold">{aadhaarMasked}</span>
                </p>
              ) : null}
            </div>

            {view?.createdAt || view?.updatedAt ? (
              <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-2xl bg-slate-50 p-3">
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-400">{t("created")}</p>
                  <p className="mt-1 font-semibold text-slate-700">{formatDateTime(view?.createdAt)}</p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-3">
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-400">{t("updated")}</p>
                  <p className="mt-1 font-semibold text-slate-700">{formatDateTime(view?.updatedAt)}</p>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <div className={`mt-3 rounded-3xl border p-4 shadow-sm ${allAnchored ? "border-emerald-200 bg-linear-to-b from-emerald-50 to-white" : "border-yellow-200 bg-linear-to-b from-yellow-50 to-white"}`}>
        <div className="flex items-start gap-3">
          <div className={`mt-0.5 flex h-10 w-10 items-center justify-center rounded-2xl ${allAnchored ? "bg-emerald-600/10" : "bg-yellow-500/15"}`}>
            <ShieldCheck className={`h-5 w-5 ${allAnchored ? "text-emerald-700" : "text-yellow-700"}`} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-400">{t("kycStatus")}</p>
            <p className={`mt-1 text-sm font-black ${allAnchored ? "text-emerald-800" : "text-yellow-900"}`}>
              {allAnchored ? t("verified") : t("inReview")}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              {t("documentsAnchoredOnChain", { anchored: anchoredDocs, total: totalDocs })}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-black uppercase tracking-[0.22em] text-slate-400">{t("kyc")}</p>
            <p className="mt-1 text-sm font-black tracking-tight text-slate-900">{t("documents")}</p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-50">
            <FileText className="h-5 w-5 text-slate-700" />
          </div>
        </div>

        {totalDocs === 0 ? (
          <p className="mt-3 text-sm text-slate-600">{t("noKycDocuments")}</p>
        ) : (
          <div className="mt-3 space-y-3">
            {docs.map((doc, index) => (
              <div key={`${doc?.cid || doc?.type || "doc"}-${index}`} className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-black text-slate-900">{formatDocType(doc?.type, t)}</p>
                    <p className="mt-1 text-xs text-slate-600 truncate">{doc?.originalName || "—"}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-black ${doc?.anchored ? "bg-emerald-100 text-emerald-800" : "bg-yellow-100 text-yellow-800"}`}>
                    {doc?.anchored ? t("anchored") : t("pending")}
                  </span>
                </div>

                <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                  <div className="min-w-0 rounded-xl bg-white p-2">
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">{t("ipfsCid")}</p>
                    <p className="mt-1 w-full truncate font-mono font-bold text-slate-800">{ellipsizeMiddle(doc?.cid, 10, 8)}</p>
                  </div>
                  <div className="min-w-0 rounded-xl bg-white p-2">
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">{t("txHash")}</p>
                    <p className="mt-1 w-full truncate font-mono font-bold text-slate-800">{ellipsizeMiddle(doc?.txHash, 10, 8)}</p>
                  </div>
                </div>

                <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl bg-white p-2">
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">{t("block")}</p>
                    <p className="mt-1 font-bold text-slate-800">{doc?.blockNumber ?? "—"}</p>
                  </div>
                  <div className="min-w-0 rounded-xl bg-white p-2">
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">{t("docHash")}</p>
                    <p className="mt-1 w-full truncate font-mono font-bold text-slate-800">{ellipsizeMiddle(doc?.docHashHex, 10, 8)}</p>
                  </div>
                </div>

                {doc?.anchorNote ? (
                  <p className="mt-2 text-xs text-slate-600">
                    {t("note")}: {String(doc.anchorNote)}
                  </p>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </div>

      <button
        onClick={handleLogout}
        className="mt-5 w-full rounded-2xl border border-slate-200 bg-white py-3.5 text-sm font-black text-slate-800 shadow-sm transition hover:bg-slate-50 active:scale-[0.98]"
      >
        <span className="inline-flex items-center justify-center gap-2">
          <LogOut className="h-4 w-4" />
          {t("logout")}
        </span>
      </button>
    </div>
  );
}
