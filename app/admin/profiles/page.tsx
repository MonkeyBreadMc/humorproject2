import { createSupabaseServerClient } from '@/lib/supabase-server'

type ProfileRow = Record<string, unknown> & {
  id: string
  is_superadmin?: boolean | null
  created_datetime_utc?: string | null
}

const preferredColumns = ['id', 'email', 'username', 'full_name', 'display_name', 'is_superadmin', 'created_datetime_utc']

function displayValue(value: unknown) {
  if (value === null || value === undefined) {
    return '--'
  }

  if (typeof value === 'boolean') {
    return value ? 'true' : 'false'
  }

  if (typeof value === 'object') {
    return JSON.stringify(value)
  }

  return String(value)
}

export default async function AdminProfilesPage() {
  const supabase = await createSupabaseServerClient()
  const { data: profiles, error } = await supabase
    .from('profiles')
    .select('*')
    .limit(100)
    .returns<ProfileRow[]>()

  if (error) {
    return <p className="admin-error">Error loading profiles: {error.message}</p>
  }

  const availableColumns = preferredColumns.filter((column) =>
    profiles?.some((profile) => Object.prototype.hasOwnProperty.call(profile, column))
  )

  return (
    <div className="admin-stack">
      <header className="admin-page-header">
        <div>
          <p className="admin-kicker">Read-only</p>
          <h2>Profiles</h2>
        </div>
      </header>

      <section className="admin-panel">
        <p className="admin-muted">
          {profiles?.length ?? 0} profiles loaded. This page intentionally reads profiles only.
        </p>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                {availableColumns.map((column) => (
                  <th key={column}>{column}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {profiles?.map((profile) => (
                <tr key={profile.id}>
                  {availableColumns.map((column) => (
                    <td key={column}>{displayValue(profile[column])}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
