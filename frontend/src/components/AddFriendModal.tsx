'use client'

import { useState, useRef, useCallback } from 'react'
import { getAuthHeader } from '@/utils/auth'
import { getAvatarColor, getInitials } from '@/utils/avatar'

interface AddFriendModalProps {
  isOpen: boolean
  onClose: () => void
  onFriendAdded?: () => void
}

interface User {
  id: string
  username: string
  avatar?: string
  bio?: string
}

export default function AddFriendModal({ isOpen, onClose, onFriendAdded }: AddFriendModalProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [users, setUsers] = useState<User[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [sendingRequests, setSendingRequests] = useState<Set<string>>(new Set())

  const debounceRef = useRef<NodeJS.Timeout | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  const searchUsers = useCallback(async (query: string) => {
    if (query.length < 2) {
      setUsers([])
      return
    }

    // отмена предыдущего запроса (race-condition protection)
    if (abortRef.current) abortRef.current.abort()
    abortRef.current = new AbortController()

    setIsSearching(true)
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'
      const response = await fetch(
        `${apiUrl}/api/v1/users/search?q=${encodeURIComponent(query)}`,
        {
          headers: getAuthHeader(),
          signal: abortRef.current.signal
        }
      )

      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const data = await response.json()

      if (data.success) {
        setUsers(data.users)
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      console.error('Error searching users:', error)
    } finally {
      setIsSearching(false)
    }
  }, [])

  const handleSearch = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value
    setSearchQuery(query)

    // ✅ debounce (запрос отправится только через 400мс после остановки ввода)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      searchUsers(query)
    }, 400)
  }, [searchUsers])

  const sendFriendRequest = useCallback(async (userId: string) => {
    setSendingRequests(prev => new Set(prev).add(userId))

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'
      const response = await fetch(`${apiUrl}/api/v1/friends/request`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeader()
        },
        body: JSON.stringify({ userId })
      })

      if (!response.ok) throw new Error(`HTTP ${response.status}`)

      const data = await response.json()

      if (data.success) {
        onFriendAdded?.()
        setSearchQuery('')
        setUsers([])
      }
    } catch (error) {
      console.error('Error sending friend request:', error)
    } finally {
      setSendingRequests(prev => {
        const next = new Set(prev)
        next.delete(userId)
        return next
      })
    }
  }, [onFriendAdded])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-md">
        <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">Добавить друга</h2>

        <div className="mb-4">
          <input
            type="text"
            value={searchQuery}
            onChange={handleSearch}
            placeholder="Поиск по имени пользователя..."
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            autoFocus
          />
        </div>

        <div className="max-h-96 overflow-y-auto">
          {isSearching && (
            <p className="text-center text-gray-500 dark:text-gray-400 py-4">Поиск...</p>
          )}

          {!isSearching && users.length === 0 && searchQuery.length >= 2 && (
            <p className="text-center text-gray-500 dark:text-gray-400 py-4">Пользователи не найдены</p>
          )}

          {users.map(user => (
            <div
              key={user.id}
              className="flex items-center justify-between p-3 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg"
            >
              <div className="flex items-center space-x-3">
                <div className={`w-10 h-10 rounded-full ${getAvatarColor(user.username)} flex items-center justify-center text-white font-semibold`}>
                  {user.avatar ? (
                    <img
                      src={`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}${user.avatar}`}
                      alt={user.username}
                      className="w-full h-full object-cover rounded-full"
                    />
                  ) : (
                    getInitials(user.username)
                  )}
                </div>
                <div>
                  <p className="font-medium text-gray-900 dark:text-white">{user.username}</p>
                  {user.bio && <p className="text-sm text-gray-500 dark:text-gray-400">{user.bio}</p>}
                </div>
              </div>
              <button
                onClick={() => sendFriendRequest(user.id)}
                disabled={sendingRequests.has(user.id)}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 text-sm"
              >
                {sendingRequests.has(user.id) ? 'Отправка...' : 'Добавить'}
              </button>
            </div>
          ))}
        </div>

        <div className="mt-4 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
          >
            Закрыть
          </button>
        </div>
      </div>
    </div>
  )
}
