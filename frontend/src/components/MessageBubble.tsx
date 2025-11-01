'use client'

interface MessageBubbleProps {
  message: {
    id: string
    text: string
    timestamp: string
  }
  isOwn: boolean
  senderName?: string
}

/**
 * Компонент сообщения (Message Bubble)
 * Различает стили для своих сообщений (правый край, яркий фон)
 * и сообщений собеседника (левый край, серый фон)
 */
export default function MessageBubble({ message, isOwn, senderName }: MessageBubbleProps) {
  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp)
    return date.toLocaleTimeString('ru-RU', {
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <div
      className={`flex ${isOwn ? 'justify-end' : 'justify-start'} mb-4`}
    >
      <div className={`flex flex-col max-w-xs lg:max-w-md ${isOwn ? 'items-end' : 'items-start'}`}>
        {!isOwn && senderName && (
          <span className="text-xs text-gray-500 dark:text-gray-400 mb-1 px-1">{senderName}</span>
        )}
        <div
          className={`
            px-4 py-2.5 rounded-2xl shadow-sm
            ${
              isOwn
                ? 'bg-primary-600 dark:bg-primary-500 text-white rounded-br-sm'
                : 'bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-bl-sm'
            }
          `}
        >
          <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
            {message.text}
          </p>
          <p
            className={`
              text-xs mt-1.5
              ${
                isOwn
                  ? 'text-primary-100 dark:text-primary-200'
                  : 'text-gray-500 dark:text-gray-400'
              }
            `}
          >
            {formatTime(message.timestamp)}
          </p>
        </div>
      </div>
    </div>
  )
}

