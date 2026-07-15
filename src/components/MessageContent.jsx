import MarkdownMessage from './MarkdownMessage'

export default function MessageContent({ message }) {
  const { role, content, images = [], attachments = [], streaming } = message

  return (
    <div className="message-content">
      {attachments.length > 0 && (
        <div className="msg-attachments">
          {attachments.map((att) => (
            <div key={att.id} className="msg-attachment">
              {att.previewUrl ? (
                <img src={att.previewUrl} alt={att.name} className="msg-attachment-img" />
              ) : (
                <span className="msg-attachment-file">{att.name}</span>
              )}
            </div>
          ))}
        </div>
      )}

      {role === 'assistant' ? (
        <MarkdownMessage content={content} streaming={streaming && !images.length} />
      ) : (
        content && <p className="user-text">{content}</p>
      )}

      {images.length > 0 && (
        <div className="msg-images">
          {images.map((img, i) => (
            <a
              key={`${img.url}-${i}`}
              href={img.url}
              target="_blank"
              rel="noreferrer noopener"
              className="msg-image-link"
            >
              <img src={img.url} alt={`Generated ${i + 1}`} className="msg-image" />
            </a>
          ))}
        </div>
      )}

      {streaming && !content && !images.length && (
        <span className="cursor" aria-hidden="true" />
      )}
    </div>
  )
}
