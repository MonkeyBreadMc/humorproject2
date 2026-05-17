import { createSupabaseServerClient } from '@/lib/supabase-server'
import Link from 'next/link'

type Caption = {
  id: string
  content: string
  like_count: number | null
  created_datetime_utc: string
}

type ImageRow = {
  id: string
  url: string
  is_common_use: boolean | null
  is_public: boolean | null
  created_datetime_utc: string
}

function percent(part: number, whole: number) {
  if (whole === 0) {
    return '0%'
  }

  return `${Math.round((part / whole) * 100)}%`
}

export default async function AdminDashboardPage() {
  const supabase = await createSupabaseServerClient()

  const [
    imageCount,
    captionCount,
    profileCount,
    voteCount,
    publicImages,
    commonImages,
    featuredCaptions,
    recentImages,
    topCaptions,
  ] = await Promise.all([
    supabase.from('images').select('id', { count: 'exact', head: true }),
    supabase.from('captions').select('id', { count: 'exact', head: true }),
    supabase.from('profiles').select('id', { count: 'exact', head: true }),
    supabase.from('caption_votes').select('id', { count: 'exact', head: true }),
    supabase.from('images').select('id', { count: 'exact', head: true }).eq('is_public', true),
    supabase.from('images').select('id', { count: 'exact', head: true }).eq('is_common_use', true),
    supabase.from('captions').select('id', { count: 'exact', head: true }).eq('is_featured', true),
    supabase
      .from('images')
      .select('id, url, is_common_use, is_public, created_datetime_utc')
      .order('created_datetime_utc', { ascending: false })
      .limit(6)
      .returns<ImageRow[]>(),
    supabase
      .from('captions')
      .select('id, content, like_count, created_datetime_utc')
      .order('like_count', { ascending: false, nullsFirst: false })
      .limit(5)
      .returns<Caption[]>(),
  ])

  const totalImages = imageCount.count ?? 0
  const totalCaptions = captionCount.count ?? 0
  const totalProfiles = profileCount.count ?? 0
  const totalVotes = voteCount.count ?? 0
  const publicImageCount = publicImages.count ?? 0
  const commonImageCount = commonImages.count ?? 0
  const featuredCaptionCount = featuredCaptions.count ?? 0
  const captionsPerImage = totalImages ? (totalCaptions / totalImages).toFixed(1) : '0.0'
  const votesPerCaption = totalCaptions ? (totalVotes / totalCaptions).toFixed(1) : '0.0'

  return (
    <div className="admin-stack">
      <header className="admin-page-header">
        <div>
          <p className="admin-kicker">Database pulse</p>
          <h2>What is happening in the caption lab?</h2>
        </div>
        <Link className="admin-button admin-button-primary" href="/admin/images">
          Manage images
        </Link>
      </header>

      <section className="admin-stat-grid" aria-label="Admin statistics">
        <article className="admin-stat admin-stat-hot">
          <span>{totalCaptions}</span>
          <p>captions written</p>
        </article>
        <article className="admin-stat">
          <span>{totalImages}</span>
          <p>images in the set</p>
        </article>
        <article className="admin-stat">
          <span>{totalProfiles}</span>
          <p>profiles available</p>
        </article>
        <article className="admin-stat">
          <span>{totalVotes}</span>
          <p>caption votes cast</p>
        </article>
      </section>

      <section className="admin-insight-grid">
        <article className="admin-panel">
          <h3>Content mix</h3>
          <div className="admin-meter-row">
            <span>Public images</span>
            <strong>{percent(publicImageCount, totalImages)}</strong>
          </div>
          <div className="admin-meter">
            <span style={{ width: percent(publicImageCount, totalImages) }} />
          </div>
          <div className="admin-meter-row">
            <span>Common-use images</span>
            <strong>{percent(commonImageCount, totalImages)}</strong>
          </div>
          <div className="admin-meter">
            <span style={{ width: percent(commonImageCount, totalImages) }} />
          </div>
          <div className="admin-micro-grid">
            <p>
              <strong>{captionsPerImage}</strong>
              captions per image
            </p>
            <p>
              <strong>{votesPerCaption}</strong>
              votes per caption
            </p>
            <p>
              <strong>{featuredCaptionCount}</strong>
              featured captions
            </p>
          </div>
        </article>

        <article className="admin-panel">
          <h3>Top caption leaderboard</h3>
          <ol className="admin-ranked-list">
            {topCaptions.data?.map((caption) => (
              <li key={caption.id}>
                <span>{caption.content}</span>
                <strong>{caption.like_count ?? 0}</strong>
              </li>
            ))}
          </ol>
        </article>
      </section>

      <section className="admin-panel">
        <div className="admin-section-heading">
          <h3>Newest images</h3>
          <Link href="/admin/images">View all</Link>
        </div>
        <div className="admin-image-strip">
          {recentImages.data?.map((image) => (
            <figure key={image.id}>
              <img alt="" src={image.url} />
              <figcaption>
                {image.is_public ? 'Public' : 'Private'} &middot;{' '}
                {new Date(image.created_datetime_utc).toLocaleDateString()}
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
    </div>
  )
}
