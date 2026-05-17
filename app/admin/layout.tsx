import { signInWithGoogle, signOut } from '@/app/actions'
import { resourceConfigs } from '@/app/admin/resources'
import { createSupabaseServerClient } from '@/lib/supabase-server'
import Link from 'next/link'

async function getAdminSession() {
  const supabase = await createSupabaseServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { user: null, isSuperadmin: false }
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('is_superadmin')
    .eq('id', user.id)
    .single()

  return { user, isSuperadmin: profile?.is_superadmin === true }
}

export default async function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const { user, isSuperadmin } = await getAdminSession()

  if (!user) {
    return (
      <main className="admin-gate">
        <section className="admin-gate-card">
          <p className="admin-kicker">Humor Study Admin</p>
          <h1>Google sign-in required</h1>
          <p>
            Admin pages are only available after Google login and a matching profile with
            <code> is_superadmin=true</code>.
          </p>
          <form action={signInWithGoogle}>
            <input name="next" type="hidden" value="/admin" />
            <button className="admin-button admin-button-primary" type="submit">
              Sign in with Google
            </button>
          </form>
        </section>
      </main>
    )
  }

  if (!isSuperadmin) {
    return (
      <main className="admin-gate">
        <section className="admin-gate-card">
          <p className="admin-kicker">Access blocked</p>
          <h1>Superadmin profile required</h1>
          <p>
            You are signed in as {user.email}, but your row in <code>profiles</code> is not marked
            as a superadmin.
          </p>
          <p>
            To avoid changing RLS policies, grant access by updating your own profile row in
            Supabase with the project dashboard or SQL editor: set <code>is_superadmin=true</code>
            where <code>id</code> matches this Google auth user id.
          </p>
          <p className="admin-muted">Auth user id: {user.id}</p>
          <form action={signOut}>
            <button className="admin-button" type="submit">
              Sign out
            </button>
          </form>
        </section>
      </main>
    )
  }

  return (
    <main className="admin-shell">
      <aside className="admin-sidebar">
        <div>
          <p className="admin-kicker">Humor Study</p>
          <h1>Admin</h1>
          <p className="admin-muted">{user.email}</p>
        </div>
        <nav className="admin-nav" aria-label="Admin navigation">
          <Link href="/admin">Dashboard</Link>
          <Link href="/admin/profiles">Profiles</Link>
          <Link href="/admin/images">Images</Link>
          <Link href="/admin/captions">Captions</Link>
          {resourceConfigs.map((resource) => (
            <Link href={`/admin/${resource.slug}`} key={resource.slug}>
              {resource.title}
            </Link>
          ))}
          <Link href="/">Public app</Link>
        </nav>
        <form action={signOut}>
          <button className="admin-button" type="submit">
            Sign out
          </button>
        </form>
      </aside>
      <section className="admin-content">{children}</section>
    </main>
  )
}
