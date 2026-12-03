import React, { useEffect, useRef, useState } from 'react'
import './main.css'
import { assets } from '../../assets/assets'

const maxImageSize = 3 * 1024 * 1024

const Main = ({ activeChatId, messages, isSending, onSend }) => {
  const [draft, setDraft] = useState('')
  const [image, setImage] = useState(null)
  const [attachmentError, setAttachmentError] = useState('')
  const fileInput = useRef(null)
  const conversation = useRef(null)

  useEffect(() => {
    setDraft('')
    setImage(null)
    setAttachmentError('')
  }, [activeChatId])

  useEffect(() => {
    if (conversation.current) {
      conversation.current.scrollTop = conversation.current.scrollHeight
    }
  }, [messages])

  const handleImageChange = (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    setAttachmentError('')

    if (!file) return
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setAttachmentError('Choose a PNG, JPEG, or WebP image.')
      return
    }
    if (file.size > maxImageSize) {
      setAttachmentError('Images must be 3 MB or smaller.')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        setAttachmentError('The selected image could not be read.')
        return
      }

      setImage({
        name: file.name,
        mimeType: file.type,
        dataUrl: reader.result,
      })
    }
    reader.onerror = () => setAttachmentError('The selected image could not be read.')
    reader.readAsDataURL(file)
  }

  const submitPrompt = (value) => {
    const text = value.trim() || (image ? 'Describe this image.' : '')
    if (!text || isSending) return

    onSend({ text, image })
    setDraft('')
    setImage(null)
    setAttachmentError('')
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    submitPrompt(draft)
  }

  const hasConversation = messages.length > 0

  return (
    <main className="main">
      <div className="nav">
        <p>Gemini</p>
        <img src={assets.user_icon} alt="User profile" />
      </div>

      <div className="main-container">
        {!hasConversation && (
          <>
            <div className="greet">
              <p><span>Hello, Good Morning.</span></p>
              <p>How can I help you today?</p>
            </div>

            <div className="cards">
              {[
                ['Suggest beautiful places to see on an upcoming road trip', assets.compass_icon],
                ['Briefly summarize this concept: urban planning', assets.bulb_icon],
                ['Brainstorm team bonding activities for our work retreat', assets.message_icon],
                ['Improve the readability of the following code', assets.code_icon],
              ].map(([suggestion, icon]) => (
                <button
                  className="card"
                  type="button"
                  key={suggestion}
                  onClick={() => submitPrompt(suggestion)}
                  disabled={isSending}
                >
                  <p>{suggestion}</p>
                  <img src={icon} alt="" />
                </button>
              ))}
            </div>
          </>
        )}

        {hasConversation && (
          <section className="conversation" aria-label="Chat messages" ref={conversation}>
            {messages.map((message) => (
              <article
                className={`chat-message ${message.role === 'user' ? 'user-message' : 'model-message'}`}
                key={message.id}
              >
                {message.role === 'user' ? (
                  <>
                    {message.imageDataUrl ? (
                      <img className="message-image" src={message.imageDataUrl} alt="Attached to your prompt" />
                    ) : message.hasImage ? (
                      <p className="image-note">Image attached in an earlier session</p>
                    ) : null}
                    <p className="user-prompt">{message.text}</p>
                  </>
                ) : (
                  <>
                    {message.loading ? (
                      <p className="loading-message" role="status">Gemini is thinking...</p>
                    ) : (
                      <>
                        <img className="gemini-avatar" src={assets.gemini_icon} alt="" />
                        <p className={message.isError ? 'request-error' : 'assistant-answer'} role={message.isError ? 'alert' : undefined}>
                          {message.text}
                        </p>
                      </>
                    )}
                  </>
                )}
              </article>
            ))}
          </section>
        )}

        <div className="bottom-container">
          {image && (
            <div className="attachment-preview">
              <img src={image.dataUrl} alt={`Selected image: ${image.name}`} />
              <span>{image.name}</span>
              <button type="button" aria-label="Remove attached image" onClick={() => setImage(null)}>
                ×
              </button>
            </div>
          )}
          {attachmentError && <p className="attachment-error" role="alert">{attachmentError}</p>}
          <form className="search-box" onSubmit={handleSubmit}>
            <input
              type="text"
              placeholder="Enter a prompt here"
              aria-label="Prompt"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              disabled={isSending}
            />
            <div className="search-actions">
              <input
                ref={fileInput}
                className="file-input"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                aria-label="Choose an image"
                onChange={handleImageChange}
                disabled={isSending}
              />
              <button
                type="button"
                aria-label="Attach image"
                title="Attach image"
                onClick={() => fileInput.current?.click()}
                disabled={isSending}
              >
                <img src={assets.gallery_icon} alt="" />
              </button>
              <button type="submit" aria-label="Send prompt" disabled={isSending || (!draft.trim() && !image)}>
                <img src={assets.send_icon} alt="" />
              </button>
            </div>
          </form>
          <p className="main-disclaimer">
            Gemini can make mistakes. Check important info.
          </p>
        </div>
      </div>
    </main>
  )
}

export default Main
