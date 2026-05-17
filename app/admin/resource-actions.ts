'use server'

import { requireSuperadmin } from '@/app/admin/actions'
import { getResourceConfig } from '@/app/admin/resources'
import { revalidatePath } from 'next/cache'

function valueFromForm(formData: FormData, key: string, currentValue?: unknown) {
  if (typeof currentValue === 'boolean') {
    return formData.get(key) === 'on'
  }

  const value = formData.get(key)

  if (value === null) {
    return null
  }

  if (typeof currentValue === 'number') {
    const numberValue = Number(value)
    return Number.isFinite(numberValue) ? numberValue : null
  }

  if (value instanceof File) {
    return null
  }

  const trimmed = value.trim()

  if (typeof currentValue === 'object' && currentValue !== null) {
    try {
      return trimmed === '' ? null : JSON.parse(trimmed)
    } catch {
      return currentValue
    }
  }

  return trimmed === '' ? null : trimmed
}

function assertWritableResource(slug: string) {
  const config = getResourceConfig(slug)

  if (!config || config.mode === 'read') {
    throw new Error('This resource is read-only.')
  }

  return config
}

export async function createResourceRow(formData: FormData) {
  const { supabase, user } = await requireSuperadmin()
  const slug = String(formData.get('resource') ?? '')
  const config = assertWritableResource(slug)
  const payload: Record<string, unknown> = {}

  for (const field of config.createFields ?? []) {
    payload[field.name] = field.input === 'checkbox' ? formData.get(field.name) === 'on' : valueFromForm(formData, field.name)
  }

  payload.created_by_user_id = user.id
  payload.modified_by_user_id = user.id

  const { error } = await supabase.from(config.table).insert(payload)

  if (error) {
    throw new Error(error.message)
  }

  revalidatePath(`/admin/${config.slug}`)
}

export async function updateResourceRow(formData: FormData) {
  const { supabase, user } = await requireSuperadmin()
  const slug = String(formData.get('resource') ?? '')
  const id = String(formData.get('id') ?? '')
  const keys = String(formData.get('keys') ?? '')
    .split(',')
    .map((key) => key.trim())
    .filter(Boolean)
  const config = assertWritableResource(slug)
  const payload: Record<string, unknown> = {}

  if (!id) {
    throw new Error('Missing row id.')
  }

  for (const key of keys) {
    const currentType = formData.get(`type:${key}`)
    const currentValue =
      currentType === 'boolean' ? false : currentType === 'number' ? 0 : currentType === 'json' ? {} : undefined
    payload[key] = valueFromForm(formData, key, currentValue)
  }

  payload.modified_by_user_id = user.id

  const { error } = await supabase.from(config.table).update(payload).eq('id', id)

  if (error) {
    throw new Error(error.message)
  }

  revalidatePath(`/admin/${config.slug}`)
}

export async function deleteResourceRow(formData: FormData) {
  const { supabase } = await requireSuperadmin()
  const slug = String(formData.get('resource') ?? '')
  const id = String(formData.get('id') ?? '')
  const config = assertWritableResource(slug)

  if (!id) {
    throw new Error('Missing row id.')
  }

  const { error } = await supabase.from(config.table).delete().eq('id', id)

  if (error) {
    throw new Error(error.message)
  }

  revalidatePath(`/admin/${config.slug}`)
}
