import React, { useMemo, useState } from 'react';
import { ArrowRight, RefreshCw, Shield, X } from 'lucide-react';
import { useAcademy } from '../context/AcademyContext';
import { CompetencyLevel, SexOption } from '../types';
import { getAgeByBirthYear } from '../utils/rules';

interface AuthViewProps {
  mode: 'signup' | 'login';
  onModeChange: (mode: 'signup' | 'login') => void;
  onAuthenticated: (role: string) => void;
}

export function AuthView({ mode, onModeChange, onAuthenticated }: AuthViewProps) {
  const {
    state,
    currentAccount,
    signupAccount,
    loginWithEmail,
    verifyEmail,
    resendVerificationEmail,
    switchDemoAccount,
    pushToast,
  } = useAcademy();

  // Signup form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [playerName, setPlayerName] = useState('');
  const [dob, setDob] = useState('');
  const [sex, setSex] = useState<SexOption>('Prefer not to say');
  const [phone, setPhone] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(undefined);
  const [photoName, setPhotoName] = useState('');
  const [healthConditions, setHealthConditions] = useState('');
  const [proposedLevel, setProposedLevel] = useState<CompetencyLevel>('Beginner');

  const [consentPrivacy, setConsentPrivacy] = useState(false);
  const [consentRisk, setConsentRisk] = useState(false);
  const [consentHealth, setConsentHealth] = useState(false);
  const [consentParental, setConsentParental] = useState(false);
  const [consentMarketing, setConsentMarketing] = useState(false);
  const [signupError, setSignupError] = useState<string | null>(null);
  const [pendingVerifyAccountId, setPendingVerifyAccountId] = useState<string | null>(null);

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [needs2FA, setNeeds2FA] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Modals
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [resetEmail, setResetEmail] = useState('');

  const computedAge = useMemo(() => {
    if (!dob) return null;
    return getAgeByBirthYear(dob);
  }, [dob]);

  const ageBandMessage = useMemo(() => {
    if (computedAge === null) {
      return 'Age check uses birth year only. Born 2008 or earlier: own account. Born 2009–2012: parent or guardian account. Born 2013 or later: signup refused.';
    }
    if (computedAge >= 18) {
      return `Age ${computedAge} (by birth year): You will hold your own player account.`;
    }
    if (computedAge >= 14) {
      return `Age ${computedAge} (by birth year): A parent or guardian must own this account and give parental consent below.`;
    }
    return `Age ${computedAge} (by birth year): Minimum age is 14. Signup is refused.`;
  }, [computedAge]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setPhotoUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSignup = (e: React.FormEvent) => {
    e.preventDefault();
    setSignupError(null);
    const res = signupAccount({
      email,
      password,
      playerName,
      dob,
      sex,
      phone,
      emergencyContact,
      photoUrl,
      healthConditions,
      proposedLevel,
      consents: {
        privacyPolicy: consentPrivacy,
        riskAcknowledgement: consentRisk,
        healthDeclaration: consentHealth,
        parentalConsent: consentParental,
        marketing: consentMarketing,
      },
    });
    if (!res.ok) {
      setSignupError(res.message);
      return;
    }
    const created = state.accounts.find((a) => a.email === email.trim().toLowerCase());
    setPendingVerifyAccountId(created?.id ?? 'latest');
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    const res = loginWithEmail(loginEmail, loginPassword, twoFactorCode);
    if (!res.ok) {
      if (res.needs2FA) setNeeds2FA(true);
      setLoginError(res.message);
      return;
    }
    const acc = state.accounts.find(
      (a) => a.email === loginEmail.trim().toLowerCase()
    );
    onAuthenticated(acc?.role ?? 'player');
  };

  const pendingAcc =
    currentAccount && !currentAccount.emailVerified
      ? currentAccount
      : pendingVerifyAccountId
        ? currentAccount
        : null;

  return (
    <div className="space-y-8">
      {/* Header Title */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wider uppercase text-[#9A3412]">
            Join the academy
          </p>
          <h1 className="text-4xl sm:text-5xl font-serif font-medium tracking-tight text-[#171514] mt-1">
            {mode === 'signup' ? 'Create your account.' : 'Sign in to Springleaf.'}
          </h1>
          <p className="text-sm sm:text-base text-[#665E55] mt-2">
            Ages 14 and above. For players aged 14 to 17, a parent or guardian signs up and owns the account.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#EFEAE2] rounded-full border border-[#E6DDD0] self-start">
          <button
            type="button"
            onClick={() => onModeChange('signup')}
            className={`px-4 py-1.5 text-sm font-medium rounded-full cursor-pointer transition-colors ${
              mode === 'signup' ? 'bg-[#171514] text-white' : 'text-[#4F4840]'
            }`}
          >
            Sign up
          </button>
          <button
            type="button"
            onClick={() => onModeChange('login')}
            className={`px-4 py-1.5 text-sm font-medium rounded-full cursor-pointer transition-colors ${
              mode === 'login' ? 'bg-[#171514] text-white' : 'text-[#4F4840]'
            }`}
          >
            Log in
          </button>
        </div>
      </div>

      {/* Quick Demo Account Bar */}
      <div className="bg-white rounded-2xl border border-[#E6DDD0] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-[#171514]">
            Quick demo access (sample accounts)
          </div>
          <div className="text-xs text-[#665E55]">
            Jump straight into any role or test the full signup & login flow below.
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'acc-eliss', label: 'Eliss (Player)', role: 'player' },
            { id: 'acc-parent-meiling', label: 'Mei-Ling (Parent)', role: 'parent' },
            { id: 'acc-coach-daniel', label: 'Coach Daniel', role: 'coach' },
            { id: 'acc-admin', label: 'Admin', role: 'admin' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                switchDemoAccount(item.id);
                onAuthenticated(item.role);
              }}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-[#E6DDD0] bg-[#FAF6F0] hover:border-[#F2541B] text-xs font-medium text-[#171514] cursor-pointer transition-colors"
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main 2-column grid matching P2 wireframe */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: 1 · Account holder + 2 · Player details */}
        <form
          onSubmit={handleSignup}
          className={`lg:col-span-7 space-y-6 ${mode === 'login' ? 'hidden lg:block lg:opacity-70' : ''}`}
        >
          <section className="bg-white rounded-2xl border border-[#E6DDD0] p-6 space-y-4">
            <h2 className="text-xl font-serif font-medium text-[#171514]">
              1 · Account holder
            </h2>
            <div>
              <label className="block text-xs font-semibold text-[#171514] mb-1.5">
                Email (your login ID)
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full h-11 px-3.5 rounded-xl border border-[#E6DDD0] bg-white text-sm focus:outline-none focus:border-[#F2541B]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#171514] mb-1.5">
                Password, at least 12 characters
              </label>
              <input
                type="password"
                required
                minLength={12}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full h-11 px-3.5 rounded-xl border border-[#E6DDD0] bg-white text-sm focus:outline-none focus:border-[#F2541B]"
              />
            </div>
          </section>

          <section className="bg-white rounded-2xl border border-[#E6DDD0] p-6 space-y-4">
            <h2 className="text-xl font-serif font-medium text-[#171514]">
              2 · Player details
            </h2>

            <div>
              <label className="block text-xs font-semibold text-[#171514] mb-1.5">
                Player name
              </label>
              <input
                type="text"
                required
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="Full name"
                className="w-full h-11 px-3.5 rounded-xl border border-[#E6DDD0] bg-white text-sm focus:outline-none focus:border-[#F2541B]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171514] mb-1.5">
                Date of birth
              </label>
              <input
                type="date"
                required
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-[#E6DDD0] bg-white text-sm tabular-nums focus:outline-none focus:border-[#F2541B]"
              />
              <div
                className={`mt-2.5 p-3 rounded-xl border text-xs leading-relaxed ${
                  computedAge !== null && computedAge < 14
                    ? 'bg-[#FEE2E2] border-[#FCA5A5] text-[#991B1B]'
                    : 'bg-[#FFF3ED] border-[#F5D0BE] text-[#7C2D12]'
                }`}
              >
                {ageBandMessage}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171514] mb-1.5">
                Sex (optional): used for changing-room planning and reporting only
              </label>
              <select
                value={sex}
                onChange={(e) => setSex(e.target.value as SexOption)}
                className="w-full h-11 px-3.5 rounded-xl border border-[#E6DDD0] bg-white text-sm focus:outline-none focus:border-[#F2541B]"
              >
                <option value="Prefer not to say">Prefer not to say</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#171514] mb-1.5">
                  Phone
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+65 9123 4567"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#E6DDD0] bg-white text-sm focus:outline-none focus:border-[#F2541B]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#171514] mb-1.5">
                  Emergency contact name and phone
                </label>
                <input
                  type="text"
                  value={emergencyContact}
                  onChange={(e) => setEmergencyContact(e.target.value)}
                  placeholder="Name · +65 9876 5432"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#E6DDD0] bg-white text-sm focus:outline-none focus:border-[#F2541B]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171514] mb-1.5">
                Photo (required before your first class)
              </label>
              <div className="flex items-center gap-3 p-2.5 rounded-xl border border-[#E6DDD0] bg-white">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="text-xs text-[#4F4840] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-[#E6DDD0] file:bg-[#FAF6F0] file:text-xs file:font-medium file:cursor-pointer"
                />
                {photoName && (
                  <span className="text-xs text-[#166534] truncate">{photoName}</span>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171514] mb-1.5">
                Health conditions (optional)
              </label>
              <textarea
                rows={3}
                value={healthConditions}
                onChange={(e) => setHealthConditions(e.target.value)}
                placeholder="Asthma, recent sprains, allergies, or medications"
                className="w-full p-3.5 rounded-xl border border-[#E6DDD0] bg-white text-sm focus:outline-none focus:border-[#F2541B]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171514] mb-1.5">
                Proposed level, if above Beginner
              </label>
              <select
                value={proposedLevel}
                onChange={(e) => setProposedLevel(e.target.value as CompetencyLevel)}
                className="w-full h-11 px-3.5 rounded-xl border border-[#E6DDD0] bg-white text-sm focus:outline-none focus:border-[#F2541B]"
              >
                <option value="Beginner">Beginner (starting level)</option>
                <option value="Intermediate">Intermediate (request assessment)</option>
                <option value="Advanced">Advanced (request assessment)</option>
              </select>
              <p className="text-xs text-[#665E55] mt-1.5">
                You may book one session at your proposed level for assessment (BR-16).
              </p>
            </div>
          </section>

          {/* 3 · Consents */}
          <section className="bg-white rounded-2xl border border-[#E6DDD0] p-6 space-y-4">
            <h2 className="text-xl font-serif font-medium text-[#171514]">
              3 · Consents
            </h2>

            <div className="space-y-3 text-sm text-[#171514]">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentPrivacy}
                  onChange={(e) => setConsentPrivacy(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-[#F2541B] rounded"
                />
                <span>
                  I accept the{' '}
                  <button
                    type="button"
                    onClick={() => setShowPrivacyModal(true)}
                    className="text-[#F2541B] underline font-medium cursor-pointer"
                  >
                    privacy policy
                  </button>{' '}
                  (required)
                </span>
              </label>

              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentRisk}
                  onChange={(e) => setConsentRisk(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-[#F2541B] rounded"
                />
                <span>
                  I acknowledge the risks: football involves contact, falls and injury. Follow coach instructions and keep health conditions up to date. (required)
                </span>
              </label>

              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentHealth}
                  onChange={(e) => setConsentHealth(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-[#F2541B] rounded"
                />
                <span>I declare the health information is accurate (required)</span>
              </label>

              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentParental}
                  onChange={(e) => setConsentParental(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-[#F2541B] rounded"
                />
                <span>
                  As parent or guardian, I consent for this player aged 14 to 17 (required if applicable)
                </span>
              </label>

              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentMarketing}
                  onChange={(e) => setConsentMarketing(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-[#F2541B] rounded"
                />
                <span>Send me marketing messages (optional)</span>
              </label>
            </div>

            <p className="text-xs text-[#665E55]">
              Each consent is saved with its version, time and device.
            </p>

            {signupError && (
              <div className="p-3 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-xs font-medium text-[#991B1B]">
                {signupError}
              </div>
            )}

            <button
              type="submit"
              className="w-full h-12 px-5 rounded-xl bg-[#F2541B] hover:bg-[#D9440F] text-white font-semibold text-sm flex items-center justify-between cursor-pointer transition-colors"
            >
              <span>Create account</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </section>
        </form>

        {/* Right Column: Verification, Login, Privacy Summary */}
        <div className="lg:col-span-5 space-y-6">
          {/* 4 · Verify your email */}
          <section className="bg-white rounded-2xl border-2 border-[#F2541B] p-6 space-y-3">
            <h2 className="text-xl font-serif font-medium text-[#171514]">
              4 · Verify your email
            </h2>
            {pendingAcc ? (
              <>
                <p className="text-sm text-[#4F4840]">
                  We sent a one-time link to <strong className="text-[#171514]">{pendingAcc.email}</strong>. Verify it before your first booking.
                </p>
                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      verifyEmail(pendingAcc.id);
                      onAuthenticated(pendingAcc.role);
                    }}
                    className="flex-1 h-11 px-4 rounded-xl bg-[#F2541B] hover:bg-[#D9440F] text-white text-sm font-semibold cursor-pointer transition-colors"
                  >
                    Simulate email verification
                  </button>
                  <button
                    type="button"
                    onClick={() => resendVerificationEmail(pendingAcc.id)}
                    className="h-11 px-4 rounded-xl border border-[#E6DDD0] bg-white hover:bg-[#FAF6F0] text-sm font-medium flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Resend link</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="text-sm text-[#665E55]">
                  After signing up, a one-time verification link is sent to your email. Verification is required before your first booking (BR-1).
                </p>
                <div className="h-11 px-4 rounded-xl border border-[#E6DDD0] bg-[#FAF6F0] text-xs text-[#665E55] flex items-center justify-between">
                  <span>Resend link activates after signup</span>
                  <RefreshCw className="w-3.5 h-3.5" />
                </div>
              </>
            )}
          </section>

          {/* Log in card */}
          <section
            className={`bg-white rounded-2xl border p-6 space-y-4 ${
              mode === 'login' ? 'border-2 border-[#F2541B]' : 'border-[#E6DDD0]'
            }`}
          >
            <h2 className="text-xl font-serif font-medium text-[#171514]">Log in</h2>
            <form onSubmit={handleLogin} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#171514] mb-1.5">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="eliss@springleaf.sg"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#E6DDD0] bg-white text-sm focus:outline-none focus:border-[#F2541B]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#171514] mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Demo password: Springleaf2026!"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#E6DDD0] bg-white text-sm focus:outline-none focus:border-[#F2541B]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#171514] mb-1.5">
                  Two-factor code (staff only)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={twoFactorCode}
                  onChange={(e) => setTwoFactorCode(e.target.value)}
                  placeholder="6 digits (e.g. 123456)"
                  className={`w-full h-11 px-3.5 rounded-xl border bg-white text-sm font-mono tabular-nums focus:outline-none focus:border-[#F2541B] ${
                    needs2FA ? 'border-[#F2541B]' : 'border-[#E6DDD0]'
                  }`}
                />
              </div>

              {loginError && (
                <div className="p-3 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-xs font-medium text-[#991B1B]">
                  {loginError}
                </div>
              )}

              <button
                type="submit"
                className="w-full h-12 px-5 rounded-xl bg-[#F2541B] hover:bg-[#D9440F] text-white font-semibold text-sm flex items-center justify-between cursor-pointer transition-colors"
              >
                <span>Log in</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="pt-1 space-y-2">
              <button
                type="button"
                onClick={() => setShowForgotModal(true)}
                className="text-xs font-medium text-[#9A3412] underline cursor-pointer"
              >
                Forgot password? Single-use link, valid 30 minutes
              </button>
              <p className="text-xs text-[#665E55] leading-relaxed">
                Login slows or locks after 5 failed attempts in 15 minutes. Coaches and Admin also enter a two-factor code.
              </p>
            </div>
          </section>

          {/* Privacy summary card */}
          <section className="bg-white rounded-2xl border border-[#E6DDD0] p-6 space-y-2.5">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#F2541B]" />
              <h2 className="text-lg font-serif font-medium text-[#171514]">
                Privacy summary
              </h2>
            </div>
            <p className="text-xs text-[#4F4840] leading-relaxed">
              Data is used for accounts, bookings, attendance (including photos), competency, payments, safety, changing-room planning, reporting and service messages. No NRIC numbers are collected.
            </p>
            <p className="text-xs text-[#4F4840] leading-relaxed">
              Shared with: Stripe / PayNow Gateway, Postmark (email), Supabase (Singapore region). Data Protection Officer: dpo@springleafphoenix.sg.
            </p>
            <p className="text-xs text-[#665E55]">
              Final legal wording subject to Singapore lawyer review before public launch.
            </p>
          </section>
        </div>
      </div>

      {/* Privacy Policy Modal */}
      {showPrivacyModal && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E6DDD0] w-full max-w-lg p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-serif font-medium">
                Springleaf Phoenix Privacy Notice (PDPA)
              </h3>
              <button
                type="button"
                onClick={() => setShowPrivacyModal(false)}
                className="p-2 rounded-lg hover:bg-[#FAF6F0] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-sm text-[#4F4840] space-y-2.5 max-h-[60vh] overflow-y-auto leading-relaxed">
              <p>
                <strong>Purposes:</strong> Account management, session bookings, attendance verification, competency tracking, package payments, pitch-side safety (emergency contacts and health notes), changing-room planning (optional sex field), and service notifications.
              </p>
              <p>
                <strong>Third-party processors:</strong> Hosting and database via Supabase (Singapore), email delivery via Postmark, and payments via Stripe / PayNow.
              </p>
              <p>
                <strong>Access & Retention:</strong> Health notes and photos are restricted to coaches assigned to your booked sessions and Admin. Medical certificates are visible to Admin only. Accounts close 1 year after last activity/expiry; payment records are kept for 5 years per IRAS rules.
              </p>
              <p>
                <strong>DPO Contact:</strong> dpo@springleafphoenix.sg. You can withdraw consent or request access, correction, or deletion anytime in Profile.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setConsentPrivacy(true);
                setShowPrivacyModal(false);
              }}
              className="w-full h-11 rounded-xl bg-[#171514] text-white text-sm font-medium cursor-pointer"
            >
              Close & mark read
            </button>
          </div>
        </div>
      )}

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E6DDD0] w-full max-w-md p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-serif font-medium">Reset password</h3>
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                className="p-2 rounded-lg hover:bg-[#FAF6F0] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#665E55]">
              Enter your account email. A single-use reset link valid for 30 minutes will be sent.
            </p>
            <input
              type="email"
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full h-11 px-3.5 rounded-xl border border-[#E6DDD0] text-sm"
            />
            <button
              type="button"
              onClick={() => {
                if (!resetEmail.trim()) return;
                pushToast(
                  'info',
                  'Reset link sent',
                  `Single-use link (valid 30 min) sent to ${resetEmail}.`
                );
                setShowForgotModal(false);
                setResetEmail('');
              }}
              className="w-full h-11 rounded-xl bg-[#F2541B] text-white text-sm font-semibold cursor-pointer"
            >
              Send reset link
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
