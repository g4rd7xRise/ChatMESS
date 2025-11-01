'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { getUser, clearAuthData, getAuthHeader } from '@/utils/auth'
import ContactsSidebar from './ContactsSidebar'
import ChatWindow from './ChatWindow'
import { WebSocketProvider } from '@/contexts/WebSocketContext'
import { useTheme } from '@/hooks/useTheme'
import ProfileModal from './ProfileModal'
import AddFriendModal from './AddFriendModal'

interface Contact {
  id: string
  name: string
  avatar?: string | null
  status?: string
  lastMessage?: string
  unread: number
}

export default function ChatInterface() {
  const router = useRouter()
  const user = getUser()
  const { theme, toggleTheme } = useTheme()

  if (!user) {
    router.push('/login')
    return null
  }

  const currentUserId = user.id
  
  const [selectedContact, setSelectedContact] = useState<string | null>(null)
  const [contacts, setContacts] = useState<Contact[]>([])
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const [isAddFriendOpen, setIsAddFriendOpen] = useState(false)

  useEffect(() => {
    loadFriends()
  }, [])

  const handleLogout = () => {
    clearAuthData()
    router.push('/login')
  }

  const loadFriends = async () => {
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'
      const response = await fetch(`${apiUrl}/api/v1/friends`, {
        headers: getAuthHeader()
      })
      const data = await response.json()
      if (data.success) {
        setContacts(data.friends.map((friend: any) => ({
          id: friend.id,
          name: friend.username,
          avatar: friend.avatar,
          status: friend.status,
          lastMessage: '',
          unread: 0
        })))
      }
    } catch (error) {
      console.error('Error loading friends:', error)
    }
  }

  const handleSelectContact = (contactId: string) => {
    setSelectedContact(contactId)
    // Mark as read when selected
    setContacts(prev => prev.map(contact => 
      contact.id === contactId 
        ? { ...contact, unread: 0 }
        : contact
    ))
  }

  return (
    <WebSocketProvider userId={currentUserId}>
      <div className="flex h-screen bg-gray-100 dark:bg-gray-900">
        {/* Sidebar */}
        <ContactsSidebar
          contacts={contacts}
          selectedContact={selectedContact}
          onSelectContact={handleSelectContact}
          username={user.username}
          onLogout={handleLogout}
          theme={theme}
          toggleTheme={toggleTheme}
          onOpenProfile={() => setIsProfileOpen(true)}
          onAddFriend={() => setIsAddFriendOpen(true)}
        />

        {/* Modals */}
        <ProfileModal
          isOpen={isProfileOpen}
          onClose={() => setIsProfileOpen(false)}
          onUpdate={loadFriends}
        />
        <AddFriendModal
          isOpen={isAddFriendOpen}
          onClose={() => setIsAddFriendOpen(false)}
          onFriendAdded={loadFriends}
        />

        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col">
          {selectedContact ? (
            <ChatWindow
              contact={contacts.find(c => c.id === selectedContact)!}
              username={user.username}
              currentUserId={currentUserId}
            />
          ) : (
            <div className="flex-1 flex items-center justify-center bg-white dark:bg-gray-800">
              <div className="text-center">
                <div className="text-6xl mb-4">💬</div>
                <h2 className="text-2xl font-semibold text-gray-700 dark:text-gray-200 mb-2">
                  Выберите чат
                </h2>
                <p className="text-gray-500 dark:text-gray-400">
                  Выберите контакт из списка, чтобы начать общение
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </WebSocketProvider>
  )
}

