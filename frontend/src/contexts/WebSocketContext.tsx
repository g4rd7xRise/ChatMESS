'use client'

import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react'
import { getToken } from '@/utils/auth'

interface Message {
  id: string
  senderId: string
  receiverId: string
  text: string
  timestamp: string
}

interface WebSocketContextType {
  sendMessage: (text: string, receiverId: string | number, senderId: string | number) => void
  isConnected: boolean
  messages: Message[]
  userId: string | number | null
  loadHistory: (historyMessages: any[], chatRoomId?: string) => void
}

const WebSocketContext = createContext<WebSocketContextType | null>(null)

export function WebSocketProvider({ 
  children, 
  userId 
}: { 
  children: React.ReactNode
  userId: string | number 
}) {
  const [isConnected, setIsConnected] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const wsRef = useRef<WebSocket | null>(null)
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const isConnectingRef = useRef(false)
  const hasConnectedRef = useRef(false)

  const connect = useCallback(() => {
    // Если уже подключены или пытаемся подключиться - выходим
    if (hasConnectedRef.current && (wsRef.current?.readyState === WebSocket.OPEN || wsRef.current?.readyState === WebSocket.CONNECTING)) {
      return
    }
    
    if (isConnectingRef.current) {
      return
    }

    // Проверяем, не открыто ли уже соединение
    if (wsRef.current?.readyState === WebSocket.OPEN || 
        wsRef.current?.readyState === WebSocket.CONNECTING) {
      return
    }

    // Закрываем старое соединение, если есть
    if (wsRef.current) {
      wsRef.current.close()
      wsRef.current = null
    }

    isConnectingRef.current = true
    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:3001/ws'
    const ws = new WebSocket(wsUrl)

    ws.onopen = () => {
      console.log('WebSocket connected, authenticating...')
      isConnectingRef.current = false
      hasConnectedRef.current = true
      
      // Аутентификация через JWT токен
      const token = getToken()
      if (token) {
        ws.send(JSON.stringify({
          type: 'auth',
          token: token
        }))
      } else {
        console.error('No token found for WebSocket authentication')
        ws.close()
        hasConnectedRef.current = false
      }
    }

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)

        if (data.type === 'authenticated') {
          console.log('WebSocket authenticated:', data.userId)
          setIsConnected(true)
        } else if (data.type === 'message') {
          const message: Message = {
            id: data.id || `${data.timestamp}_${Math.random()}`,
            senderId: String(data.senderId),
            receiverId: String(data.receiverId),
            text: data.text,
            timestamp: data.timestamp || new Date().toISOString()
          }

          setMessages(prev => {
            const exists = prev.some(msg => 
              msg.senderId === message.senderId &&
              msg.receiverId === message.receiverId &&
              msg.text === message.text &&
              Math.abs(new Date(msg.timestamp).getTime() - new Date(message.timestamp).getTime()) < 1000
            )
            return exists ? prev : [...prev, message]
          })
        } else if (data.type === 'message_sent') {
          const message: Message = {
            id: data.id || `${data.timestamp}_${Math.random()}`,
            senderId: String(data.senderId),
            receiverId: String(data.receiverId),
            text: data.text,
            timestamp: data.timestamp || new Date().toISOString()
          }

          setMessages(prev => {
            return prev.map(msg => 
              msg.id.startsWith('temp_') && 
              msg.senderId === message.senderId && 
              msg.receiverId === message.receiverId &&
              msg.text === message.text
                ? message
                : msg
            )
          })
        }
      } catch (error) {
        console.error('Error parsing WebSocket message:', error)
      }
    }

    ws.onerror = () => {
      console.error('WebSocket error')
      isConnectingRef.current = false
    }

    ws.onclose = (event) => {
      console.log('WebSocket disconnected', event.code, event.reason)
      isConnectingRef.current = false
      setIsConnected(false)
      hasConnectedRef.current = false

      // Не переподключаемся, если это было явное закрытие (1000, 1001)
      // Переподключаемся только при неожиданном разрыве (1006, другие коды ошибок)
      if (event.code !== 1000 && event.code !== 1001 && event.code !== 1005) {
        reconnectTimeoutRef.current = setTimeout(() => {
          if ((!wsRef.current || wsRef.current.readyState === WebSocket.CLOSED) && 
              !isConnectingRef.current && !hasConnectedRef.current) {
            console.log('Attempting to reconnect...')
            connect()
          }
        }, 3000)
      }
    }

    wsRef.current = ws
  }, []) // Убираем userId из зависимостей, используем ref

  const sendMessage = useCallback((text: string, receiverId: string | number, senderId: string | number) => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      console.error('WebSocket is not connected')
      return
    }

    const messageText = text.trim()
    const timestamp = new Date().toISOString()
    
    const optimisticMessage: Message = {
      id: `temp_${timestamp}_${Math.random()}`,
      senderId: String(senderId),
      receiverId: String(receiverId),
      text: messageText,
      timestamp
    }

    setMessages(prev => [...prev, optimisticMessage])

    wsRef.current.send(JSON.stringify({
      type: 'message',
      senderId: String(senderId),
      receiverId: String(receiverId),
      text: messageText
    }))
  }, [])

  useEffect(() => {
    // Подключаемся только один раз при монтировании
    if (!hasConnectedRef.current) {
      connect()
    }

    return () => {
      // Очистка при размонтировании
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current)
        reconnectTimeoutRef.current = null
      }
      if (wsRef.current) {
        hasConnectedRef.current = false
        wsRef.current.close(1000, 'Component unmounting')
        wsRef.current = null
      }
      isConnectingRef.current = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []) // Запускаем только один раз при монтировании

  // Вспомогательная функция для генерации chatRoomId из сообщения
  const generateChatRoomIdForMessage = useCallback((userId1: string, userId2: string): string => {
    const sorted = [String(userId1), String(userId2)].sort()
    return `${sorted[0]}_${sorted[1]}`
  }, [])

  const loadHistory = useCallback((historyMessages: any[], chatRoomId?: string) => {
    // Преобразуем историю в формат Message
    const formattedMessages: Message[] = historyMessages.map(msg => ({
      id: msg.id,
      senderId: String(msg.senderId),
      receiverId: String(msg.receiverId),
      text: msg.text,
      timestamp: msg.timestamp
    }))

    // Если указан chatRoomId, заменяем все сообщения для этого чата
    // Иначе добавляем только новые сообщения из истории
    setMessages(prev => {
      if (chatRoomId) {
        // Фильтруем сообщения не из этого чата
        const otherChatMessages = prev.filter(msg => {
          const msgChatId = generateChatRoomIdForMessage(msg.senderId, msg.receiverId)
          return msgChatId !== chatRoomId
        })
        
        // Объединяем сообщения из других чатов с историей текущего
        const combined = [...otherChatMessages, ...formattedMessages]
        
        // Сортируем по timestamp
        return combined.sort((a, b) => 
          new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
        )
      } else {
        // Добавляем только новые сообщения из истории
        const existingIds = new Set(prev.map(m => m.id))
        const newFromHistory = formattedMessages.filter(m => !existingIds.has(m.id))
        
        const combined = [...prev, ...newFromHistory]
        
        return combined.sort((a, b) => 
          new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
        )
      }
    })
  }, [generateChatRoomIdForMessage])

  return (
    <WebSocketContext.Provider value={{ sendMessage, isConnected, messages, userId, loadHistory }}>
      {children}
    </WebSocketContext.Provider>
  )
}

export function useWebSocketContext() {
  const context = useContext(WebSocketContext)
  if (!context) {
    throw new Error('useWebSocketContext must be used within WebSocketProvider')
  }
  return context
}

