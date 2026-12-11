"use client";

import React, { useState } from "react";
import {
  Cloud,
  CloudOff,
  KeyRound,
  LogOut,
  Mail,
  Plus,
  Sparkles,
  UserPlus,
  X,
} from "lucide-react";
import { useChoreQuest } from "@/context/ChoreQuestContext";
import { AVATAR_CATALOG } from "@/lib/rpg/constants";
import type { AvatarId, UserRole } from "@/types/chorequest";

export function CloudSyncModal() {
  const {
    syncMode,
    cloudUser,
    cloudConfigured,
    cloudBusy,
    cloudAuthModalOpen,
    closeCloudAuthModal,
    signInWithEmail,
    sendEmailOtp,
    verifyEmailOtp,
    signInGuestCloud,
    signOutCloud,
    createHousehold,
    joinHousehold,
  } = useChoreQuest();

  const [authTab, setAuthTab] = useState<"password" | "otp">("password");
  const [isSignUp, setIsSignUp] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Cloud household onboarding tab when signed in
  const [hhTab, setHhTab] = useState<"create" | "join">("create");
  const [hhName, setHhName] = useState("");
  const [playerName, setPlayerName] = useState("");
  const [avatarId, setAvatarId] = useState<AvatarId>("fox");
  const [inviteCode, setInviteCode] = useState("");
  const [joinRole, setJoinRole] = useState<UserRole>("member");

  if (!cloudAuthModalOpen) return null;

  const handlePasswordAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);
    const res = await signInWithEmail(email, password, isSignUp);
    if (!res.ok) {
      setErrorMessage(res.error || "Authentication failed.");
      return;
    }
    if (res.message) {
      setStatusMessage(res.message);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);
    const res = await sendEmailOtp(email);
    if (!res.ok) {
      setErrorMessage(res.error || "Could not send code.");
      return;
    }
    setOtpSent(true);
    setStatusMessage(
      "Check your email! Click the Magic Link or enter the 6-digit code below."
    );
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    const res = await verifyEmailOtp(email, otpCode);
    if (!res.ok) {
      setErrorMessage(res.error || "Invalid or expired code.");
    }
  };

  const handleGuestCloud = async () => {
    setErrorMessage(null);
    setStatusMessage(null);
    const res = await signInGuestCloud();
    if (!res.ok) {
      setErrorMessage(res.error || "Guest sign-in is disabled on this project.");
    }
  };

  const handleCreateCloudHh = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    const res = await createHousehold({
      householdName: hhName,
      themeEmoji: "🏡",
      playerName,
      avatarId,
    });
    if (!res.ok) {
      setErrorMessage(res.error || "Could not create household.");
    } else {
      setHhName("");
      setPlayerName("");
      closeCloudAuthModal();
    }
  };

  const handleJoinCloudHh = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    const res = await joinHousehold({
      inviteCode,
      playerName,
      avatarId,
      role: joinRole,
    });
    if (!res.ok) {
      setErrorMessage(res.error || "Could not join household.");
    } else {
      setInviteCode("");
      setPlayerName("");
      closeCloudAuthModal();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Supabase Cloud Sync"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      onClick={closeCloudAuthModal}
    >
      <div
        className="animate-pop-in max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl border-2 border-slate-200 bg-white p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-2xl ${
                syncMode === "cloud"
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-sky-100 text-sky-700"
              }`}
            >
              {syncMode === "cloud" ? (
                <Cloud className="h-5 w-5" />
              ) : (
                <CloudOff className="h-5 w-5" />
              )}
            </div>
            <div>
              <h2 className="font-display text-xl font-black text-slate-900">
                {syncMode === "cloud"
                  ? "Cloud Sync Active"
                  : "Multi-Device Cloud Sync"}
              </h2>
              <p className="text-xs font-medium text-slate-500">
                {syncMode === "cloud"
                  ? `Signed in as ${cloudUser?.email || "Guest Hero"}`
                  : "Sync chores, Boss HP & rewards across phones"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeCloudAuthModal}
            aria-label="Close modal"
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!cloudConfigured && (
          <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-900">
            Supabase environment variables are not configured in this build.
            Running in local browser storage mode.
          </div>
        )}

        {errorMessage && (
          <div className="mt-3 rounded-2xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
            {errorMessage}
          </div>
        )}

        {statusMessage && (
          <div className="mt-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800">
            {statusMessage}
          </div>
        )}

        {cloudConfigured && !cloudUser && (
          <div className="mt-4 space-y-4">
            <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setAuthTab("password")}
                className={`rounded-xl py-2 text-xs font-extrabold ${
                  authTab === "password"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500"
                }`}
              >
                Email & Password
              </button>
              <button
                type="button"
                onClick={() => setAuthTab("otp")}
                className={`rounded-xl py-2 text-xs font-extrabold ${
                  authTab === "otp"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500"
                }`}
              >
                Magic Link / Code
              </button>
            </div>

            {authTab === "password" ? (
              <form onSubmit={handlePasswordAuth} className="space-y-3">
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-slate-700">
                    {isSignUp ? "Create Account" : "Sign In"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsSignUp((v) => !v)}
                    className="text-sky-600 hover:underline"
                  >
                    {isSignUp
                      ? "Already have an account? Sign In"
                      : "Need an account? Sign Up"}
                  </button>
                </div>

                <div>
                  <label className="text-xs font-extrabold text-slate-700">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1 w-full rounded-xl border-2 border-slate-200 px-3 py-2 text-sm font-semibold focus:border-sky-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-extrabold text-slate-700">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="mt-1 w-full rounded-xl border-2 border-slate-200 px-3 py-2 text-sm font-semibold focus:border-sky-400 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={cloudBusy}
                  className="btn-tactile flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-4 py-2.5 font-display text-sm font-black text-white hover:bg-emerald-600 disabled:opacity-60"
                >
                  <KeyRound className="h-4 w-4" />
                  {cloudBusy
                    ? "Connecting..."
                    : isSignUp
                    ? "Create Cloud Account"
                    : "Sign In to Cloud"}
                </button>
              </form>
            ) : (
              <div className="space-y-3">
                <form onSubmit={handleSendOtp} className="space-y-2.5">
                  <div>
                    <label className="text-xs font-extrabold text-slate-700">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="mt-1 w-full rounded-xl border-2 border-slate-200 px-3 py-2 text-sm font-semibold focus:border-sky-400 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={cloudBusy}
                    className="btn-tactile flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-sky-700 bg-sky-500 px-4 py-2.5 font-display text-sm font-black text-white hover:bg-sky-600 disabled:opacity-60"
                  >
                    <Mail className="h-4 w-4" />
                    {otpSent ? "Resend Magic Link / Code" : "Send Login Code"}
                  </button>
                </form>

                {otpSent && (
                  <form onSubmit={handleVerifyOtp} className="space-y-2 pt-2 border-t border-slate-100">
                    <label className="text-xs font-extrabold text-slate-700">
                      6-Digit Email Code
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        required
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value)}
                        placeholder="123456"
                        className="flex-1 rounded-xl border-2 border-slate-200 px-3 py-2 text-sm font-bold tracking-widest focus:border-emerald-400 focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={cloudBusy}
                        className="btn-tactile rounded-xl border-b-4 border-emerald-700 bg-emerald-500 px-4 py-2 font-display text-xs font-black text-white"
                      >
                        Verify
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            <div className="border-t border-slate-100 pt-3">
              <button
                type="button"
                disabled={cloudBusy}
                onClick={handleGuestCloud}
                className="flex w-full items-center justify-center gap-1.5 rounded-2xl border-2 border-slate-200 bg-slate-50 px-4 py-2 text-xs font-extrabold text-slate-700 hover:bg-slate-100"
              >
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                Try Instant Guest Cloud Pass
              </button>
            </div>
          </div>
        )}

        {cloudConfigured && cloudUser && (
          <div className="mt-4 space-y-4">
            <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setHhTab("create")}
                className={`flex items-center justify-center gap-1 rounded-xl py-2 text-xs font-extrabold ${
                  hhTab === "create"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500"
                }`}
              >
                <Plus className="h-3.5 w-3.5" />
                Create Household
              </button>
              <button
                type="button"
                onClick={() => setHhTab("join")}
                className={`flex items-center justify-center gap-1 rounded-xl py-2 text-xs font-extrabold ${
                  hhTab === "join"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500"
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" />
                Join via Code
              </button>
            </div>

            {hhTab === "create" ? (
              <form onSubmit={handleCreateCloudHh} className="space-y-3">
                <div>
                  <label className="text-xs font-extrabold text-slate-700">
                    Household Name
                  </label>
                  <input
                    type="text"
                    required
                    value={hhName}
                    onChange={(e) => setHhName(e.target.value)}
                    placeholder="e.g., Sunset Loft 4B"
                    className="mt-1 w-full rounded-xl border-2 border-slate-200 px-3 py-2 text-sm font-bold"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs font-extrabold text-slate-700">
                      Your Display Name
                    </label>
                    <input
                      type="text"
                      required
                      value={playerName}
                      onChange={(e) => setPlayerName(e.target.value)}
                      placeholder="e.g., Alex"
                      className="mt-1 w-full rounded-xl border-2 border-slate-200 px-3 py-2 text-sm font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-extrabold text-slate-700">
                      Avatar
                    </label>
                    <select
                      value={avatarId}
                      onChange={(e) => setAvatarId(e.target.value as AvatarId)}
                      className="mt-1 w-full rounded-xl border-2 border-slate-200 bg-white px-2.5 py-2 text-sm font-bold"
                    >
                      {(Object.keys(AVATAR_CATALOG) as AvatarId[]).map((k) => (
                        <option key={k} value={k}>
                          {AVATAR_CATALOG[k].emoji} {AVATAR_CATALOG[k].name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={cloudBusy}
                  className="btn-tactile w-full rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-4 py-2.5 font-display text-sm font-black text-white hover:bg-emerald-600"
                >
                  {cloudBusy ? "Creating..." : "Create Cloud Household"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleJoinCloudHh} className="space-y-3">
                <div>
                  <label className="text-xs font-extrabold text-slate-700">
                    Invite Code
                  </label>
                  <input
                    type="text"
                    required
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value)}
                    placeholder="e.g., SUNSE-4821"
                    className="mt-1 w-full rounded-xl border-2 border-slate-200 px-3 py-2 text-sm font-bold uppercase"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs font-extrabold text-slate-700">
                      Your Name
                    </label>
                    <input
                      type="text"
                      required
                      value={playerName}
                      onChange={(e) => setPlayerName(e.target.value)}
                      placeholder="e.g., Maya"
                      className="mt-1 w-full rounded-xl border-2 border-slate-200 px-3 py-2 text-sm font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-extrabold text-slate-700">
                      Role
                    </label>
                    <select
                      value={joinRole}
                      onChange={(e) => setJoinRole(e.target.value as UserRole)}
                      className="mt-1 w-full rounded-xl border-2 border-slate-200 bg-white px-2.5 py-2 text-sm font-bold"
                    >
                      <option value="member">Member</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={cloudBusy}
                  className="btn-tactile w-full rounded-2xl border-b-4 border-sky-700 bg-sky-500 px-4 py-2.5 font-display text-sm font-black text-white hover:bg-sky-600"
                >
                  {cloudBusy ? "Joining..." : "Join Household"}
                </button>
              </form>
            )}

            <div className="border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={signOutCloud}
                className="flex w-full items-center justify-center gap-1.5 rounded-2xl border-2 border-slate-200 px-4 py-2 text-xs font-extrabold text-slate-600 hover:bg-slate-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out (Switch Back to Local Demo)
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
