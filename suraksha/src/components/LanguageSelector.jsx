import { ChevronDown } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { languageOptions, useLanguage } from "../i18n/LanguageContext";

export default function LanguageSelector({ compact = false, className = "" }) {
  const { language, setLanguage, t } = useLanguage();

  const [remoteOptions, setRemoteOptions] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function loadLanguages() {
      try {
        const response = await fetch("/api/i18n/languages");
        const data = await response.json().catch(() => ({}));
        if (!response.ok) return;
        if (!Array.isArray(data?.languages) || data.languages.length === 0) return;
        if (cancelled) return;

        // Expect: [{ value, label, ... }]
        setRemoteOptions(
          data.languages
            .filter((x) => x?.value && x?.label)
            .map((x) => ({ value: x.value, label: x.label })),
        );
      } catch {
        // ignore
      }
    }

    loadLanguages();

    return () => {
      cancelled = true;
    };
  }, []);

  const options = useMemo(() => remoteOptions || languageOptions, [remoteOptions]);

  return (
    <label className={`flex items-center gap-2 rounded-full border border-slate-200 bg-white/90 px-3 py-2 text-slate-700 shadow-sm ${className}`}>
      {!compact ? <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">{t("language")}</span> : null}
      <div className="relative">
        <select
          value={language}
          onChange={(event) => setLanguage(event.target.value)}
          className={`appearance-none bg-transparent pr-5 text-sm font-semibold outline-none ${compact ? "text-xs" : "text-sm"}`}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-0 top-1/2 w-3.5 h-3.5 -translate-y-1/2 text-slate-400" />
      </div>
    </label>
  );
}
