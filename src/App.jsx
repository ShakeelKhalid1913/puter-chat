import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import MessageContent from './components/MessageContent'
import {
  buildChatHistory,
  createAttachmentFromFile,
  fileToDataUri,
  revokeAttachmentPreview,
} from './lib/attachments'
import {
  CHAT_FALLBACK_MODELS,
  filterImageModels,
  isImageChatModel,
} from './lib/models'
import {
  extractImages,
  extractText,
  formatCost,
  modelDisplayName,
  puter,
} from './lib/puter'
import './App.css'

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

export default function App() {
  const [mode, setMode] = useState('chat')
  const [models, setModels] = useState([])
  const [modelsLoading, setModelsLoading] = useState(true)
  const [modelsError, setModelsError] = useState(null)
  const [selectedModel, setSelectedModel] = useState('claude-sonnet-5')
  const [providerFilter, setProviderFilter] = useState('all')
  const [modelQuery, setModelQuery] = useState('')
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [attachments, setAttachments] = useState([])
  const [isStreaming, setIsStreaming] = useState(false)
  const [error, setError] = useState(null)

  const bottomRef = useRef(null)
  const fileInputRef = useRef(null)

  useEffect(() => {
    let cancelled = false

    async function loadModels() {
      setModelsLoading(true)
      setModelsError(null)
      try {
        const list = await puter.ai.listModels()
        if (cancelled) return
        const chatModels = (Array.isArray(list) ? list : [])
          .filter((m) => m?.id)
          .sort((a, b) => {
            const pa = (a.provider || '').localeCompare(b.provider || '')
            if (pa !== 0) return pa
            return (a.name || a.id).localeCompare(b.name || b.id)
          })

        if (chatModels.length === 0) {
          setModels(CHAT_FALLBACK_MODELS)
          setSelectedModel(CHAT_FALLBACK_MODELS[0].id)
        } else {
          setModels(chatModels)
          const preferred =
            chatModels.find((m) => m.id === 'claude-sonnet-5') ||
            chatModels.find((m) => m.id.includes('sonnet')) ||
            chatModels[0]
          setSelectedModel(preferred.id)
        }
      } catch (err) {
        if (cancelled) return
        console.warn('listModels failed, using fallback list', err)
        setModels(CHAT_FALLBACK_MODELS)
        setSelectedModel(CHAT_FALLBACK_MODELS[0].id)
        setModelsError('Could not fetch live models — showing a starter list.')
      } finally {
        if (!cancelled) setModelsLoading(false)
      }
    }

    loadModels()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isStreaming])

  useEffect(() => {
    return () => {
      attachments.forEach(revokeAttachmentPreview)
    }
  }, [attachments])

  const imageModels = useMemo(() => filterImageModels(models), [models])

  const sidebarModels = useMemo(() => {
    return mode === 'image' ? imageModels : models
  }, [mode, models, imageModels])

  const providers = useMemo(() => {
    const set = new Set(sidebarModels.map((m) => m.provider || 'other'))
    return ['all', ...Array.from(set).sort()]
  }, [sidebarModels])

  const filteredModels = useMemo(() => {
    const q = modelQuery.trim().toLowerCase()
    return sidebarModels.filter((m) => {
      if (providerFilter !== 'all' && (m.provider || 'other') !== providerFilter) {
        return false
      }
      if (!q) return true
      const hay = `${m.id} ${m.name || ''} ${m.provider || ''}`.toLowerCase()
      return hay.includes(q)
    })
  }, [sidebarModels, modelQuery, providerFilter])

  const activeModel = useMemo(
    () => sidebarModels.find((m) => m.id === selectedModel) || { id: selectedModel },
    [sidebarModels, selectedModel],
  )

  const switchMode = useCallback(
    (nextMode) => {
      if (isStreaming || nextMode === mode) return
      setMode(nextMode)
      setProviderFilter('all')
      setModelQuery('')
      setError(null)
      if (nextMode === 'image') {
        const preferred =
          imageModels.find((m) => m.id === 'nano-banana') ||
          imageModels.find((m) => /gpt-image/i.test(m.id)) ||
          imageModels[0]
        if (preferred) setSelectedModel(preferred.id)
      } else if (models.length) {
        const preferred =
          models.find((m) => m.id === 'claude-sonnet-5') ||
          models.find((m) => m.id.includes('sonnet')) ||
          models[0]
        setSelectedModel(preferred.id)
      }
    },
    [imageModels, isStreaming, mode, models],
  )

  const clearChat = useCallback(() => {
    if (isStreaming) return
    attachments.forEach(revokeAttachmentPreview)
    messages.forEach((m) => (m.attachments || []).forEach(revokeAttachmentPreview))
    setAttachments([])
    setMessages([])
    setError(null)
  }, [attachments, isStreaming, messages])

  const addFiles = useCallback((fileList) => {
    const files = Array.from(fileList || [])
    if (!files.length) return
    setAttachments((prev) => [...prev, ...files.map(createAttachmentFromFile)])
  }, [])

  const removeAttachment = useCallback((id) => {
    setAttachments((prev) => {
      const target = prev.find((a) => a.id === id)
      revokeAttachmentPreview(target)
      return prev.filter((a) => a.id !== id)
    })
  }, [])

  const sendChat = useCallback(
    async (historyMessages, assistantId) => {
      const historyForApi = await buildChatHistory(historyMessages)
      const chatOptions = {
        model: selectedModel,
        stream: true,
      }

      if (isImageChatModel(selectedModel)) {
        chatOptions.image_config = { aspect_ratio: '1:1', image_size: '1K' }
      }

      const response = await puter.ai.chat(historyForApi, chatOptions)

      let full = ''
      let images = []

      for await (const part of response) {
        const chunk = extractText(part)
        if (chunk) {
          full += chunk
        }

        const newImages = extractImages(part)
        if (newImages.length) {
          images = newImages
        }

        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content: full,
                  images,
                  streaming: true,
                }
              : m,
          ),
        )
      }

      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                content:
                  full ||
                  (images.length
                    ? 'Here is your image.'
                    : '(No text returned from model.)'),
                images,
                streaming: false,
              }
            : m,
        ),
      )
    },
    [selectedModel],
  )

  const sendImageGeneration = useCallback(
    async (text, userAttachments, assistantId) => {
      // Gemini image chat models return images via chat(); others use txt2img.
      if (isImageChatModel(selectedModel)) {
        const history = [
          {
            id: makeId(),
            role: 'user',
            content: text || 'Generate an image',
            attachments: userAttachments,
          },
        ]
        await sendChat(history, assistantId)
        return
      }

      const options = {
        model: selectedModel,
        prompt: text || 'Generate an image',
      }

      const imageInputs = userAttachments.filter((a) => a.kind === 'image')
      if (imageInputs.length === 1) {
        options.input_image = await fileToDataUri(imageInputs[0].file)
      } else if (imageInputs.length > 1) {
        options.input_images = await Promise.all(
          imageInputs.map((a) => fileToDataUri(a.file)),
        )
      }

      const img = await puter.ai.txt2img(options)
      const url = img?.src || String(img)

      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                content: text ? `Generated: ${text}` : 'Generated image',
                images: [{ url }],
                streaming: false,
              }
            : m,
        ),
      )
    },
    [selectedModel, sendChat],
  )

  const sendMessage = useCallback(async () => {
    const text = input.trim()
    const hasAttachments = attachments.length > 0
    if ((!text && !hasAttachments) || isStreaming) return

    setError(null)
    setInput('')
    const userAttachments = attachments
    setAttachments([])

    const userMsg = {
      id: makeId(),
      role: 'user',
      content: text,
      attachments: userAttachments,
    }
    const assistantId = makeId()
    const assistantMsg = {
      id: assistantId,
      role: 'assistant',
      content: '',
      images: [],
      model: selectedModel,
      streaming: true,
    }

    const historyMessages = [...messages, userMsg]
    setMessages((prev) => [...prev, userMsg, assistantMsg])
    setIsStreaming(true)

    try {
      if (mode === 'image') {
        await sendImageGeneration(text, userAttachments, assistantId)
      } else {
        await sendChat(historyMessages, assistantId)
      }
    } catch (err) {
      const message = err?.message || String(err)
      setError(message)
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                content: m.content || `Error: ${message}`,
                streaming: false,
                errored: true,
              }
            : m,
        ),
      )
    } finally {
      setIsStreaming(false)
    }
  }, [
    attachments,
    input,
    isStreaming,
    messages,
    mode,
    sendChat,
    sendImageGeneration,
  ])

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  const canSend =
    !isStreaming && (input.trim().length > 0 || attachments.length > 0)

  return (
    <div className="app">
      <div className="app-bg" aria-hidden="true" />

      <aside className="sidebar">
        <header className="brand">
          <p className="brand-mark">Puter Chat</p>
          <p className="brand-sub">Chat, images & files via Puter.js</p>
        </header>

        <div className="mode-toggle" role="tablist" aria-label="Mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'chat'}
            className={mode === 'chat' ? 'is-active' : ''}
            onClick={() => switchMode('chat')}
            disabled={isStreaming}
          >
            Chat
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'image'}
            className={mode === 'image' ? 'is-active' : ''}
            onClick={() => switchMode('image')}
            disabled={isStreaming}
          >
            Image
          </button>
        </div>

        <label className="field">
          <span>Search models</span>
          <input
            type="search"
            value={modelQuery}
            onChange={(e) => setModelQuery(e.target.value)}
            placeholder={mode === 'image' ? 'nano-banana, flux…' : 'claude, gpt, gemini…'}
            disabled={modelsLoading && mode === 'chat'}
          />
        </label>

        <label className="field">
          <span>Provider</span>
          <select
            value={providerFilter}
            onChange={(e) => setProviderFilter(e.target.value)}
            disabled={modelsLoading && mode === 'chat'}
          >
            {providers.map((p) => (
              <option key={p} value={p}>
                {p === 'all' ? 'All providers' : p}
              </option>
            ))}
          </select>
        </label>

        <div className="model-list" role="listbox" aria-label="Models">
          {modelsLoading && mode === 'chat' && (
            <p className="muted">Loading models…</p>
          )}
          {!modelsLoading && filteredModels.length === 0 && (
            <p className="muted">No models match your filters.</p>
          )}
          {filteredModels.map((model) => {
            const cost = formatCost(model.cost)
            const selected = model.id === selectedModel
            return (
              <button
                key={model.id}
                type="button"
                role="option"
                aria-selected={selected}
                className={`model-item${selected ? ' is-selected' : ''}`}
                onClick={() => setSelectedModel(model.id)}
                disabled={isStreaming}
              >
                <span className="model-name">{modelDisplayName(model)}</span>
                <span className="model-meta">
                  <span>{model.provider || 'unknown'}</span>
                  {cost && <span>{cost}</span>}
                </span>
              </button>
            )
          })}
        </div>

        {modelsError && mode === 'chat' && (
          <p className="hint warn">{modelsError}</p>
        )}
        <p className="hint">
          {mode === 'image'
            ? `Showing ${imageModels.length} models whose name/id looks like image generation (e.g. “image”, “flux”, “nano-banana”), including OpenRouter. Uses txt2img (or chat for Gemini image models).`
            : 'Attach images, videos, or documents (PDF/DOC) for vision & file analysis.'}
        </p>
      </aside>

      <main className="chat">
        <header className="chat-bar">
          <div>
            <h1>{mode === 'image' ? 'Image generate' : 'Chat'}</h1>
            <p className="active-model">
              {modelDisplayName(activeModel)}
              {activeModel.provider ? ` · ${activeModel.provider}` : ''}
            </p>
          </div>
          <button
            type="button"
            className="ghost-btn"
            onClick={clearChat}
            disabled={isStreaming || messages.length === 0}
          >
            New chat
          </button>
        </header>

        <div className="messages">
          {messages.length === 0 && (
            <div className="empty">
              <p className="empty-title">
                {mode === 'image'
                  ? 'Describe an image to generate'
                  : 'Pick a model and start chatting'}
              </p>
              <p>
                {mode === 'image'
                  ? 'Select Nano Banana or another image model, type a prompt, optionally attach a reference image for image-to-image.'
                  : 'Streaming replies from Claude, GPT, Gemini, and 400+ models. Attach files for vision or document analysis.'}
              </p>
            </div>
          )}

          {messages.map((msg) => (
            <article
              key={msg.id}
              className={`bubble bubble-${msg.role}${msg.errored ? ' is-error' : ''}`}
            >
              <header className="bubble-head">
                <span>{msg.role === 'user' ? 'You' : 'Assistant'}</span>
                {msg.role === 'assistant' && msg.model && (
                  <span className="bubble-model">{msg.model}</span>
                )}
              </header>
              <div className="bubble-body">
                <MessageContent message={msg} />
              </div>
            </article>
          ))}
          <div ref={bottomRef} />
        </div>

        {error && <p className="error-banner">{error}</p>}

        <form
          className="composer"
          onSubmit={(e) => {
            e.preventDefault()
            sendMessage()
          }}
        >
          {attachments.length > 0 && (
            <div className="composer-attachments">
              {attachments.map((att) => (
                <div key={att.id} className="composer-attachment">
                  {att.previewUrl ? (
                    <img src={att.previewUrl} alt={att.name} />
                  ) : (
                    <span>{att.name}</span>
                  )}
                  <button
                    type="button"
                    className="remove-attachment"
                    onClick={() => removeAttachment(att.id)}
                    aria-label={`Remove ${att.name}`}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="composer-row">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,video/*,.pdf,.doc,.docx,.txt,.md,.csv,.json"
              className="file-input-hidden"
              onChange={(e) => {
                addFiles(e.target.files)
                e.target.value = ''
              }}
            />
            <button
              type="button"
              className="attach-btn"
              onClick={() => fileInputRef.current?.click()}
              disabled={isStreaming}
              title="Attach files"
            >
              +
            </button>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder={
                mode === 'image'
                  ? 'Describe the image… (Enter to generate)'
                  : 'Message the model… (Enter to send, Shift+Enter for newline)'
              }
              rows={3}
              disabled={isStreaming}
            />
            <button type="submit" disabled={!canSend}>
              {isStreaming
                ? mode === 'image'
                  ? 'Generating…'
                  : 'Streaming…'
                : mode === 'image'
                  ? 'Generate'
                  : 'Send'}
            </button>
          </div>
        </form>
      </main>
    </div>
  )
}
