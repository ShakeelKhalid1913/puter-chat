import puter from '@heyputer/puter.js'

export { puter }

/** Extract assistant text from Puter chat responses (stream chunk or full). */
export function extractText(payload) {
  if (payload == null) return ''
  if (typeof payload === 'string') return payload
  if (typeof payload.text === 'string') return payload.text
  if (typeof payload.message === 'string') return payload.message

  const content = payload.message?.content
  if (typeof content === 'string') return content
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === 'string') return part
        if (part?.type === 'text' && part.text) return part.text
        if (typeof part?.text === 'string') return part.text
        return ''
      })
      .join('')
  }

  return ''
}

/** Extract image(s) from a stream chunk or full chat response. */
export function extractImages(payload) {
  const images = []

  if (payload?.image?.image_url?.url) {
    images.push({
      url: payload.image.image_url.url,
      thoughtSignature: payload.image.thoughtSignature,
    })
  }

  const messageImages = payload?.message?.images
  if (Array.isArray(messageImages)) {
    for (const img of messageImages) {
      const url = img?.image_url?.url
      if (url) {
        images.push({
          url,
          thoughtSignature: img.thoughtSignature,
        })
      }
    }
  }

  return images
}

/** Format model cost (usd-cents per tokens) as a short label. */
export function formatCost(cost) {
  if (!cost) return null
  const per = cost.tokens ?? 1_000_000
  const input = cost.input ?? 0
  const output = cost.output ?? 0
  if (input === 0 && output === 0) return 'Free'
  const unit = per >= 1_000_000 ? 'M' : per >= 1000 ? 'K' : ''
  const denom = per >= 1_000_000 ? per / 1_000_000 : per >= 1000 ? per / 1000 : per
  const inDollars = (input / 100).toFixed(2)
  const outDollars = (output / 100).toFixed(2)
  return `$${inDollars}/$${outDollars} per ${denom}${unit} tok`
}

export function modelDisplayName(model) {
  return model.name || model.id || 'Unknown model'
}
