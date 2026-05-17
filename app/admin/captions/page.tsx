import { createSupabaseServerClient } from '@/lib/supabase-server'

type CaptionRow = {
  id: string
  content: string
  like_count: number | null
  is_public: boolean | null
  is_featured: boolean | null
  image_id: string | null
  profile_id: string | null
  created_datetime_utc: string
}

export default async function AdminCaptionsPage() {
  const supabase = await createSupabaseServerClient()
  const { data: captions, error } = await supabase
    .from('captions')
    .select('id, content, like_count, is_public, is_featured, image_id, profile_id, created_datetime_utc')
    .order('created_datetime_utc', { ascending: false })
    .limit(100)
    .returns<CaptionRow[]>()

  if (error) {
    return <p className="admin-error">Error loading captions: {error.message}</p>
  }

  return (
    <div className="admin-stack">
      <header className="admin-page-header">
        <div>
          <p className="admin-kicker">Read-only</p>
          <h2>Captions</h2>
        </div>
      </header>

      <section className="admin-caption-grid">
        {captions?.map((caption) => (
          <article className="admin-caption-card" key={caption.id}>
            <p>{caption.content}</p>
            <dl>
              <div>
                <dt>Likes</dt>
                <dd>{caption.like_count ?? 0}</dd>
              </div>
              <div>
                <dt>Public</dt>
                <dd>{caption.is_public ? 'Yes' : 'No'}</dd>
              </div>
              <div>
                <dt>Featured</dt>
                <dd>{caption.is_featured ? 'Yes' : 'No'}</dd>
              </div>
              <div>
                <dt>Created</dt>
                <dd>{new Date(caption.created_datetime_utc).toLocaleDateString()}</dd>
              </div>
            </dl>
            <p className="admin-muted">Image {caption.image_id ?? 'unknown'}</p>
            <p className="admin-muted">Profile {caption.profile_id ?? 'unknown'}</p>
          </article>
        ))}
      </section>
    </div>
  )
}
