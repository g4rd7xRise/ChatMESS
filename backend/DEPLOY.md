# Руководство по деплою

## 🚀 Быстрый старт для разработки (SQLite)

### 1. Настройка окружения

```bash
cd backend
npm install
npm run setup
```

Скрипт `setup` автоматически:
- Создаст `.env` файл из `.env.example`
- Сгенерирует Prisma Client
- Применит миграции к SQLite базе

### 2. Запуск сервера

```bash
npm run dev
```

Сервер запустится на `http://localhost:3001`

---

## 🐘 Продакшн с PostgreSQL

### Вариант 1: Docker Compose (рекомендуется)

1. **Измените схему Prisma на PostgreSQL:**

```bash
# Скопируйте продакшн схему
copy prisma\schema.prod.prisma prisma\schema.prisma
```

2. **Создайте `.env` файл:**

```env
PORT=3001
NODE_ENV=production
DATABASE_URL="postgresql://postgres:password@localhost:5432/chat_db?schema=public"
JWT_SECRET="your-very-secure-secret-key-here"
```

3. **Запустите PostgreSQL через Docker:**

```bash
docker-compose up -d
```

4. **Примените миграции:**

```bash
npm run db:generate
npm run db:migrate
```

5. **Запустите сервер:**

```bash
npm start
```

### Вариант 2: Локальный PostgreSQL

1. Установите PostgreSQL с официального сайта
2. Создайте базу данных:
```sql
CREATE DATABASE chat_db;
CREATE USER chat_user WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE chat_db TO chat_user;
```

3. Обновите `DATABASE_URL` в `.env`:
```env
DATABASE_URL="postgresql://chat_user:your_password@localhost:5432/chat_db?schema=public"
```

---

## ☁️ Деплой на облачные платформы

### Backend: Railway / Render

#### Railway

1. Создайте аккаунт на [railway.app](https://railway.app)
2. Создайте новый проект
3. Подключите GitHub репозиторий
4. Добавьте PostgreSQL сервис
5. Настройте переменные окружения:
   - `DATABASE_URL` (автоматически от Railway)
   - `JWT_SECRET` (случайная строка)
   - `PORT` (Railway устанавливает автоматически)
   - `NODE_ENV=production`

6. Railway автоматически запустит `npm start`

#### Render

1. Создайте аккаунт на [render.com](https://render.com)
2. Создайте новый Web Service
3. Подключите репозиторий
4. Настройки:
   - Build Command: `cd backend && npm install && npm run db:generate`
   - Start Command: `cd backend && npm run db:migrate:prod && npm start`
   - Environment: `Node`

5. Добавьте PostgreSQL базу данных
6. Настройте переменные окружения

### Frontend: Vercel

1. Создайте аккаунт на [vercel.com](https://vercel.com)
2. Импортируйте проект
3. Настройте переменные окружения:
   ```
   NEXT_PUBLIC_API_URL=https://your-backend-url.railway.app
   NEXT_PUBLIC_WS_URL=wss://your-backend-url.railway.app/ws
   ```
4. Deploy!

---

## 🔒 Важные настройки безопасности

### 1. JWT Secret

**НИКОГДА** не используйте дефолтный `JWT_SECRET` в продакшене!

Сгенерируйте безопасный ключ:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### 2. CORS

Обновите CORS настройки в `server.js` для продакшена:
```javascript
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));
```

### 3. Environment Variables

Всегда используйте переменные окружения для:
- `DATABASE_URL`
- `JWT_SECRET`
- `PORT`
- `NODE_ENV`

---

## 📋 Чеклист перед деплоем

- [ ] Все зависимости установлены
- [ ] `.env` файл настроен с правильными значениями
- [ ] `JWT_SECRET` изменен на безопасный ключ
- [ ] Prisma Client сгенерирован
- [ ] Миграции применены
- [ ] База данных создана и доступна
- [ ] CORS настроен для фронтенда
- [ ] Переменные окружения на платформе настроены
- [ ] Логи проверены на ошибки

---

## 🐛 Решение проблем

### Ошибка подключения к БД

1. Проверьте `DATABASE_URL` в `.env`
2. Убедитесь, что PostgreSQL запущен
3. Проверьте права доступа пользователя

### Ошибка миграций

```bash
npm run db:reset  # Осторожно: удаляет все данные!
npm run db:migrate
```

### WebSocket не работает

Убедитесь, что:
1. Используется `wss://` (не `ws://`) в продакшене
2. Платформа поддерживает WebSocket
3. Прокси настроен правильно

