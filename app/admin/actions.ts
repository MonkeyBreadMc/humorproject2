'use server'

import { createSupabaseServerClient } from '@/lib/supabase-server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

const API_BASE_URL = 'https://api.almostcrackd.ai'
const SUPPORTED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/heic',
])

type PresignedResponse = {
  presignedUrl: string
  cdnUrl: string
}

type UploadImageResponse = {
  imageId: string
}

export async function requireSuperadmin() {
  const supabase = await createSupabaseServerClient()
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError || !user) {
    redirect('/admin')
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('is_superadmin')
    .eq('id', user.id)
    .single()

  if (profileError || profile?.is_superadmin !== true) {
    redirect('/admin')
  }

  return { supabase, user }
}

function formString(formData: FormData, name: string) {
  const value = formData.get(name)
  return typeof value === 'string' ? value.trim() : ''
}

export async function createImage(formData: FormData) {
  const { supabase, user } = await requireSuperadmin()
  const url = formString(formData, 'url')

  if (!url) {
    throw new Error('Image URL is required.')
  }

  const payload = {
    url,
    profile_id: user.id,
    additional_context: formString(formData, 'additional_context') || null,
    image_description: formString(formData, 'image_description') || null,
    celebrity_recognition: '{}',
    is_common_use: formData.get('is_common_use') === 'on',
    is_public: formData.get('is_public') === 'on',
    created_by_user_id: user.id,
    modified_by_user_id: user.id,
  }

  const { error } = await supabase.from('images').insert(payload)

  if (error) {
    throw new Error(error.message)
  }

  revalidatePath('/admin')
  revalidatePath('/admin/images')
}

async function postJson<T>(path: string, accessToken: string, body: unknown) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })
  const payload = await response.json()

  if (!response.ok) {
    const message = payload?.message ?? payload?.error ?? `${path} failed with status ${response.status}.`
    throw new Error(message)
  }

  return payload as T
}

export async function uploadImage(formData: FormData) {
  const { supabase } = await requireSuperadmin()
  const {
    data: { session },
  } = await supabase.auth.getSession()
  const image = formData.get('image')

  if (!session?.access_token) {
    throw new Error('Missing access token.')
  }

  if (!(image instanceof File) || image.size === 0) {
    throw new Error('Choose an image to upload.')
  }

  if (!SUPPORTED_IMAGE_TYPES.has(image.type)) {
    throw new Error('Use a jpeg, png, webp, gif, or heic image.')
  }

  const presigned = await postJson<PresignedResponse>(
    '/pipeline/generate-presigned-url',
    session.access_token,
    { contentType: image.type }
  )

  const uploadResponse = await fetch(presigned.presignedUrl, {
    method: 'PUT',
    headers: {
      'Content-Type': image.type,
    },
    body: image,
  })

  if (!uploadResponse.ok) {
    throw new Error(`Image upload failed with status ${uploadResponse.status}.`)
  }

  await postJson<UploadImageResponse>('/pipeline/upload-image-from-url', session.access_token, {
    imageUrl: presigned.cdnUrl,
    isCommonUse: formData.get('is_common_use') === 'on',
  })

  revalidatePath('/admin')
  revalidatePath('/admin/images')
}

export async function updateImage(formData: FormData) {
  const { supabase, user } = await requireSuperadmin()
  const id = formString(formData, 'id')
  const url = formString(formData, 'url')

  if (!id || !url) {
    throw new Error('Image id and URL are required.')
  }

  const { error } = await supabase
    .from('images')
    .update({
      url,
      additional_context: formString(formData, 'additional_context') || null,
      image_description: formString(formData, 'image_description') || null,
      is_common_use: formData.get('is_common_use') === 'on',
      is_public: formData.get('is_public') === 'on',
      modified_by_user_id: user.id,
    })
    .eq('id', id)

  if (error) {
    throw new Error(error.message)
  }

  revalidatePath('/admin')
  revalidatePath('/admin/images')
}

export async function deleteImage(formData: FormData) {
  const { supabase } = await requireSuperadmin()
  const id = formString(formData, 'id')

  if (!id) {
    throw new Error('Image id is required.')
  }

  const { error } = await supabase.from('images').delete().eq('id', id)

  if (error) {
    throw new Error(error.message)
  }

  revalidatePath('/admin')
  revalidatePath('/admin/images')
}
