import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { DeleteAccountForm, EmailForm, PasswordForm, ProfileForm, SessionsForm } from "@/components/settings/AccountForms";

function Section({ title, description, children, danger }: { title: string; description?: string; children: React.ReactNode; danger?: boolean }) {
  return (
    <section className={`surface-card grid gap-4 p-5 md:grid-cols-[220px_1fr] ${danger ? "border-red-500/30" : ""}`}>
      <div>
        <h2 className={`font-semibold ${danger ? "text-red-300" : ""}`}>{title}</h2>
        {description && <p className="mt-1 text-sm text-slate-400">{description}</p>}
      </div>
      <div>{children}</div>
    </section>
  );
}

async function Account() {
  const user = await getUser();
  if (!user) redirect("/sign-in?redirect_url=/settings/account");
  const google = user.providers.includes("google");
  const hasPassword = user.providers.includes("email");

  return (
    <>
      <Section title="Profile" description="Your name as tutors and emails use it.">
        <ProfileForm firstName={user.firstName ?? ""} lastName={user.lastName ?? ""} />
      </Section>
      <Section title="Email" description={user.emailVerified ? "Confirmed" : "Not confirmed yet"}>
        <EmailForm email={user.email ?? ""} />
      </Section>
      <Section title="Password" description={hasPassword ? "Change the password you sign in with." : "Add a password so you can also sign in with your email."}>
        <PasswordForm />
      </Section>
      <Section title="Connected accounts">
        <p className="text-sm text-slate-300">Google: {google ? <span className="text-emerald-300">connected</span> : <span className="text-slate-500">not connected</span>}</p>
        <p className="mt-1 text-xs text-slate-500">Sign in with Google using the same email to connect it.</p>
      </Section>
      <Section title="Sessions" description="Signed in on a shared or lost device?">
        <SessionsForm />
      </Section>
      <Section title="Delete account" danger>
        <DeleteAccountForm />
      </Section>
    </>
  );
}

export default function AccountSettingsPage() {
  return (
    <Suspense fallback={<div className="surface-card h-96 animate-pulse" aria-busy="true" />}>
      <Account />
    </Suspense>
  );
}
