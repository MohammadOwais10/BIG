"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { PageHeader } from "@/components/app/app-shell";
import { Card, Spinner, Field, inputCls, btnPrimary } from "@/components/app/ui";
import { useToast } from "@/components/app/toast";

type KycMe = {
  status: "NONE" | "PENDING" | "APPROVED" | "REJECTED";
  rejectionReason?: string | null;
};

const KYC_BADGE: Record<KycMe["status"], { label: string; cls: string }> = {
  NONE: { label: "Not submitted", cls: "border-[#3A5078] text-[#9FB8EE]" },
  PENDING: { label: "Under review", cls: "border-amber-500/40 text-amber-300" },
  APPROVED: { label: "Verified", cls: "border-emerald-500/40 text-emerald-300" },
  REJECTED: { label: "Rejected", cls: "border-red-500/40 text-red-300" },
};

function WithdrawalSecurityCard() {
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);

  const has = !!user?.hasWithdrawalPassword;
  const unlockAt = user?.withdrawalPasswordUnlockAt ? new Date(user.withdrawalPasswordUnlockAt) : null;
  const locked = !!unlockAt && unlockAt.getTime() > Date.now();

  async function sendOtp() {
    setBusy(true);
    try {
      await api.requestWithdrawalPasswordOtp();
      setOtpSent(true);
      toast("OTP sent to your email", "success");
    } catch (e) {
      toast(e instanceof ApiError ? e.message : "Could not send OTP", "error");
    } finally {
      setBusy(false);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (pw !== pw2) return toast("Passwords do not match", "error");
    setBusy(true);
    try {
      await api.setWithdrawalPassword(pw, has ? otp : undefined);
      await refreshUser();
      toast("Withdrawal password saved — unlocks after the lock period", "success");
      setPw(""); setPw2(""); setOtp(""); setOtpSent(false);
    } catch (e) {
      toast(e instanceof ApiError ? e.message : "Failed", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card title="Withdrawal security" subtitle="A separate password required on every withdrawal">
      <div className="space-y-4">
        <p className="text-sm">
          {!has ? (
            <span className="text-amber-300">Not set — required before your first withdrawal.</span>
          ) : locked ? (
            <span className="text-amber-300">
              Recently changed — withdrawals unlock at {unlockAt!.toLocaleString()}.
            </span>
          ) : (
            <span className="text-emerald-300">Active — withdrawals are unlocked.</span>
          )}
        </p>

        {has && !otpSent && (
          <button type="button" onClick={sendOtp} disabled={busy} className={btnGhostCls}>
            {busy ? "Sending…" : "Change password (emails an OTP)"}
          </button>
        )}

        {(!has || otpSent) && (
          <form onSubmit={save} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {has && (
              <Field label="Email OTP code">
                <input className={inputCls} value={otp} onChange={(e) => setOtp(e.target.value)} required />
              </Field>
            )}
            <Field label="New withdrawal password">
              <input
                type="password"
                className={inputCls}
                value={pw}
                onChange={(e) => setPw(e.target.value)}
                minLength={6}
                autoComplete="new-password"
                required
              />
            </Field>
            <Field label="Confirm password">
              <input
                type="password"
                className={inputCls}
                value={pw2}
                onChange={(e) => setPw2(e.target.value)}
                minLength={6}
                autoComplete="new-password"
                required
              />
            </Field>
            <div className="sm:col-span-2">
              <button type="submit" disabled={busy} className={btnPrimary}>
                {busy ? "Saving…" : has ? "Change password" : "Set password"}
              </button>
            </div>
          </form>
        )}
      </div>
    </Card>
  );
}

const btnGhostCls =
  "rounded-xl border border-[#24406E] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#9FB8EE] transition hover:border-[#1255FF] disabled:opacity-50";


function AntiPhishingCard() {
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const [code, setCode] = useState(user?.antiPhishingCode ?? "");
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.updateMe({ antiPhishingCode: code.trim() || null });
      await refreshUser();
      toast("Anti-phishing code saved — watch for it in our emails", "success");
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Failed to save", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card title="Anti-phishing code" subtitle="Your secret word that proves our emails are genuine">
      <p className="mb-3 text-xs leading-relaxed text-[#8FA3CC]">
        Set a personal code word. Every genuine email from BeInGroup (login alerts, OTPs) will display it.
        If an email claims to be from us but does not show this exact code — it is a phishing fake, do not click anything.
      </p>
      {user?.antiPhishingCode && (
        <p className="mb-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
          Active code: <strong className="font-mono text-sm tracking-wider">{user.antiPhishingCode}</strong>
        </p>
      )}
      <form onSubmit={save} className="flex gap-2">
        <input
          className={inputCls}
          placeholder="e.g. bluetiger7 — 4 to 20 characters"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          minLength={4}
          maxLength={20}
          required
        />
        <button disabled={busy} className={btnPrimary + " whitespace-nowrap"}>
          {busy ? "Saving…" : "Save"}
        </button>
      </form>
    </Card>
  );
}

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [kyc, setKyc] = useState<KycMe | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    api
      .kycMe()
      .then((r) => setKyc(r.data.kyc ?? { status: "NONE" }))
      .catch(() => setKyc({ status: "NONE" }));
  }, []);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append("avatar", f);
      await api.updateAvatar(form);
      await refreshUser();
      toast("Profile photo updated", "success");
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Upload failed", "error");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  if (!user) return <Spinner />;

  const badge = KYC_BADGE[kyc?.status ?? "NONE"];

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="My Profile" sub="Account details, KYC status and profile photo" />

      {/* Photo + identity */}
      <Card>
        <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
          <button
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            title="Change profile photo"
            className="group relative h-28 w-28 shrink-0 overflow-hidden rounded-full border-2 border-[#24406E] bg-[#0A1226]"
          >
            {user.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={user.avatarUrl} alt={user.name} className="h-full w-full object-cover" />
            ) : (
              <span className="flex h-full w-full items-center justify-center text-4xl font-bold text-[#7FA8FF]">
                {user.name?.[0]?.toUpperCase()}
              </span>
            )}
            <span className="absolute inset-0 flex items-end justify-center bg-black/50 pb-2 text-[10px] font-semibold text-white opacity-0 transition group-hover:opacity-100">
              {uploading ? "UPLOADING…" : "CHANGE"}
            </span>
          </button>
          <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={onPick} />

          <div className="w-full space-y-2 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <h2 className="text-xl font-bold text-[#E8EDFA]">{user.name}</h2>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-widest uppercase ${badge.cls}`}
              >
                KYC: {badge.label}
              </span>
            </div>
            <p className="text-sm text-[#9FB8EE]">{user.email}</p>
            <div className="grid grid-cols-1 gap-2 pt-1 text-sm sm:grid-cols-2">
              <p className="text-[#5F7099]">
                Mobile: <span className="text-[#9FB8EE]">{user.mobile || "—"}</span>
              </p>
              <p className="text-[#5F7099]">
                Referral code: <span className="font-mono text-[#9FB8EE]">{user.referralCode}</span>
              </p>
            </div>
            {kyc?.status === "REJECTED" && (
              <p className="text-xs text-red-400">KYC rejected{kyc.rejectionReason ? `: ${kyc.rejectionReason}` : ""}</p>
            )}
            {kyc?.status !== "APPROVED" && (
              <Link href="/kyc" className="inline-block text-xs font-semibold text-[#7FA8FF] hover:underline">
                {kyc?.status === "REJECTED" || kyc?.status === "PENDING" ? "View KYC status →" : "Complete KYC →"}
              </Link>
            )}
          </div>
        </div>
      </Card>

      {/* Account details — name/mobile are admin-managed */}
      <div className="mt-4">
        <Card title="Account details">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-[#1C2C50] bg-[#0A1226]/60 px-4 py-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#5F7099]">Full name</p>
              <p className="mt-1 text-sm text-[#E8EDFA]">{user.name}</p>
            </div>
            <div className="rounded-xl border border-[#1C2C50] bg-[#0A1226]/60 px-4 py-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#5F7099]">Mobile</p>
              <p className="mt-1 text-sm text-[#E8EDFA]">{user.mobile || "—"}</p>
            </div>
          </div>
          {/* <p className="mt-3 text-[11px] text-[#5F7099]">
            Need to change your name or mobile? Contact support — an admin will update it for you.
          </p> */}
        </Card>
      </div>

      {/* Withdrawal password */}
      <div className="mt-4">
        <WithdrawalSecurityCard />

        <div className="h-6" />
        <AntiPhishingCard />
      </div>
    </div>
  );
}
