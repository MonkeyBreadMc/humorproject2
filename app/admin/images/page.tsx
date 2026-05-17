import { createImage, deleteImage, updateImage, uploadImage } from '@/app/admin/actions'
import { createSupabaseServerClient } from '@/lib/supabase-server'

type ImageRow = {
  id: string
  url: string
  is_common_use: boolean | null
  is_public: boolean | null
  additional_context: string | null
  image_description: string | null
  profile_id: string | null
  created_datetime_utc: string
}

export default async function AdminImagesPage() {
  const supabase = await createSupabaseServerClient()
  const { data: images, error } = await supabase
    .from('images')
    .select(
      'id, url, is_common_use, is_public, additional_context, image_description, profile_id, created_datetime_utc'
    )
    .order('created_datetime_utc', { ascending: false })
    .limit(40)
    .returns<ImageRow[]>()

  if (error) {
    return <p className="admin-error">Error loading images: {error.message}</p>
  }

  return (
    <div className="admin-stack">
      <header className="admin-page-header">
        <div>
          <p className="admin-kicker">CRUD workspace</p>
          <h2>Images</h2>
        </div>
      </header>

      <section className="admin-panel">
        <h3>Upload new image</h3>
        <form action={uploadImage} className="admin-form">
          <label>
            Image file
            <input accept="image/jpeg,image/jpg,image/png,image/webp,image/gif,image/heic" name="image" required type="file" />
          </label>
          <label className="admin-check">
            <input name="is_common_use" type="checkbox" />
            Common use
          </label>
          <button className="admin-button admin-button-primary" type="submit">
            Upload image
          </button>
        </form>
      </section>

      <section className="admin-panel">
        <h3>Create image</h3>
        <form action={createImage} className="admin-form admin-form-grid">
          <label>
            Image URL
            <input name="url" placeholder="https://..." required type="url" />
          </label>
          <label>
            Additional context
            <input name="additional_context" placeholder="Optional context for captioning" />
          </label>
          <label className="admin-form-wide">
            Image description
            <textarea name="image_description" placeholder="Optional description" rows={3} />
          </label>
          <label className="admin-check">
            <input name="is_public" type="checkbox" />
            Public
          </label>
          <label className="admin-check">
            <input name="is_common_use" type="checkbox" />
            Common use
          </label>
          <button className="admin-button admin-button-primary" type="submit">
            Create image
          </button>
        </form>
      </section>

      <section className="admin-image-list">
        {images?.map((image) => (
          <article className="admin-image-editor" key={image.id}>
            <img alt="" src={image.url} />
            <form action={updateImage} className="admin-form">
              <input name="id" type="hidden" value={image.id} />
              <label>
                Image URL
                <input name="url" required type="url" defaultValue={image.url} />
              </label>
              <label>
                Additional context
                <input name="additional_context" defaultValue={image.additional_context ?? ''} />
              </label>
              <label>
                Image description
                <textarea name="image_description" defaultValue={image.image_description ?? ''} rows={4} />
              </label>
              <div className="admin-form-row">
                <label className="admin-check">
                  <input defaultChecked={image.is_public === true} name="is_public" type="checkbox" />
                  Public
                </label>
                <label className="admin-check">
                  <input
                    defaultChecked={image.is_common_use === true}
                    name="is_common_use"
                    type="checkbox"
                  />
                  Common use
                </label>
              </div>
              <p className="admin-muted">
                Owner {image.profile_id ?? 'unknown'} &middot;{' '}
                {new Date(image.created_datetime_utc).toLocaleDateString()}
              </p>
              <div className="admin-form-actions">
                <button className="admin-button admin-button-primary" type="submit">
                  Save changes
                </button>
              </div>
            </form>
            <form action={deleteImage}>
              <input name="id" type="hidden" value={image.id} />
              <button className="admin-button admin-button-danger" type="submit">
                Delete image
              </button>
            </form>
          </article>
        ))}
      </section>
    </div>
  )
}
