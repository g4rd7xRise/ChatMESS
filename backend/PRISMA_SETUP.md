# Prisma Setup Instructions

## Установка и настройка

1. **Установите зависимости:**
   ```bash
   npm install
   ```

2. **Настройте базу данных:**
   
   Создайте файл `.env` в корне папки `backend/`:
   ```env
   DATABASE_URL="postgresql://user:password@localhost:5432/chat_db?schema=public"
   PORT=3001
   NODE_ENV=development
   ```

3. **Сгенерируйте Prisma Client:**
   ```bash
   npm run db:generate
   ```

4. **Примените миграции:**
   ```bash
   npm run db:migrate
   ```

   Это создаст таблицы `users` и `messages` в вашей базе данных.

5. **(Опционально) Откройте Prisma Studio для просмотра данных:**
   ```bash
   npm run db:studio
   ```

## Структура базы данных

### Таблица `users`
- `id` - UUID (первичный ключ)
- `username` - уникальное имя пользователя
- `password_hash` - хэш пароля
- `created_at`, `updated_at` - временные метки

### Таблица `messages`
- `id` - UUID (первичный ключ)
- `sender_id` - UUID (внешний ключ к users.id)
- `receiver_id` - UUID (внешний ключ к users.id)
- `chat_room_id` - строка, идентификатор чата (например, "1_2")
- `text` - текст сообщения
- `timestamp` - время отправки

## Важно для тестирования

Для работы с мокированными ID (1, 2) вам нужно:

1. Создать тестовых пользователей в таблице `users` с соответствующими UUID или изменить схему для использования строковых ID.

2. Временно для тестирования можно использовать простые строки как ID, но в продакшене рекомендуется использовать UUID.

3. При создании сообщений через WebSocket, система автоматически создаст `chat_room_id` в формате `{minId}_{maxId}` (например, "1_2" для пользователей с ID "1" и "2").

