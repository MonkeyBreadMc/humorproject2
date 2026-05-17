'use server'

import { createSupabaseServerClient } from '@/lib/supabase-server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

async function requireSuperadmin() {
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
