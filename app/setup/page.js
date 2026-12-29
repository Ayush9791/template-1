import Link from "next/link";

export default function SetupPage() {
  return (
    <main className="auth-wrap">
      <section className="auth-card">
        <Link className="brand" href="/">
          <span className="brand-mark">+</span>Pharmacy Manager
        </Link>
        <h1>Owner onboarding is restricted</h1>
        <p className="muted">
          Public owner registration is disabled. This prevents unverified users from creating pharmacy workspaces.
        </p>
        <div className="notice">
          Ask the platform administrator to provision the first owner account through the Supabase dashboard.
          Staff accounts should only be added through a verified invitation process.
        </div>
        <p style={{ marginTop: 20 }}>
          <Link href="/login" className="text-btn">Return to staff sign in</Link>
        </p>
      </section>
    </main>
  );
}
