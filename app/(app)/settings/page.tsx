import { Suspense } from "react";
import {
  KeyRound,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import { PasswordForm } from "@/components/settings/password-form";
import { ProfileForm } from "@/components/settings/profile-form";
import { getCurrentUser } from "@/lib/queries/user";

/**
 * Account settings: display name (auth metadata), password change, and
 * account info (email + PDPA consent). Anonymous users never reach this
 * page — the proxy guard redirects them to login.
 */
export default function SettingsPage() {
  return (
    <Suspense fallback={<SettingsSkeleton />}>
      <SettingsContent />
    </Suspense>
  );
}

async function SettingsContent() {
  const user = await getCurrentUser();

  const consentDate = user?.pdpaConsentAt
    ? new Date(user.pdpaConsentAt).toLocaleDateString("en-US", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : null;

  return (
    <div className="flex flex-col gap-8">
      <header className="anim-enter">
        <h1 className="font-display text-3xl font-bold">Settings</h1>
        <p className="mt-1 text-sm text-on-surface-variant">
          Manage your account details and sign-in credentials.
        </p>
      </header>

      <div className="anim-enter flex flex-col gap-8" style={{ animationDelay: "80ms" }}>
        {/* Profile */}
        <section className="flex flex-col gap-5 rounded-md border border-outline-variant bg-surface-container p-6">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-on-surface">
            <UserRound size={18} className="text-primary" />
            Profile
          </h2>
          <ProfileForm currentName={user?.name ?? "User"} />
        </section>

        {/* Password */}
        <section className="flex flex-col gap-5 rounded-md border border-outline-variant bg-surface-container p-6">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-on-surface">
            <KeyRound size={18} className="text-secondary" />
            Password
          </h2>
          <PasswordForm />
        </section>

        {/* Account info */}
        <section className="flex flex-col gap-3 rounded-md border border-outline-variant bg-surface-container p-6">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-on-surface">
            <ShieldCheck size={18} className="text-tertiary" />
            Account
          </h2>
          <dl className="flex flex-col gap-2 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-on-surface-variant">Email</dt>
              <dd className="font-mono text-on-surface">
                {user?.email ?? "—"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-on-surface-variant">PDPA consent</dt>
              <dd className="text-on-surface">
                {consentDate ? `Granted ${consentDate}` : "—"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-on-surface-variant">Data collected</dt>
              <dd className="text-on-surface">
                Email and learning progress only
              </dd>
            </div>
          </dl>
          <p className="text-xs text-on-surface-variant">
            Data-erasure requests are handled manually — contact the team via
            the hackathon channel.
          </p>
        </section>
      </div>
    </div>
  );
}

function SettingsSkeleton() {
  return (
    <div className="flex flex-col gap-8" aria-hidden>
      <div className="flex flex-col gap-2">
        <div className="h-9 w-40 animate-pulse rounded bg-surface-container-high" />
        <div className="h-4 w-80 animate-pulse rounded bg-surface-container-high" />
      </div>
      {Array.from({ length: 3 }).map((_, i) => (
        <div
          key={i}
          className="h-56 animate-pulse rounded-md border border-outline-variant bg-surface-container"
        />
      ))}
    </div>
  );
}
