# Быстрая настройка

## Шаг 1: Установка зависимостей

Уже выполнено! ✅

## Шаг 2: Генерация Prisma Client

Уже выполнено! ✅

## Шаг 3: Настройка базы данных

**ВАЖНО**: Создайте файл `.env` в папке `backend/` со следующим содержимым:

```env
PORT=3001
NODE_ENV=development
DATABASE_URL="postgresql://user:password@localhost:5432/chat_db?schema=public"
```

Замените:
- `user` - имя пользователя PostgreSQL
- `password` - пароль PostgreSQL
- `localhost:5432` - адрес и порт вашей БД (если отличается)
- `chat_db` - имя базы данных (если отличается)

### Если у вас нет PostgreSQL:

Вы можете запустить PostgreSQL через Docker:

```bash
docker run --name postgres-chat -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=password -e POSTGRES_DB=chat_db -p 5432:5432 -d postgres:14
```

Тогда DATABASE_URL будет:
```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/chat_db?schema=public"
```

## Шаг 4: Применение миграций

После создания `.env` файла выполните:

```bash
cd backend
npm run db:migrate
```

Это создаст таблицы `users` и `messages` в базе данных.

## Шаг 5: Запуск сервера

Теперь можно запустить сервер:

```bash
npm run dev
```

## Важно для тестирования

Так как мы используем мокированные ID (1, 2), внешние ключи между `users` и `messages` временно отключены. Сообщения будут сохраняться в БД даже без существующих пользователей в таблице `users`.

Для полноценной работы рекомендуется:
1. Создать пользователей в таблице `users` с ID "1" и "2"
2. Или изменить ID на UUID и создать соответствующих пользователей

