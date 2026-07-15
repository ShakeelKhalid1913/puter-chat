export const CHAT_FALLBACK_MODELS = [
  { id: 'claude-sonnet-5', provider: 'claude', name: 'Claude Sonnet 5' },
  { id: 'claude-haiku-4-5', provider: 'claude', name: 'Claude Haiku 4.5' },
  { id: 'claude-opus-4-8', provider: 'claude', name: 'Claude Opus 4.8' },
  { id: 'gpt-5.4-nano', provider: 'openai', name: 'GPT-5.4 Nano' },
  { id: 'openai/gpt-5.5', provider: 'openai', name: 'GPT-5.5' },
  { id: 'google/gemini-3.5-flash', provider: 'google', name: 'Gemini 3.5 Flash' },
  { id: 'gemini-3.1-flash-lite', provider: 'google', name: 'Gemini 3.1 Flash Lite' },
  { id: 'x-ai/grok-4.5', provider: 'x-ai', name: 'Grok 4.5' },
  { id: 'deepseek/deepseek-v4-pro', provider: 'deepseek', name: 'DeepSeek V4 Pro' },
  { id: 'meta-llama/llama-4-maverick', provider: 'meta-llama', name: 'Llama 4 Maverick' },
]

/**
 * Always include these — aliases like nano-banana may not appear in listModels,
 * but Puter maps them for txt2img.
 */
export const IMAGE_SEED_MODELS = [
  { id: 'nano-banana', provider: 'gemini', name: 'Nano Banana' },
  { id: 'nano-banana-pro', provider: 'gemini', name: 'Nano Banana Pro' },
  { id: 'gpt-image-1-mini', provider: 'openai', name: 'GPT Image Mini' },
  { id: 'gpt-image-1', provider: 'openai', name: 'GPT Image 1' },
  { id: 'gpt-image-1.5', provider: 'openai', name: 'GPT Image 1.5' },
  { id: 'gpt-image-2', provider: 'openai', name: 'GPT Image 2' },
  { id: 'grok-imagine-image', provider: 'xai', name: 'Grok Imagine' },
  { id: 'black-forest-labs/flux-schnell', provider: 'replicate', name: 'FLUX Schnell' },
]

/** Gemini models that return images via puter.ai.chat() (not only txt2img). */
export const IMAGE_CHAT_MODEL_IDS = new Set([
  'gemini-2.5-flash-image',
  'gemini-2.5-flash-image-preview',
  'gemini-3-pro-image-preview',
  'gemini-3.1-flash-image-preview',
])

/** Match image-generation style ids/names (and common aliases not containing "image"). */
const IMAGE_KEYWORDS = [
  'image',
  'img',
  'flux',
  'dall-e',
  'dalle',
  'nano-banana',
  'imagine',
  'imagen',
  'stable-diffusion',
  'sdxl',
  'txt2img',
  'midjourney',
  'recraft',
  'ideogram',
  'lucid-origin',
  'phoenix-1',
]

function modelSearchText(model) {
  const parts = [
    model.id,
    model.name,
    model.provider,
    ...(Array.isArray(model.aliases) ? model.aliases : []),
  ]
  return parts.filter(Boolean).join(' ').toLowerCase()
}

/** True if id/name/aliases look like an image-generation model. */
export function looksLikeImageModel(model) {
  if (!model?.id) return false
  const hay = modelSearchText(model)
  return IMAGE_KEYWORDS.some((kw) => hay.includes(kw))
}

/**
 * Build Image-mode list from live Puter models + seed aliases.
 * Dedupes by id; prefers live metadata when both exist.
 */
export function filterImageModels(allModels = []) {
  const byId = new Map()

  for (const seed of IMAGE_SEED_MODELS) {
    byId.set(seed.id, seed)
  }

  for (const model of allModels) {
    if (!model?.id) continue
    if (!looksLikeImageModel(model) && !IMAGE_SEED_MODELS.some((s) => s.id === model.id)) {
      continue
    }
    byId.set(model.id, {
      ...byId.get(model.id),
      ...model,
      name: model.name || byId.get(model.id)?.name || model.id,
    })
  }

  return Array.from(byId.values()).sort((a, b) => {
    const pa = (a.provider || '').localeCompare(b.provider || '')
    if (pa !== 0) return pa
    return (a.name || a.id).localeCompare(b.name || b.id)
  })
}

export function isImageChatModel(modelId) {
  if (!modelId) return false
  if (IMAGE_CHAT_MODEL_IDS.has(modelId)) return true
  // Gemini flash/pro *-image* chat variants often return images via chat()
  const id = modelId.toLowerCase()
  return (
    (id.includes('gemini') || id.includes('google/')) &&
    id.includes('image') &&
    !id.includes('gpt-image')
  )
}
