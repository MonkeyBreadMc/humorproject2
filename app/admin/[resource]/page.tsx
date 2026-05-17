import {
  createResourceRow,
  deleteResourceRow,
  updateResourceRow,
} from '@/app/admin/resource-actions'
import { editableColumns, getResourceConfig } from '@/app/admin/resources'
import { createSupabaseServerClient } from '@/lib/supabase-server'
import { notFound } from 'next/navigation'

type Row = Record<string, unknown> & {
  id?: string | number
}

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

function valueType(value: unknown) {
  if (typeof value === 'boolean') {
    return 'boolean'
  }

  if (typeof value === 'number') {
    return 'number'
  }

  if (typeof value === 'object' && value !== null) {
    return 'json'
  }

  return 'string'
}

function EditInput({ name, value }: { name: string; value: unknown }) {
  if (typeof value === 'boolean') {
    return (
      <label className="admin-check">
        <input defaultChecked={value} name={name} type="checkbox" />
        {name}
      </label>
    )
  }

  if (String(value ?? '').length > 90 || typeof value === 'object') {
    return (
      <label>
        {name}
        <textarea name={name} rows={3} defaultValue={displayValue(value)} />
      </label>
    )
  }

  return (
    <label>
      {name}
      <input name={name} defaultValue={value === null || value === undefined ? '' : String(value)} />
    </label>
  )
}

export default async function AdminResourcePage({
  params,
}: {
  params: Promise<{ resource: string }>
}) {
  const { resource } = await params
  const config = getResourceConfig(resource)

  if (!config) {
    notFound()
  }

  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase
    .from(config.table)
    .select('*')
    .limit(100)
    .returns<Row[]>()

  if (error) {
    return (
      <div className="admin-stack">
        <header className="admin-page-header">
          <div>
            <p className="admin-kicker">{config.mode === 'read' ? 'Read-only' : 'Managed table'}</p>
            <h2>{config.title}</h2>
          </div>
        </header>
        <p className="admin-error">
          Error loading <code>{config.table}</code>: {error.message}
        </p>
      </div>
    )
  }

  const rows = data ?? []
  const columns = Array.from(
    new Set([
      'id',
      ...rows.flatMap((row) => Object.keys(row)).filter((column) => column !== 'id'),
      ...(config.createFields?.map((field) => field.name) ?? []),
    ])
  ).slice(0, 14)

  return (
    <div className="admin-stack">
      <header className="admin-page-header">
        <div>
          <p className="admin-kicker">
            {config.mode === 'read' ? 'Read-only' : config.mode === 'update' ? 'Read / update' : 'CRUD'}
          </p>
          <h2>{config.title}</h2>
          <p className="admin-muted">{config.description}</p>
        </div>
      </header>

      {config.mode === 'crud' && config.createFields?.length ? (
        <section className="admin-panel">
          <h3>Create {config.title}</h3>
          <form action={createResourceRow} className="admin-form admin-form-grid">
            <input name="resource" type="hidden" value={config.slug} />
            {config.createFields.map((field) => (
              <label className={field.input === 'textarea' ? 'admin-form-wide' : undefined} key={field.name}>
                {field.label}
                {field.input === 'textarea' ? (
                  <textarea name={field.name} rows={3} />
                ) : field.input === 'checkbox' ? (
                  <input name={field.name} type="checkbox" />
                ) : (
                  <input name={field.name} type={field.input ?? 'text'} />
                )}
              </label>
            ))}
            <button className="admin-button admin-button-primary" type="submit">
              Create
            </button>
          </form>
        </section>
      ) : null}

      <section className="admin-panel">
        <p className="admin-muted">
          {rows.length} rows loaded from <code>{config.table}</code>.
        </p>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                {columns.map((column) => (
                  <th key={column}>{column}</th>
                ))}
                {config.mode !== 'read' ? <th>Manage</th> : null}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => {
                const rowId = row.id ?? index
                const keys = editableColumns(row)

                return (
                  <tr key={String(rowId)}>
                    {columns.map((column) => (
                      <td key={column}>{displayValue(row[column])}</td>
                    ))}
                    {config.mode !== 'read' ? (
                      <td>
                        <details className="admin-row-editor">
                          <summary>Edit</summary>
                          <form action={updateResourceRow} className="admin-form">
                            <input name="resource" type="hidden" value={config.slug} />
                            <input name="id" type="hidden" value={String(row.id ?? '')} />
                            <input name="keys" type="hidden" value={keys.join(',')} />
                            {keys.map((key) => (
                              <div key={key}>
                                <input name={`type:${key}`} type="hidden" value={valueType(row[key])} />
                                <EditInput name={key} value={row[key]} />
                              </div>
                            ))}
                            <button className="admin-button admin-button-primary" type="submit">
                              Save
                            </button>
                          </form>
                          {config.mode === 'crud' ? (
                            <form action={deleteResourceRow}>
                              <input name="resource" type="hidden" value={config.slug} />
                              <input name="id" type="hidden" value={String(row.id ?? '')} />
                              <button className="admin-button admin-button-danger" type="submit">
                                Delete
                              </button>
                            </form>
                          ) : null}
                        </details>
                      </td>
                    ) : null}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
