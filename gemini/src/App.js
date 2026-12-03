import React, { useEffect, useMemo, useState } from 'react'
import Sidebar from './components/sidebar/sidebar'
import Main from './components/main/main'
import { generateContent } from './config/config'

const CHATS_STORAGE_KEY = 'gemini-chat-history'
const ACTIVE_CHAT_STORAGE_KEY = 'gemini-active-chat'

function loadSavedChats() {
  try {
    const savedChats = window.localStorage.getItem(CHATS_STORAGE_KEY)
    const chats = savedChats ? JSON.parse(savedChats) : []

    if (!Array.isArray(chats)) {
      throw new Error('Saved chat history is not a list.')
    }

    return chats.filter((chat) => (
      chat &&
      typeof chat.id === 'string' &&
      typeof chat.title === 'string' &&
      Array.isArray(chat.messages)
    ))
  } catch (error) {
    console.error('Could not load saved chats:', error)
    return []
  }
}

function createId() {
  return (window.crypto && typeof window.crypto.randomUUID === 'function' && window.crypto.randomUUID())
    || `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function getInitialActiveChatId(chats) {
  try {
    const savedId = window.localStorage.getItem(ACTIVE_CHAT_STORAGE_KEY)
    return chats.some((chat) => chat.id === savedId) ? savedId : chats[0]?.id || null
  } catch (error) {
    console.error('Could not load the active chat:', error)
    return chats[0]?.id || null
  }
}

const App = () => {
  const [chats, setChats] = useState(loadSavedChats)
  const [activeChatId, setActiveChatId] = useState(() => getInitialActiveChatId(chats))

  const activeChat = useMemo(
    () => chats.find((chat) => chat.id === activeChatId) || null,
    [chats, activeChatId]
  )

  useEffect(() => {
    try {
      const savedChats = chats.map((chat) => ({
        ...chat,
        messages: chat.messages.map(({ imageDataUrl, ...message }) => ({
          ...message,
          hasImage: message.hasImage || Boolean(imageDataUrl),
        })),
      }))
      window.localStorage.setItem(CHATS_STORAGE_KEY, JSON.stringify(savedChats))
    } catch (error) {
      console.error('Could not save chat history:', error)
    }
  }, [chats])

  useEffect(() => {
    try {
      if (activeChatId) {
        window.localStorage.setItem(ACTIVE_CHAT_STORAGE_KEY, activeChatId)
      } else {
        window.localStorage.removeItem(ACTIVE_CHAT_STORAGE_KEY)
      }
    } catch (error) {
      console.error('Could not save the active chat:', error)
    }
  }, [activeChatId])

  const handleSend = async ({ text, image }) => {
    const existingChat = chats.find((chat) => chat.id === activeChatId)
    if (existingChat?.messages.some((message) => message.loading)) return

    const chatId = existingChat?.id || createId()
    const userMessage = {
      id: createId(),
      role: 'user',
      text,
      imageDataUrl: image?.dataUrl,
      hasImage: Boolean(image),
    }
    const assistantMessage = {
      id: createId(),
      role: 'assistant',
      text: '',
      loading: true,
    }
    const history = (existingChat?.messages || [])
      .filter((message) => !message.loading && !message.isError && ['user', 'assistant'].includes(message.role))
      .slice(-12)
      .map((message) => ({
        role: message.role === 'assistant' ? 'model' : 'user',
        text: message.text,
        image: message.imageDataUrl ? { dataUrl: message.imageDataUrl } : undefined,
      }))
    const title = text.slice(0, 48) || 'Image chat'
    const updatedChat = {
      id: chatId,
      title: existingChat?.title || title,
      updatedAt: Date.now(),
      messages: [...(existingChat?.messages || []), userMessage, assistantMessage],
    }

    setActiveChatId(chatId)
    setChats((previousChats) => [
      updatedChat,
      ...previousChats.filter((chat) => chat.id !== chatId),
    ])

    try {
      const answer = await generateContent(text, { image, history })
      setChats((previousChats) => previousChats.map((chat) => (
        chat.id === chatId
          ? {
            ...chat,
            updatedAt: Date.now(),
            messages: chat.messages.map((message) => (
              message.id === assistantMessage.id
                ? { ...message, text: answer, loading: false }
                : message
            )),
          }
          : chat
      )))
    } catch (error) {
      setChats((previousChats) => previousChats.map((chat) => (
        chat.id === chatId
          ? {
            ...chat,
            updatedAt: Date.now(),
            messages: chat.messages.map((message) => (
              message.id === assistantMessage.id
                ? {
                  ...message,
                  text: error.message || 'Unable to reach Gemini. Please try again.',
                  loading: false,
                  isError: true,
                }
                : message
            )),
          }
          : chat
      )))
    }
  }

  const handleDeleteChat = (chatId) => {
    const remainingChats = chats.filter((chat) => chat.id !== chatId)
    setChats(remainingChats)
    if (activeChatId === chatId) {
      setActiveChatId(remainingChats[0]?.id || null)
    }
  }

  return (
    <div className="app-shell">
      <Sidebar
        chats={chats}
        activeChatId={activeChatId}
        onNewChat={() => setActiveChatId(null)}
        onSelectChat={setActiveChatId}
        onDeleteChat={handleDeleteChat}
      />
      <Main
        activeChatId={activeChatId}
        messages={activeChat?.messages || []}
        isSending={Boolean(activeChat?.messages.some((message) => message.loading))}
        onSend={handleSend}
      />
    </div>
  )
}

export default App
