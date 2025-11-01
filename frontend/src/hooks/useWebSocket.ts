import { useEffect, useRef, useState, useCallback } from 'react'

interface Message {
  id: string
  senderId: string
  receiverId: string
  text: string
  timestamp: string
}

interface UseWebSocketOptions {
  userId: string | number
  receiverId?: string | number
  onMessage?: (message: Message) => void
  onConnected?: () => void
  onDisconnected?: () => void
  onError?: (error: Event) => void
}

interface UseWebSocketReturn {
  sendMessage: (text: string, receiverId: string | number) => void
  isConnected: boolean
  lastMessage: Message | null
  messages: Message[]
}

/**
 * Хук для работы с WebSocket соединением
 * Управляет подключением, отправкой и получением сообщений
 */
export function useWebSocket({
  userId,
  receiverId,
  onMessage,
  onConnected,
  onDisconnected,
  onError
}: UseWebSocketOptions): UseWebSocketReturn {
  const [isConnected, setIsConnected] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [lastMessage, setLastMessage] = useState<Message | null>(null)
  const wsRef = useRef<WebSocket | null>(null)
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const isConnectingRef = useRef(false)
  
  // Используем refs для колбэков, чтобы избежать пересоздания соединения
  const callbacksRef = useRef({ onMessage, onConnected, onDisconnected, onError })
  callbacksRef.current = { onMessage, onConnected, onDisconnected, onError }

  const connect = useCallback(() => {
    // Предотвращаем множественные попытки подключения
    if (isConnectingRef.current || (wsRef.current?.readyState === WebSocket.OPEN || wsRef.current?.readyState === WebSocket.CONNECTING)) {
      return
    }

    isConnectingRef.current = true
    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:3001/ws'
    const ws = new WebSocket(wsUrl)

    ws.onopen = () => {
      console.log('WebSocket connected')
      isConnectingRef.current = false
      setIsConnected(true)

      // Регистрация пользователя
      ws.send(JSON.stringify({
        type: 'register',
        userId: String(userId)
      }))

      callbacksRef.current.onConnected?.()
    }

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)

        if (data.type === 'registered') {
          console.log('User registered:', data.userId)
        } else if (data.type === 'message') {
          // Входящее сообщение от другого пользователя
          const message: Message = {
            id: `${data.timestamp}_${Math.random()}`,
            senderId: String(data.senderId),
            receiverId: String(data.receiverId),
            text: data.text,
            timestamp: data.timestamp || new Date().toISOString()
          }

          setLastMessage(message)
          setMessages(prev => {
            // Проверяем, нет ли уже такого сообщения (избегаем дубликатов)
            const exists = prev.some(msg => 
              msg.senderId === message.senderId &&
              msg.receiverId === message.receiverId &&
              msg.text === message.text &&
              Math.abs(new Date(msg.timestamp).getTime() - new Date(message.timestamp).getTime()) < 1000
            )
            return exists ? prev : [...prev, message]
          })
          callbacksRef.current.onMessage?.(message)
        } else if (data.type === 'message_sent') {
          // Подтверждение отправки - заменяем временное сообщение на реальное
          const message: Message = {
            id: `${data.timestamp}_${Math.random()}`,
            senderId: String(data.senderId),
            receiverId: String(data.receiverId),
            text: data.text,
            timestamp: data.timestamp || new Date().toISOString()
          }

          setMessages(prev => {
            // Заменяем временное сообщение на подтвержденное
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

    ws.onerror = (error) => {
      console.error('WebSocket error:', error)
      isConnectingRef.current = false
      callbacksRef.current.onError?.(error)
    }

    ws.onclose = () => {
      console.log('WebSocket disconnected')
      isConnectingRef.current = false
      setIsConnected(false)
      callbacksRef.current.onDisconnected?.()

      // Попытка переподключения через 3 секунды (только если это не было явное закрытие)
      if (wsRef.current?.readyState !== WebSocket.CLOSED || wsRef.current === ws) {
        reconnectTimeoutRef.current = setTimeout(() => {
          if (!wsRef.current || wsRef.current.readyState === WebSocket.CLOSED) {
            console.log('Attempting to reconnect...')
            connect()
          }
        }, 3000)
      }
    }

    wsRef.current = ws
  }, [userId])

  const sendMessage = useCallback((text: string, receiverId: string | number) => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      console.error('WebSocket is not connected')
      return
    }

    const messageText = text.trim()
    const timestamp = new Date().toISOString()
    
    // Оптимистичное обновление - сразу добавляем сообщение в локальное состояние
    const optimisticMessage: Message = {
      id: `temp_${timestamp}_${Math.random()}`,
      senderId: String(userId),
      receiverId: String(receiverId),
      text: messageText,
      timestamp
    }

    setMessages(prev => [...prev, optimisticMessage])
    setLastMessage(optimisticMessage)

    const message = {
      type: 'message',
      senderId: String(userId),
      receiverId: String(receiverId),
      text: messageText
    }

    wsRef.current.send(JSON.stringify(message))
    console.log('Message sent:', message)
  }, [userId])

  useEffect(() => {
    // Закрываем предыдущее соединение при изменении userId
    if (wsRef.current && wsRef.current.readyState !== WebSocket.CLOSED) {
      wsRef.current.close()
      wsRef.current = null
    }
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current)
      reconnectTimeoutRef.current = null
    }
    isConnectingRef.current = false

    // Создаем новое соединение
    connect()

    return () => {
      // Очистка при размонтировании
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current)
        reconnectTimeoutRef.current = null
      }
      if (wsRef.current && wsRef.current.readyState !== WebSocket.CLOSED) {
        wsRef.current.close()
        wsRef.current = null
      }
      isConnectingRef.current = false
    }
  }, [userId]) // Зависимость только от userId

  return {
    sendMessage,
    isConnected,
    lastMessage,
    messages
  }
}

