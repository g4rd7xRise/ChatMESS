# Cross-Platform Messenger

Современный кросс-платформенный мессенджер с модульной архитектурой, построенный на Next.js (React) для фронтенда и Node.js/Express с WebSocket для бэкенда.

## 🚀 Особенности

- **Модульная архитектура** - чистая структура для легкого масштабирования
- **Real-time коммуникация** - WebSocket для мгновенной передачи сообщений
- **Современный UI** - Tailwind CSS для красивого и отзывчивого дизайна
- **Кросс-платформенность** - готов к расширению на мобильные устройства
- **TypeScript** - типобезопасность на фронтенде

## 📁 Структура проекта

```
Chat/
├── backend/                    # Node.js/Express сервер с WebSocket
│   ├── websocket/              # Модуль WebSocket логики
│   │   └── websocketManager.js # Менеджер WebSocket соединений
│   ├── server.js               # Главный серверный файл
│   └── package.json
├── frontend/                   # Next.js приложение
│   ├── src/
│   │   ├── app/                # Next.js App Router
│   │   ├── components/         # React компоненты
│   │   │   ├── ChatInterface.tsx
│   │   │   ├── ChatWindow.tsx
│   │   │   ├── ContactsSidebar.tsx
│   │   │   ├── LoginPage.tsx
│   │   │   └── MessageBubble.tsx
│   │   └── hooks/              # Custom React хуки
│   │       └── useWebSocket.ts  # Хук для работы с WebSocket
│   └── package.json
└── README.md
```

## 🛠️ Быстрая установка и запуск

### Требования

- Node.js 18+ 
- npm или yarn

### Автоматическая настройка (рекомендуется)

**Backend:**
```bash
cd backend
npm install
npm run setup
npm run dev
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

Скрипт `setup` автоматически:
- ✅ Создаст `.env` файл из `.env.example`
- ✅ Настроит SQLite базу данных (для разработки)
- ✅ Применит миграции
- ✅ Сгенерирует Prisma Client

### Ручная настройка

1. **Создайте `.env` в `backend/`:**
   ```env
   PORT=3001
   NODE_ENV=development
   DATABASE_URL="file:./dev.db"
   JWT_SECRET=dev-secret-key-change-in-production
   ```

2. **Примените миграции:**
   ```bash
   cd backend
   npm run db:generate
   npm run db:migrate
   ```

3. **Запустите серверы:**
   ```bash
   # Терминал 1 - Backend
   cd backend && npm run dev
   
   # Терминал 2 - Frontend  
   cd frontend && npm run dev
   ```

Приложение будет доступно на `http://localhost:3000`

### PostgreSQL для продакшена

См. детальные инструкции в [`DEPLOYMENT.md`](./DEPLOYMENT.md)

## 📝 Использование

1. Запустите backend: `cd backend && npm run setup && npm run dev`
2. Запустите frontend: `cd frontend && npm run dev`
3. Откройте браузер: `http://localhost:3000`
4. Зарегистрируйте новый аккаунт или войдите
5. Выберите контакт из списка и начните общение

## 🚀 Деплой

Полное руководство по деплою доступно в [`DEPLOYMENT.md`](./DEPLOYMENT.md)

**Быстрый деплой:**
- **Backend:** Railway или Render
- **Frontend:** Vercel
- **База данных:** PostgreSQL (встроенная в Railway/Render)

См. детали в [`DEPLOYMENT.md`](./DEPLOYMENT.md)

## 🏗️ Архитектура

### Backend
- **Express** - HTTP сервер
- **WebSocket Manager** - модульный менеджер WebSocket соединений
  - Хранение активных соединений в Map по user ID
  - Обработка регистрации пользователей
  - Маршрутизация сообщений между отправителем и получателем
- **Модульная структура** - чистая архитектура для легкого масштабирования

### Frontend
- **Next.js 14** - React фреймворк с App Router
- **TypeScript** - типобезопасность
- **Tailwind CSS** - стилизация
- **useWebSocket Hook** - переиспользуемый хук для управления WebSocket соединением
  - Автоматическое переподключение
  - Оптимистичное обновление UI
  - Обработка входящих/исходящих сообщений
- **MessageBubble** - стилизованный компонент сообщений
  - Различение своих (правый край, яркий фон) и чужих (левый край, серый фон) сообщений
- **Компонентная архитектура** - модульные компоненты для переиспользования

## 💬 Функционал Real-time чата

### Реализованные возможности:
- ✅ **PostgreSQL база данных** с Prisma ORM
- ✅ **Сохранение сообщений** в БД перед отправкой получателю
- ✅ **История сообщений** - загрузка последних 100 сообщений при открытии чата
- ✅ **REST API** endpoint `GET /api/v1/messages?chatId=...` для получения истории
- ✅ **WebSocket соединение** с автоматическим переподключением
- ✅ **Регистрация пользователей** по ID
- ✅ **Отправка сообщений** конкретному получателю (senderId, receiverId, text)
- ✅ **Получение сообщений** в реальном времени
- ✅ **Визуальное различение** своих и чужих сообщений
- ✅ **Автопрокрутка** к новым сообщениям
- ✅ **Оптимистичное обновление** UI при отправке
- ✅ **Состояние загрузки** при получении истории сообщений

### Мокированные ID для тестирования:
- **Я (текущий пользователь)**: ID = `1`
- **Собеседник**: ID = `2`

Для тестирования чата между двумя пользователями откройте два окна браузера и используйте разные user ID.

## 📊 Структура базы данных

### Таблицы:

**users**:
- `id` (UUID) - уникальный идентификатор
- `username` (String, unique) - имя пользователя
- `password_hash` (String) - хэш пароля
- `created_at`, `updated_at` (DateTime)

**messages**:
- `id` (UUID) - уникальный идентификатор
- `sender_id` (UUID, FK) - ID отправителя
- `receiver_id` (UUID, FK) - ID получателя
- `chat_room_id` (String) - идентификатор чата (например, "1_2")
- `text` (Text) - текст сообщения
- `timestamp` (DateTime) - время отправки

## 🔮 Будущие улучшения

- [x] База данных для хранения сообщений и пользователей
- [x] Аутентификация и авторизация (JWT)
- [x] Темная тема
- [ ] Файловые вложения
- [ ] Групповые чаты
- [ ] Уведомления
- [ ] Мобильное приложение (React Native)
- [ ] Эмодзи и стикеры

## 📄 Лицензия

MIT

