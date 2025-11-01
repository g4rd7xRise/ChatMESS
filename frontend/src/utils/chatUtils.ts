import { getAuthHeader } from './auth'

/**
 * Генерация chatRoomId из двух user ID
 * Сортирует ID и объединяет их для создания уникального идентификатора чата
 */
export function generateChatRoomId(userId1: string | number, userId2: string | number): string {
  const sorted = [String(userId1), String(userId2)].sort()
  return `${sorted[0]}_${sorted[1]}`
}

/**
 * Загрузка истории сообщений из API
 */
export async function fetchMessageHistory(chatId: string): Promise<any[]> {
  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'
    const response = await fetch(`${apiUrl}/api/v1/messages?chatId=${encodeURIComponent(chatId)}`, {
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      }
    })
    
    if (!response.ok) {
      if (response.status === 401) {
        // Токен невалиден, перенаправляем на страницу входа
        if (typeof window !== 'undefined') {
          window.location.href = '/login'
        }
      }
      throw new Error(`Failed to fetch messages: ${response.statusText}`)
    }

    const data = await response.json()
    return data.messages || []
  } catch (error) {
    console.error('Error fetching message history:', error)
    return []
  }
}

