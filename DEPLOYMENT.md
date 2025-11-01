# 🚀 Полное руководство по настройке и деплою

## 📦 Быстрая настройка (для разработки)

### Шаг 1: Backend

```bash
cd backend
npm install
npm run setup
```

Скрипт `setup` автоматически:
- ✅ Создаст `.env` файл
- ✅ Сгенерирует Prisma Client  
- ✅ Применит миграции к SQLite

### Шаг 2: Frontend

```bash
cd frontend
npm install
```

### Шаг 3: Запуск

**Терминал 1 (Backend):**
```bash
cd backend
npm run dev
```

**Терминал 2 (Frontend):**
```bash
cd frontend
npm run dev
```

Приложение будет доступно на `http://localhost:3000`

---

## 🐘 Продакшн с PostgreSQL

### Вариант A: Docker (если установлен Docker Desktop)

1. **Запустите PostgreSQL:**
```bash
cd backend
docker-compose up -d
```

2. **Измените схему Prisma:**
```bash
copy prisma\schema.prod.prisma prisma\schema.prisma
```

3. **Обновите `.env`:**
```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/chat_db?schema=public"
JWT_SECRET="ваш-безопасный-ключ"
```

4. **Примените миграции:**
```bash
npm run db:generate
npm run db:migrate
```

### Вариант B: Локальный PostgreSQL

1. Установите PostgreSQL с [postgresql.org](https://www.postgresql.org/download/windows/)
2. Создайте базу данных через pgAdmin или psql
3. Обновите `DATABASE_URL` в `.env`

---

## ☁️ Деплой на облачные платформы

### Backend → Railway (рекомендуется)

1. Зайдите на [railway.app](https://railway.app) и залогиньтесь через GitHub
2. Создайте новый проект → "Deploy from GitHub repo"
3. Выберите репозиторий
4. Добавьте PostgreSQL базу:
   - Нажмите "+ New" → "Database" → "Add PostgreSQL"
5. Настройте переменные окружения:
   - Перейдите в "Variables"
   - Добавьте:
     ```
     JWT_SECRET=<сгенерируйте-случайный-ключ>
     NODE_ENV=production
     ```
   - `DATABASE_URL` добавится автоматически из PostgreSQL
6. Railway автоматически определит и запустит backend

**Важно:** Установите Root Directory в настройках: `backend`

### Backend → Render

1. Зайдите на [render.com](https://render.com)
2. New → Web Service → Подключите репозиторий
3. Настройки:
   - **Name:** chat-backend
   - **Root Directory:** backend
   - **Environment:** Node
   - **Build Command:** `npm install && npm run db:generate`
   - **Start Command:** `npm run db:migrate:prod && npm start`
4. Добавьте PostgreSQL базу данных
5. Переменные окружения добавятся автоматически

### Frontend → Vercel

1. Зайдите на [vercel.com](https://vercel.com)
2. Import Project → Подключите репозиторий
3. Настройки:
   - **Root Directory:** frontend
   - **Framework Preset:** Next.js
4. Добавьте переменные окружения:
   ```
   NEXT_PUBLIC_API_URL=https://your-backend.railway.app
   NEXT_PUBLIC_WS_URL=wss://your-backend.railway.app/ws
   ```
5. Deploy!

---

## 🔧 Ручная настройка без скриптов

### 1. Создайте `.env` в `backend/`

```env
PORT=3001
NODE_ENV=development
DATABASE_URL="file:./dev.db"
JWT_SECRET=dev-secret-key-change-in-production
```

### 2. Генерация Prisma Client

```bash
cd backend
npm run db:generate
```

### 3. Применение миграций

```bash
npm run db:migrate
```

### 4. Запуск

```bash
npm run dev
```

---

## 🎯 Полный чеклист деплоя

### Backend
- [ ] Зависимости установлены (`npm install`)
- [ ] `.env` файл создан и настроен
- [ ] `JWT_SECRET` установлен (не дефолтный!)
- [ ] Prisma Client сгенерирован
- [ ] Миграции применены
- [ ] База данных доступна
- [ ] Сервер запускается без ошибок
- [ ] WebSocket работает

### Frontend
- [ ] Зависимости установлены
- [ ] Переменные окружения настроены
- [ ] Сборка проходит успешно (`npm run build`)
- [ ] API URL и WebSocket URL указывают на бэкенд

### Облачные платформы
- [ ] Репозиторий подключен
- [ ] Root Directory указан правильно
- [ ] Переменные окружения добавлены
- [ ] База данных создана
- [ ] Домен настроен (опционально)
- [ ] SSL сертификат активен (HTTPS/WSS)

---

## 🔐 Генерация безопасного JWT Secret

**Windows PowerShell:**
```powershell
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

**Linux/Mac:**
```bash
openssl rand -hex 64
```

---

## 📞 Получение URL после деплоя

### Railway
После деплоя получите URL в настройках сервиса → "Settings" → "Domains"

### Render
URL будет показан после первого деплоя в формате: `https://your-app.onrender.com`

### Vercel
URL будет показан после деплоя в формате: `https://your-app.vercel.app`

---

## 🐛 Решение проблем

### Backend не запускается

1. Проверьте логи на платформе
2. Убедитесь, что `DATABASE_URL` правильный
3. Проверьте, что миграции применены
4. Убедитесь, что порт правильный (Railway/Render используют переменную `PORT`)

### WebSocket не работает

1. Убедитесь, что используется `wss://` (не `ws://`) в продакшене
2. Проверьте, что платформа поддерживает WebSocket
3. Railway и Render поддерживают WebSocket из коробки

### CORS ошибки

Обновите CORS в `backend/server.js`:
```javascript
app.use(cors({
  origin: process.env.FRONTEND_URL || '*',
  credentials: true
}));
```

---

## 📚 Дополнительные ресурсы

- [Railway Documentation](https://docs.railway.app)
- [Render Documentation](https://render.com/docs)
- [Vercel Documentation](https://vercel.com/docs)
- [Prisma Documentation](https://www.prisma.io/docs)

