'use client'

import { useEffect, useRef, useMemo, useState } from 'react'
import { useWebSocketContext } from '@/contexts/WebSocketContext'
import MessageBubble from './MessageBubble'
import { generateChatRoomId, fetchMessageHistory } from '@/utils/chatUtils'
import { getAvatarColor, getInitials } from '@/utils/avatar'
import EmojiPicker from './EmojiPicker'

interface Contact {
  id: string
  name: string
  lastMessage: string
  unread: number
}

interface ChatWindowProps {
  contact: Contact
  username: string
  currentUserId: string
}

export default function ChatWindow({ contact, username, currentUserId }: ChatWindowProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const { sendMessage, isConnected, messages, userId, loadHistory } = useWebSocketContext()
  const [isLoadingHistory, setIsLoadingHistory] = useState(true)
  const [historyLoaded, setHistoryLoaded] = useState(false)

  // Генерируем chatId для текущего чата
  const chatId = useMemo(() => {
    return generateChatRoomId(currentUserId, contact.id)
  }, [currentUserId, contact.id])

  // Загрузка истории при монтировании компонента
  useEffect(() => {
    let mounted = true

    const loadChatHistory = async () => {
      setIsLoadingHistory(true)
      try {
        const historyMessages = await fetchMessageHistory(chatId)
        
        if (mounted) {
          // Загружаем историю в контекст с указанием chatId
          if (loadHistory) {
            loadHistory(historyMessages, chatId)
          }
          setHistoryLoaded(true)
          setIsLoadingHistory(false)
          
          // Прокрутка вниз после загрузки истории
          setTimeout(() => {
            messagesEndRef.current?.scrollIntoView({ behavior: 'auto' })
          }, 100)
        }
      } catch (error) {
        console.error('Error loading chat history:', error)
        if (mounted) {
          setIsLoadingHistory(false)
          setHistoryLoaded(true)
        }
      }
    }

    loadChatHistory()

    return () => {
      mounted = false
    }
  }, [chatId, loadHistory])

  // Фильтруем сообщения только для текущего чата
  const chatMessages = useMemo(() => {
    return messages.filter(msg => 
      (msg.senderId === currentUserId && msg.receiverId === contact.id) ||
      (msg.senderId === contact.id && msg.receiverId === currentUserId)
    )
  }, [messages, currentUserId, contact.id])

  // Автопрокрутка при изменении сообщений (только после загрузки истории)
  useEffect(() => {
    if (historyLoaded && chatMessages.length > 0) {
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
      }, 100)
    }
  }, [chatMessages, historyLoaded])

  const handleSendMessage = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    
    const form = e.currentTarget
    const input = form.querySelector('input[type="text"]') as HTMLInputElement
    
    if (!input || !input.value.trim() || !isConnected || !userId) return

    sendMessage(input.value.trim(), contact.id, userId)
    input.value = ''
  }

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Chat Header */}
      <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
        <div className="flex items-center space-x-3">
          <div className={`w-10 h-10 rounded-full ${getAvatarColor(contact.name)} flex items-center justify-center text-white font-semibold`}>
            {getInitials(contact.name)}
          </div>
          <div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{contact.name}</h2>
            <div className="flex items-center space-x-2">
              <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`}></div>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {isConnected ? 'В сети' : 'Не в сети'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-6 bg-gray-50 dark:bg-gray-900">
        {isLoadingHistory ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 dark:border-primary-400 mx-auto mb-4"></div>
              <p className="text-gray-500 dark:text-gray-400">Загрузка истории сообщений...</p>
            </div>
          </div>
        ) : chatMessages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <p className="text-gray-500 dark:text-gray-400">Нет сообщений</p>
              <p className="text-sm text-gray-400 dark:text-gray-500 mt-2">
                Начните общение, отправив сообщение
              </p>
            </div>
          </div>
        ) : (
          <div>
            {chatMessages.map((message) => {
              const isOwn = message.senderId === currentUserId
              return (
                <MessageBubble
                  key={message.id}
                  message={message}
                  isOwn={isOwn}
                  senderName={isOwn ? undefined : contact.name}
                />
              )
            })}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Message Input */}
      <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
        <form onSubmit={handleSendMessage} className="flex space-x-2 items-center">
          <EmojiPicker onSelect={(emoji) => {
            const input = document.querySelector('input[type="text"]') as HTMLInputElement
            if (input) {
              input.value += emoji
              input.focus()
            }
          }} />
          <input
            type="text"
            id="message-input"
            placeholder="Введите сообщение..."
            className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
            disabled={!isConnected}
            autoFocus
          />
          <button
            type="submit"
            disabled={!isConnected}
            className="px-6 py-2 bg-primary-600 text-white font-medium rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Отправить
          </button>
        </form>
      </div>
    </div>
  )
}

