import { puter } from './puter'

const IMAGE_TYPES = /^image\//
const VIDEO_TYPES = /^video\//

export function classifyFile(file) {
  if (IMAGE_TYPES.test(file.type)) return 'image'
  if (VIDEO_TYPES.test(file.type)) return 'video'
  return 'document'
}

export function fileToDataUri(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

export async function uploadToPuter(file) {
  const ext = file.name.includes('.') ? file.name.split('.').pop() : 'bin'
  const puterFile = await puter.fs.write(
    `chat_upload_${Date.now()}.${ext}`,
    file,
  )
  return puterFile.path
}

/**
 * Build Puter chat content blocks for a user turn with optional attachments.
 */
export async function buildUserContent(text, attachments = []) {
  const blocks = []

  for (const att of attachments) {
    if (att.kind === 'document') {
      const path = att.puterPath || (await uploadToPuter(att.file))
      blocks.push({ type: 'file', puter_path: path })
      continue
    }

    const dataUri = att.dataUri || (await fileToDataUri(att.file))
    if (att.kind === 'video') {
      blocks.push({ video_url: { url: dataUri } })
    } else {
      blocks.push({ image_url: { url: dataUri } })
    }
  }

  if (text) {
    blocks.push(text)
  }

  if (blocks.length === 0) return ''
  if (blocks.length === 1 && typeof blocks[0] === 'string') return blocks[0]
  return blocks
}

/** Serialize stored messages for the Puter chat API. */
export async function buildChatHistory(messages) {
  const apiMessages = []

  for (const msg of messages) {
    if (msg.role === 'user') {
      const content = await buildUserContent(msg.content, msg.attachments || [])
      apiMessages.push({ role: 'user', content })
      continue
    }

    if (msg.role === 'assistant') {
      const hasImages = msg.images?.length > 0
      if (hasImages) {
        const content = []
        if (msg.content) {
          content.push({ type: 'text', text: msg.content })
        }
        for (const img of msg.images) {
          const block = {
            type: 'image_url',
            image_url: { url: img.url },
          }
          if (img.thoughtSignature) {
            block.thoughtSignature = img.thoughtSignature
          }
          content.push(block)
        }
        apiMessages.push({ role: 'assistant', content })
      } else {
        apiMessages.push({ role: 'assistant', content: msg.content || '' })
      }
    }
  }

  return apiMessages
}

export function createAttachmentFromFile(file) {
  const kind = classifyFile(file)
  const attachment = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    file,
    name: file.name,
    kind,
    previewUrl: kind === 'image' ? URL.createObjectURL(file) : null,
  }
  return attachment
}

export function revokeAttachmentPreview(attachment) {
  if (attachment?.previewUrl) {
    URL.revokeObjectURL(attachment.previewUrl)
  }
}
