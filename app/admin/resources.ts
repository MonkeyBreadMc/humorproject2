export type ResourceField = {
  name: string
  label: string
  input?: 'text' | 'textarea' | 'number' | 'checkbox' | 'url' | 'email'
}

export type ResourceConfig = {
  slug: string
  title: string
  table: string
  mode: 'read' | 'update' | 'crud'
  description: string
  createFields?: ResourceField[]
}

export const resourceConfigs: ResourceConfig[] = [
  {
    slug: 'humor-flavors',
    title: 'Humor Flavors',
    table: 'humor_flavors',
    mode: 'read',
    description: 'Read humor flavor taxonomy records.',
  },
  {
    slug: 'humor-flavor-steps',
    title: 'Humor Flavor Steps',
    table: 'humor_flavor_steps',
    mode: 'read',
    description: 'Read the ordered steps that make up humor flavors.',
  },
  {
    slug: 'humor-mix',
    title: 'Humor Mix',
    table: 'humor_mix',
    mode: 'update',
    description: 'Read and update humor mix rows.',
  },
  {
    slug: 'terms',
    title: 'Terms',
    table: 'terms',
    mode: 'crud',
    description: 'Create, read, update, and delete glossary terms.',
    createFields: [
      { name: 'term', label: 'Term' },
      { name: 'definition', label: 'Definition', input: 'textarea' },
    ],
  },
  {
    slug: 'caption-requests',
    title: 'Caption Requests',
    table: 'caption_requests',
    mode: 'read',
    description: 'Read caption generation request history.',
  },
  {
    slug: 'caption-examples',
    title: 'Caption Examples',
    table: 'caption_examples',
    mode: 'crud',
    description: 'Create, read, update, and delete caption examples.',
    createFields: [
      { name: 'content', label: 'Content', input: 'textarea' },
    ],
  },
  {
    slug: 'llm-models',
    title: 'LLM Models',
    table: 'llm_models',
    mode: 'crud',
    description: 'Create, read, update, and delete model records.',
    createFields: [
      { name: 'name', label: 'Name' },
      { name: 'model_name', label: 'Model name' },
      { name: 'llm_provider_id', label: 'Provider id', input: 'number' },
    ],
  },
  {
    slug: 'llm-providers',
    title: 'LLM Providers',
    table: 'llm_providers',
    mode: 'crud',
    description: 'Create, read, update, and delete provider records.',
    createFields: [
      { name: 'name', label: 'Name' },
    ],
  },
  {
    slug: 'llm-prompt-chains',
    title: 'LLM Prompt Chains',
    table: 'llm_prompt_chains',
    mode: 'read',
    description: 'Read generated prompt chain records.',
  },
  {
    slug: 'llm-responses',
    title: 'LLM Responses',
    table: 'llm_responses',
    mode: 'read',
    description: 'Read model response records.',
  },
  {
    slug: 'allowed-signup-domains',
    title: 'Allowed Signup Domains',
    table: 'allowed_signup_domains',
    mode: 'crud',
    description: 'Create, read, update, and delete allowed signup domains.',
    createFields: [
      { name: 'domain', label: 'Domain' },
    ],
  },
  {
    slug: 'whitelisted-email-addresses',
    title: 'Whitelisted E-mail Addresses',
    table: 'whitelisted_email_addresses',
    mode: 'crud',
    description: 'Create, read, update, and delete signup e-mail allowlist entries.',
    createFields: [
      { name: 'email', label: 'E-mail address', input: 'email' },
    ],
  },
]

export function getResourceConfig(slug: string) {
  return resourceConfigs.find((config) => config.slug === slug)
}

export function editableColumns(row: Record<string, unknown>) {
  return Object.keys(row).filter(
    (key) =>
      key !== 'id' &&
      key !== 'created_datetime_utc' &&
      key !== 'created_by_user_id' &&
      key !== 'modified_datetime_utc' &&
      key !== 'modified_by_user_id'
  )
}
