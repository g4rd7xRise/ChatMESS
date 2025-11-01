# 🚀 Инструкции по деплою

## 📋 Быстрая настройка (УЖЕ ВЫПОЛНЕНО ✅)

✅ База данных SQLite создана  
✅ Миграции применены  
✅ Prisma Client сгенерирован  
✅ .env файл настроен

---

## 🏃‍♂️ ЗАПУСК ПРЯМО СЕЙЧАС:

### Терминал 1 - Backend:
```powershell
cd backend
npm run dev
```

### Терминал 2 - Frontend:
```powershell
cd frontend
npm install
npm run dev
```

### Откройте: http://localhost:3000

---

## ☁️ ДЕПЛОЙ НА ОБЛАКО:

### Вариант 1: Railway (Backend) + Vercel (Frontend) - РЕКОМЕНДУЕТСЯ

#### Backend на Railway:

1. **Зайдите на [railway.app](https://railway.app)**
   - Войдите через GitHub
   
2. **Создайте новый проект:**
   - "New Project" → "Deploy from GitHub repo"
   - Выберите ваш репозиторий
   
3. **Настройте сервис:**
   - Нажмите на сервис → "Settings"
   - **Root Directory:** `backend`
   - **Build Command:** `npm install && npm run db:generate`
   - **Start Command:** `npm run db:migrate:prod && npm start`

4. **Добавьте PostgreSQL:**
   - "+ New" → "Database" → "Add PostgreSQL"
   - Railway автоматически добавит `DATABASE_URL`

5. **Настройте переменные окружения:**
   - Settings → Variables → Add:
     ```
     JWT_SECRET=<сгенерируйте-случайный-ключ>
     NODE_ENV=production
     FRONTEND_URL=https://your-frontend.vercel.app
     ```
   
6. **Получите URL:**
   - Settings → Networking → Copy Domain URL
   - Пример: `https://your-app.up.railway.app`

#### Frontend на Vercel:

1. **Зайдите на [vercel.com](https://vercel.com)**
   - Войдите через GitHub

2. **Import Project:**
   - "Add New" → "Project" → Import из GitHub
   - Выберите репозиторий

3. **Настройки:**
   - **Root Directory:** `frontend`
   - **Framework:** Next.js (определится автоматически)

4. **Environment Variables:**
   ```
   NEXT_PUBLIC_API_URL=https://your-backend.up.railway.app
   NEXT_PUBLIC_WS_URL=wss://your-backend.up.railway.app/ws
   ```

5. **Deploy!**
   - Нажмите "Deploy"
   - Через 2-3 минуты будет готово!

---

### Вариант 2: Render (всё на одной платформе)

#### Backend на Render:

1. Зайдите на [render.com](https://render.com)
2. New → Web Service
3. Подключите GitHub репозиторий
4. Настройки:
   - **Name:** chat-backend
   - **Root Directory:** `backend`
   - **Environment:** Node
   - **Build Command:** `npm install && npm run db:generate`
   - **Start Command:** `npm run db:migrate:prod && npm start`
5. Добавьте PostgreSQL базу данных
6. Переменные окружения добавятся автоматически

#### Frontend на Render:

1. New → Static Site
2. Подключите репозиторий
3. Root Directory: `frontend`
4. Build Command: `cd frontend && npm install && npm run build`
5. Publish Directory: `frontend/.next`
6. Environment Variables:
   ```
   NEXT_PUBLIC_API_URL=https://your-backend.onrender.com
   NEXT_PUBLIC_WS_URL=wss://your-backend.onrender.com/ws
   ```

---

## 🔐 Генерация безопасного JWT Secret

**PowerShell:**
```powershell
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Скопируйте результат в переменную `JWT_SECRET` на платформе!

---

## 📝 Чеклист после деплоя

- [ ] Backend URL получен (Railway/Render)
- [ ] Frontend URL получен (Vercel/Render)
- [ ] `NEXT_PUBLIC_API_URL` указывает на backend URL
- [ ] `NEXT_PUBLIC_WS_URL` использует `wss://` (не `ws://`)
- [ ] `JWT_SECRET` установлен (не дефолтный!)
- [ ] База данных подключена
- [ ] Миграции применены
- [ ] Приложение открывается в браузере
- [ ] Регистрация работает
- [ ] Вход работает
- [ ] Сообщения отправляются

---

## 🎯 Что должно работать:

1. ✅ Регистрация нового пользователя
2. ✅ Вход в систему
3. ✅ Загрузка истории сообщений
4. ✅ Отправка сообщений в реальном времени
5. ✅ Получение сообщений от других пользователей
6. ✅ Переключение темной/светлой темы
7. ✅ Автоматическое сохранение в БД

---

## 🆘 Помощь

Если что-то не работает:

1. Проверьте логи на платформе
2. Убедитесь, что все переменные окружения установлены
3. Проверьте, что URL правильные (https/wss в продакшене!)
4. Убедитесь, что миграции применены

Полная документация: [`DEPLOYMENT.md`](./DEPLOYMENT.md)

