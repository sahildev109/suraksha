import { useState } from "react";
import {
  Phone,
  ArrowRight,
  Upload,
  User,
  Calendar,
  ChevronDown,
  CreditCard,
  Globe,
  CheckCircle,
  FileText,
  Lock,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { saveSession } from "../utils/session";
import { useLanguage } from "../i18n/LanguageContext";

export default function Register() {
  const [step, setStep] = useState(1); // 1: phone entry, 2: OTP verification, 3: KYC details
  const [submitting, setSubmitting] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [form, setForm] = useState({
    phone: "",
    otp: "",
    fullName: "",
    age: "",
    gender: "",
    isForeigner: false,
    aadhaarNumber: "",
    aadhaarFront: null,
    aadhaarBack: null,
    passport: null,
  });
  const navigate = useNavigate();
  const { t } = useLanguage();

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSendOtp = async () => {
    try {
      setOtpLoading(true);
      setError("");

      const response = await fetch("/api/kyc/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: form.phone }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || t("errorSendOtp"));
      }

      setOtpSent(true);
      setSuccess(t("successOtpSent"));
      setStep(2);
    } catch (err) {
      setError(err?.message || t("errorSendOtp"));
    } finally {
      setOtpLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    try {
      if (!form.otp || form.otp.length !== 6) {
        setError(t("errorOtpInvalid6"));
        return;
      }

      setOtpLoading(true);
      setError("");

      const response = await fetch("/api/kyc/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: form.phone, otp: form.otp }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || t("errorOtpVerificationFailed"));
      }

      // If profile already exists, log in directly
      const profileResponse = await fetch(`/api/kyc/profile-by-phone/${encodeURIComponent(form.phone)}`);
      if (profileResponse.ok) {
        const profileData = await profileResponse.json();
        saveSession({
          profileId: profileData.profileId,
          fullName: profileData.fullName,
          phone: profileData.phone,
          isForeigner: profileData.isForeigner,
          kycDocuments: profileData.kycDocuments || [],
          loggedInAt: new Date().toISOString(),
        });

        setSuccess(t("successWelcomeBack"));
        setTimeout(() => {
          navigate("/app");
        }, 600);
        return;
      }

      if (profileResponse.status !== 404) {
        const profileError = await profileResponse.json().catch(() => ({}));
        throw new Error(profileError.error || t("errorCheckExistingProfile"));
      }

      setSuccess(t("successPhoneVerifiedProceeding"));
      setStep(3); // Move to KYC details step
    } catch (err) {
      setError(err?.message || t("errorOtpVerificationFailed"));
      setForm((prev) => ({ ...prev, otp: "" }));
    } finally {
      setOtpLoading(false);
    }
  };

  const validateStepTwo = () => {
    if (!form.fullName || !form.age || !form.gender) {
      setError(t("errorProfile"));
      return false;
    }
    if (!form.isForeigner) {
      if (!form.aadhaarNumber || form.aadhaarNumber.replace(/\D/g, "").length < 12) {
        setError(t("errorAadhaar"));
        return false;
      }
      if (!form.aadhaarFront || !form.aadhaarBack) {
        setError(t("errorAadhaarFiles"));
        return false;
      }
    }
    if (form.isForeigner && !form.passport) {
      setError(t("errorPassport"));
      return false;
    }
    setError("");
    return true;
  };

  const submitKyc = async () => {
    if (!validateStepTwo()) return;

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      const payload = new FormData();
      payload.append("phone", form.phone);
      payload.append("fullName", form.fullName);
      payload.append("age", String(form.age));
      payload.append("gender", form.gender);
      payload.append("isForeigner", String(form.isForeigner));

      if (!form.isForeigner) {
        payload.append("aadhaarNumber", form.aadhaarNumber);
        payload.append("aadhaarFront", form.aadhaarFront);
        payload.append("aadhaarBack", form.aadhaarBack);
      }

      if (form.isForeigner && form.passport) {
        payload.append("passport", form.passport);
      }

      const response = await fetch("/api/kyc/register", {
        method: "POST",
        body: payload,
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || t("errorRegistrationFailed"));
      }

      saveSession({
        profileId: data.profileId,
        fullName: data.fullName,
        phone: form.phone,
        isForeigner: data.isForeigner,
        kycDocuments: data.kycDocuments || [],
        loggedInAt: new Date().toISOString(),
      });

      setSuccess(t("successKyc"));

      setTimeout(() => {
        navigate("/app");
      }, 1200);
    } catch (submitError) {
      setError(submitError.message || t("errorSubmit"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen px-5 py-6 bg-linear-to-b from-slate-50 via-white to-sky-50">
      {step === 1 ? (
        <PhoneEntryStep
          phone={form.phone}
          setPhone={(value) => updateField("phone", value)}
          onNext={handleSendOtp}
          loading={otpLoading}
          error={error}
        />
      ) : step === 2 ? (
        <OtpVerificationStep
          phone={form.phone}
          otp={form.otp}
          setOtp={(value) => updateField("otp", value)}
          onVerify={handleVerifyOtp}
          onBack={() => {
            setError("");
            setSuccess("");
            setOtpSent(false);
            setForm((prev) => ({ ...prev, otp: "" }));
            setStep(1);
          }}
          loading={otpLoading}
          error={error}
        />
      ) : (
        <DetailsStep
          form={form}
          updateField={updateField}
          onSubmit={submitKyc}
          submitting={submitting}
          error={error}
          success={success}
          t={t}
          onBack={() => {
            setError("");
            setSuccess("");
            setOtpSent(false);
            setForm((prev) => ({ ...prev, otp: "" }));
            setStep(1);
          }}
        />
      )}
    </div>
  );
}

function PhoneEntryStep({ phone, setPhone, onNext, loading, error }) {
  const { t } = useLanguage();

  const handleNext = () => {
    if (!phone || phone.length < 10) {
      return;
    }
    onNext();
  };

  return (
    <div className="max-w-md mx-auto">
      <div className="rounded-3xl border border-slate-200 bg-white/80 backdrop-blur p-6 shadow-sm">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-black tracking-tight text-slate-900">{t("registerStep1Title")}</h1>
          <p className="text-sm text-slate-500 mt-2">{t("registerStep1Subtitle")}</p>
        </div>

      <div className="mb-6">
        <label className="block text-sm font-bold text-slate-700 mb-2">{t("phoneNumber")}</label>
        <div className="relative group">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Phone className="w-5 h-5 text-slate-400 group-focus-within:text-sky-600 transition-colors" />
          </div>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder={t("phonePlaceholder")}
            disabled={loading}
            className="w-full pl-12 pr-4 py-3.5 text-sm rounded-xl border-2 border-slate-200 focus:border-sky-500 focus:ring-4 focus:ring-sky-100 outline-none transition-all duration-200 placeholder:text-slate-400 disabled:opacity-50"
          />
        </div>
        <p className="text-xs text-slate-500 mt-2">{t("phoneHelper10Digit")}</p>
      </div>

      {error ? <p className="text-sm text-red-600 mb-4">{error}</p> : null}

      <button
        onClick={handleNext}
        disabled={loading || phone.length < 10}
        className="w-full flex items-center justify-center gap-2 rounded-xl bg-linear-to-r from-sky-600 to-sky-500 hover:from-sky-700 hover:to-sky-600 py-3.5 text-white font-semibold shadow-lg shadow-sky-500/30 hover:shadow-xl hover:shadow-sky-500/40 active:scale-[0.98] transition-all duration-200 group disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? t("sendingOtp") : t("sendOtp")}
        <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
      </button>
      </div>
    </div>
  );
}

function OtpVerificationStep({ phone, otp, setOtp, onVerify, onBack, loading, error }) {
  const { t } = useLanguage();

  return (
    <div className="max-w-md mx-auto">
      <div className="rounded-3xl border border-slate-200 bg-white/80 backdrop-blur p-6 shadow-sm">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-black tracking-tight text-slate-900">{t("verifyOtp")}</h1>
          <p className="text-sm text-slate-500 mt-2">
            {t("otpInstruction", { phone })}
          </p>
        </div>

      <div className="mb-6">
        <label className="block text-sm font-bold text-slate-700 mb-2">{t("otp")}</label>
        <input
          type="text"
          maxLength="6"
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
          placeholder="000000"
          disabled={loading}
          className="w-full px-4 py-3.5 rounded-xl border-2 border-slate-200 focus:border-sky-500 focus:ring-4 focus:ring-sky-100 outline-none transition-all duration-200 text-center text-2xl tracking-widest font-mono disabled:opacity-50"
        />
        <p className="text-xs text-slate-500 mt-2">{t("otpValidFor10Min")}</p>
      </div>

      {error ? <p className="text-sm text-red-600 mb-4">{error}</p> : null}

      <div className="space-y-3">
        <button
          onClick={onVerify}
          disabled={loading || otp.length !== 6}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-linear-to-r from-sky-600 to-sky-500 hover:from-sky-700 hover:to-sky-600 py-3.5 text-white font-semibold shadow-lg shadow-sky-500/30 hover:shadow-xl hover:shadow-sky-500/40 active:scale-[0.98] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? t("verifying") : t("verifyOtp")}
          <CheckCircle className="w-5 h-5" />
        </button>

        <button
          onClick={onBack}
          disabled={loading}
          className="w-full px-4 py-3.5 rounded-xl border-2 border-slate-300 text-slate-700 font-semibold hover:bg-slate-100 transition-all duration-200 disabled:opacity-50"
        >
          {t("back")}
        </button>
      </div>
      </div>
    </div>
  );
}

function DetailsStep({ form, updateField, onSubmit, submitting, error, success, onBack }) {
  const { t } = useLanguage();

  return (
    <div className="max-w-md mx-auto">
      <div className="rounded-3xl border border-slate-200 bg-white/80 backdrop-blur p-6 pb-10 shadow-sm">
        <div className="mb-6">
          <h1 className="text-3xl font-black tracking-tight text-slate-900">{t("registerStep2Title")}</h1>
          <p className="text-sm text-slate-500 mt-2">{t("registerStep2Subtitle")}</p>
        </div>

      <div className="space-y-4">
        <Input
          label={t("fullName")}
          placeholder={t("fullName")}
          icon={<User className="w-5 h-5" />}
          value={form.fullName}
          onChange={(value) => updateField("fullName", value)}
        />

        <div className="grid grid-cols-2 gap-3">
          <Input
            label={t("age")}
            type="number"
            placeholder="25"
            icon={<Calendar className="w-5 h-5" />}
            value={form.age}
            onChange={(value) => updateField("age", value)}
          />

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">{t("gender")}</label>
            <div className="relative">
              <select
                value={form.gender}
                onChange={(e) => updateField("gender", e.target.value)}
                className="w-full appearance-none rounded-xl border-2 border-slate-200 pl-4 pr-10 py-3.5 text-sm bg-white focus:border-sky-500 focus:ring-4 focus:ring-sky-100 outline-none transition-all duration-200 text-slate-700 font-medium"
              >
                <option value="">{t("select")}</option>
                <option value="male">{t("male")}</option>
                <option value="female">{t("female")}</option>
                <option value="other">{t("other")}</option>
              </select>
              <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                <ChevronDown className="w-5 h-5 text-slate-400" />
              </div>
            </div>
          </div>
        </div>

        <div className="pt-2">
          <label className="flex items-center justify-between rounded-xl border-2 border-slate-200 p-4 bg-linear-to-br from-white to-slate-50 cursor-pointer hover:border-sky-300 transition-all duration-200 active:scale-[0.99]">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-sky-50">
                <Globe className="w-5 h-5 text-sky-600" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-700">{t("foreignTourist")}</p>
                <p className="text-xs text-slate-500">{t("foreignTouristDesc")}</p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={form.isForeigner}
              onChange={(e) => updateField("isForeigner", e.target.checked)}
              className="h-4 w-4"
            />
          </label>
        </div>

        {!form.isForeigner ? (
          <div className="pt-2">
            <div className="flex items-center gap-2 mb-3">
              <div className="p-2 rounded-lg bg-sky-50">
                <CreditCard className="w-4 h-4 text-sky-600" />
              </div>
              <h3 className="text-sm font-semibold text-slate-700">{t("aadhaarDetails")}</h3>
            </div>

            <Input
              label={t("aadhaarNumber")}
              placeholder="XXXX XXXX XXXX"
              type="tel"
              maxLength="14"
              value={form.aadhaarNumber}
              onChange={(value) => updateField("aadhaarNumber", value)}
            />

            <div className="mt-4 space-y-3">
              <FileInput
                label={t("aadhaarFront")}
                onFileSelect={(file) => updateField("aadhaarFront", file)}
                selectedName={form.aadhaarFront?.name}
              />
              <FileInput
                label={t("aadhaarBack")}
                onFileSelect={(file) => updateField("aadhaarBack", file)}
                selectedName={form.aadhaarBack?.name}
              />
            </div>
          </div>
        ) : (
          <div className="pt-2">
            <div className="flex items-center gap-2 mb-3">
              <div className="p-2 rounded-lg bg-sky-50">
                <FileText className="w-4 h-4 text-sky-600" />
              </div>
              <h3 className="text-sm font-semibold text-slate-700">{t("passportDetails")}</h3>
            </div>
            <FileInput
              label={t("passportUpload")}
              accept=".pdf,.jpg,.jpeg,.png"
              onFileSelect={(file) => updateField("passport", file)}
              selectedName={form.passport?.name}
            />
          </div>
        )}
      </div>

      {error ? <p className="text-sm text-red-600 mt-4">{error}</p> : null}
      {success ? <p className="text-sm text-green-700 mt-4">{success}</p> : null}

      <div className="mt-8 grid grid-cols-2 gap-3">
        <button
          onClick={onBack}
          className="rounded-xl border border-slate-300 py-3 text-slate-700 font-semibold"
        >
          {t("back")}
        </button>
        <button
          onClick={onSubmit}
          disabled={submitting}
          className="flex items-center justify-center gap-2 rounded-xl bg-linear-to-r from-sky-600 to-sky-500 hover:from-sky-700 hover:to-sky-600 py-3 text-white font-semibold disabled:opacity-50"
        >
          <CheckCircle className="w-5 h-5" />
          {submitting ? t("submitting") : t("submitKyc")}
        </button>
      </div>

        <p className="text-center text-xs text-slate-400 mt-4 flex items-center justify-center gap-1">
          <Lock className="w-3.5 h-3.5" />
          {t("aadhaarStored")}
        </p>
      </div>
    </div>
  );
}

function Input({ label, placeholder, type = "text", icon, maxLength, value, onChange }) {
  return (
    <div>
      <label className="block text-sm font-semibold text-slate-700 mb-2">{label}</label>
      <div className="relative group">
        {icon ? (
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-sky-600 transition-colors">
            {icon}
          </div>
        ) : null}
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          maxLength={maxLength}
          className={`w-full ${icon ? "pl-12" : "pl-4"} pr-4 py-3.5 text-sm rounded-xl border-2 border-slate-200 focus:border-sky-500 focus:ring-4 focus:ring-sky-100 outline-none transition-all duration-200 bg-white placeholder:text-slate-400`}
        />
      </div>
    </div>
  );
}

function FileInput({ label, accept = "image/*", onFileSelect, selectedName }) {
  const { t } = useLanguage();

  return (
    <div>
      <label className="block text-sm font-semibold text-slate-700 mb-2">{label}</label>
      <label className="relative flex items-center gap-3 rounded-xl border-2 border-dashed border-slate-300 hover:border-sky-400 px-4 py-4 bg-slate-50 hover:bg-sky-50 cursor-pointer transition-all duration-200 group active:scale-[0.99]">
        <div className="shrink-0 p-2 rounded-lg bg-white group-hover:bg-sky-100 transition-colors shadow-sm">
          <Upload className="w-5 h-5 text-slate-400 group-hover:text-sky-600 transition-colors" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-slate-700 truncate">{selectedName || t("tapToUpload")}</p>
          <p className="text-xs text-slate-500">{t("fileTypesMaxSize")}</p>
        </div>
        {selectedName ? <CheckCircle className="w-5 h-5 text-green-500 shrink-0" /> : null}
        <input
          type="file"
          accept={accept}
          onChange={(e) => onFileSelect(e.target.files?.[0] || null)}
          className="sr-only"
        />
      </label>
    </div>
  );
}