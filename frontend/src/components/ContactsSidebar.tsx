'use client'

import { getAvatarColor, getInitials } from '@/utils/avatar'

interface Contact {
  id: string
  name: string
  avatar?: string | null
  status?: string
  lastMessage?: string
  unread: number
}

interface ContactsSidebarProps {
  contacts: Contact[]
  selectedContact: string | null
  onSelectContact: (contactId: string) => void
  username: string
  onLogout: () => void
  theme: 'light' | 'dark'
  toggleTheme: () => void
  onOpenProfile: () => void
  onAddFriend: () => void
}

export default function ContactsSidebar({
  contacts,
  selectedContact,
  onSelectContact,
  username,
  onLogout,
  theme,
  toggleTheme,
  onOpenProfile,
  onAddFriend
}: ContactsSidebarProps) {
  return (
    <div className="w-80 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-primary-600 dark:bg-primary-700">
        <div className="flex items-center justify-between mb-3">
          <h1 className="text-xl font-bold text-white">Чаты</h1>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              className="p-2 text-white hover:bg-primary-700 dark:hover:bg-primary-600 rounded-lg transition-colors"
              title={theme === 'light' ? 'Темная тема' : 'Светлая тема'}
            >
              {theme === 'light' ? '🌙' : '☀️'}
            </button>
            <button
              onClick={onLogout}
              className="px-3 py-1.5 text-sm text-white hover:bg-primary-700 dark:hover:bg-primary-600 rounded-lg transition-colors"
              title="Выйти"
            >
              Выйти
            </button>
          </div>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3 flex-1 cursor-pointer" onClick={onOpenProfile}>
            <div className={`w-10 h-10 rounded-full ${getAvatarColor(username)} flex items-center justify-center text-white font-semibold`}>
              {getInitials(username)}
            </div>
            <p className="text-sm text-primary-100 font-medium">{username}</p>
          </div>
          <button
            onClick={onAddFriend}
            className="p-2 text-white hover:bg-primary-700 dark:hover:bg-primary-600 rounded-lg transition-colors"
            title="Добавить друга"
          >
            <span className="text-lg">+</span>
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <input
          type="text"
          placeholder="Поиск контактов..."
          className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
        />
      </div>

      {/* Contacts List */}
      <div className="flex-1 overflow-y-auto">
        {contacts.length === 0 ? (
          <div className="p-4 text-center text-gray-500 dark:text-gray-400">
            <p className="mb-2">Нет друзей</p>
            <button
              onClick={onAddFriend}
              className="text-primary-600 dark:text-primary-400 hover:underline"
            >
              Добавить друга
            </button>
          </div>
        ) : (
          contacts.map((contact) => (
            <div
              key={contact.id}
              onClick={() => onSelectContact(contact.id)}
              className={`
                px-4 py-3 cursor-pointer border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors
                ${selectedContact === contact.id ? 'bg-primary-50 dark:bg-primary-900/20 border-l-4 border-l-primary-600 dark:border-l-primary-500' : ''}
              `}
            >
              <div className="flex items-center space-x-3">
                {/* Avatar */}
                <div className="flex-shrink-0 relative">
                  <div className={`w-12 h-12 rounded-full ${getAvatarColor(contact.name)} flex items-center justify-center text-white font-semibold text-lg overflow-hidden`}>
                    {contact.avatar ? (
                      <img
                        src={`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}${contact.avatar}`}
                        alt={contact.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      getInitials(contact.name)
                    )}
                  </div>
                  {contact.status === 'online' && (
                    <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white dark:border-gray-800 rounded-full"></div>
                  )}
                </div>

                {/* Contact Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">
                      {contact.name}
                    </h3>
                    {contact.unread > 0 && (
                      <span className="ml-2 flex-shrink-0 bg-primary-600 dark:bg-primary-500 text-white text-xs font-medium px-2 py-1 rounded-full">
                        {contact.unread}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-500 dark:text-gray-400 truncate mt-1">
                    {contact.lastMessage || ''}
                  </p>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

