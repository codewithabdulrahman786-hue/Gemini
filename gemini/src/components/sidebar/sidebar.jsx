import React, { useState } from 'react'
import './sidebar.css'
import { assets } from '../../assets/assets'

const Sidebar = ({ chats, activeChatId, onNewChat, onSelectChat, onDeleteChat }) => {
  const [extended, setExtended] = useState(false)
  const [showHelp, setShowHelp] = useState(false)

  return (
    <aside className={`sidebar ${extended ? 'extended' : 'collapsed'}`}>
      <div className="top">
        <button
          className="menu-button"
          type="button"
          aria-label={extended ? 'Collapse sidebar' : 'Expand sidebar'}
          onClick={() => setExtended((value) => !value)}
        >
          <img  className="menu-icon" src={assets.menu_icon} alt="" />
        </button>

        <button className="new-chat" type="button" aria-label="Start a new chat" onClick={onNewChat}>
          <img className="new-chat-icon" src={assets.plus_icon} alt="" />
          {extended ? <p>New chat</p> : null}
        </button>

        {extended && (
          <div className="recent">
            <div className="recent-title">Recent</div>
            {chats.length === 0 && <p className="recent-empty">Your chats will appear here.</p>}
            {chats.map((chat) => (
              <div className="recent-row" key={chat.id}>
                <button
                  className={`recent-entry ${chat.id === activeChatId ? 'active' : ''}`}
                  type="button"
                  title={chat.title}
                  aria-current={chat.id === activeChatId ? 'page' : undefined}
                  onClick={() => onSelectChat(chat.id)}
                >
                  <img src={assets.message_icon} alt="" />
                  <span>{chat.title}</span>
                </button>
                <button
                  className="delete-chat"
                  type="button"
                  aria-label={`Delete ${chat.title}`}
                  onClick={() => onDeleteChat(chat.id)}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}

      </div>

      <div className="bottom">
        <button className="bottom-item" type="button" onClick={() => setShowHelp(true)}>
          <img src={assets.question_icon} alt="" />
          {extended && <span>Help</span>}
        </button>
      </div>
      {showHelp && (
        <div className="help-backdrop">
          <section
            className="help-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="help-title"
          >
            <button className="help-close" type="button" aria-label="Close help" onClick={() => setShowHelp(false)}>
              ×
            </button>
            <h2 id="help-title">Using Gemini</h2>
            <p>Type a question or attach a PNG, JPEG, or WebP image up to 3 MB.</p>
            <p>Your text chat history is saved in this browser. API access requires a server-side Gemini key.</p>
          </section>
        </div>
      )}
    </aside>
  )
}

export default Sidebar