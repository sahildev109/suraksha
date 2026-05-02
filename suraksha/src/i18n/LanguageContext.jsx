import { createContext, useContext, useEffect, useMemo, useState } from "react";

import { enFallback } from "./enFallback";

const STORAGE_KEY = "suraksha_language";

export const languageOptions = [
  { value: "en", label: "English" },
  { value: "hi", label: "हिन्दी" },
  { value: "mr", label: "मराठी" },
  { value: "es", label: "Español" },
  { value: "fr", label: "Français" },
  { value: "de", label: "Deutsch" },
  { value: "it", label: "Italiano" },
  { value: "pt", label: "Português" },
  { value: "pt-BR", label: "Português (Brasil)" },
  { value: "ar", label: "العربية" },
  { value: "ru", label: "Русский" },
  { value: "uk", label: "Українська" },
  { value: "tr", label: "Türkçe" },
  { value: "nl", label: "Nederlands" },
  { value: "sv", label: "Svenska" },
  { value: "no", label: "Norsk" },
  { value: "da", label: "Dansk" },
  { value: "fi", label: "Suomi" },
  { value: "pl", label: "Polski" },
  { value: "cs", label: "Čeština" },
  { value: "ro", label: "Română" },
  { value: "hu", label: "Magyar" },
  { value: "el", label: "Ελληνικά" },
  { value: "he", label: "עברית" },
  { value: "fa", label: "فارسی" },
  { value: "ur", label: "اردو" },
  { value: "bn", label: "বাংলা" },
  { value: "ta", label: "தமிழ்" },
  { value: "te", label: "తెలుగు" },
  { value: "gu", label: "ગુજરાતી" },
  { value: "pa", label: "ਪੰਜਾਬੀ" },
  { value: "kn", label: "ಕನ್ನಡ" },
  { value: "ml", label: "മലയാളം" },
  { value: "or", label: "ଓଡ଼ିଆ" },
  { value: "zh-Hans", label: "中文 (简体)" },
  { value: "zh-Hant", label: "中文 (繁體)" },
  { value: "ja", label: "日本語" },
  { value: "ko", label: "한국어" },
  { value: "th", label: "ไทย" },
  { value: "vi", label: "Tiếng Việt" },
  { value: "id", label: "Bahasa Indonesia" },
  { value: "ms", label: "Bahasa Melayu" },
  { value: "fil", label: "Filipino" },
  { value: "sw", label: "Kiswahili" },
];

const I18N_CACHE_PREFIX = "suraksha_i18n_bundle_";

const LanguageContext = createContext(null);

function normalizeLangTag(tag) {
  const raw = String(tag || "")
    .trim()
    .replace(/_/g, "-");

  if (!raw) return null;

  const parts = raw.split("-").filter(Boolean);
  if (parts.length === 0 || parts.length > 3) return null;

  for (const part of parts) {
    if (!/^[A-Za-z0-9]{2,8}$/.test(part)) return null;
  }

  const [primary, sub1, sub2] = parts;
  const normalized = [
    primary.toLowerCase(),
    sub1
      ? sub1.length === 2
        ? sub1.toUpperCase()
        : sub1.length === 4
          ? `${sub1[0].toUpperCase()}${sub1.slice(1).toLowerCase()}`
          : sub1.toLowerCase()
      : null,
    sub2
      ? sub2.length === 2
        ? sub2.toUpperCase()
        : sub2.length === 4
          ? `${sub2[0].toUpperCase()}${sub2.slice(1).toLowerCase()}`
          : sub2.toLowerCase()
      : null,
  ].filter(Boolean);

  return normalized.join("-");
}

function getInitialLanguage() {
  if (typeof window === "undefined") {
    return "en";
  }

  const saved = normalizeLangTag(window.localStorage.getItem(STORAGE_KEY));
  return saved || "en";
}

function applyTemplate(value, vars = {}) {
  return value.replace(/\{\{(.*?)\}\}/g, (_, key) => {
    const normalizedKey = key.trim();
    return vars[normalizedKey] ?? "";
  });
}

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(getInitialLanguage);
  const [strings, setStrings] = useState(enFallback);
  const [bundleVersion, setBundleVersion] = useState("en-local");
  const [loading, setLoading] = useState(false);

  const setLanguage = (nextLanguage) => {
    const normalized = normalizeLangTag(nextLanguage);
    if (!normalized) {
      setLanguageState("en");
      return;
    }
    setLanguageState(normalized);
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(STORAGE_KEY, language);
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    let cancelled = false;

    async function loadBundle() {
      setLoading(true);

      const cacheKey = `${I18N_CACHE_PREFIX}${language}`;
      const cachedRaw = window.localStorage.getItem(cacheKey);

      if (cachedRaw) {
        try {
          const cached = JSON.parse(cachedRaw);
          if (cached?.strings && typeof cached.strings === "object") {
            setStrings({ ...enFallback, ...cached.strings });
            if (cached?.version) setBundleVersion(cached.version);
          }
        } catch {
          // ignore cache parse errors
        }
      } else {
        // Reset to fallback while loading
        setStrings(enFallback);
        setBundleVersion("en-local");
      }

      try {
        const response = await fetch(`/api/i18n/${encodeURIComponent(language)}`);
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(data?.error || "Failed to load translations");
        }

        if (cancelled) return;

        const nextStrings = data?.strings && typeof data.strings === "object" ? data.strings : {};
        setStrings({ ...enFallback, ...nextStrings });
        setBundleVersion(data?.version || "unknown");

        window.localStorage.setItem(
          cacheKey,
          JSON.stringify({
            version: data?.version || "unknown",
            strings: nextStrings,
            savedAt: new Date().toISOString(),
          }),
        );
      } catch {
        // Keep cached/fallback strings
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadBundle();

    return () => {
      cancelled = true;
    };
  }, [language]);

  const value = useMemo(() => {
    const t = (key, vars = {}) => {
      const raw = strings?.[key] ?? enFallback[key] ?? key;
      return applyTemplate(raw, vars);
    };

    return {
      language,
      setLanguage,
      t,
      i18n: {
        loading,
        version: bundleVersion,
      },
    };
  }, [language, strings, loading, bundleVersion]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);

  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider.");
  }

  return context;
}

// languageOptions is exported above
