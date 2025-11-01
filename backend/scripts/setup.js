import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

console.log('🔧 Настройка проекта...\n');

// Проверка .env файла
const envPath = path.join(rootDir, '.env');
const envExamplePath = path.join(rootDir, '.env.example');

if (!fs.existsSync(envPath)) {
  console.log('📝 Создание .env файла из .env.example...');
  if (fs.existsSync(envExamplePath)) {
    fs.copyFileSync(envExamplePath, envPath);
    console.log('✅ Файл .env создан!\n');
  } else {
    console.log('⚠️  Файл .env.example не найден. Создайте .env вручную.\n');
  }
} else {
  console.log('✅ Файл .env уже существует.\n');
}

// Генерация Prisma Client
console.log('📦 Генерация Prisma Client...');
try {
  execSync('npm run db:generate', { cwd: rootDir, stdio: 'inherit' });
  console.log('✅ Prisma Client сгенерирован!\n');
} catch (error) {
  console.error('❌ Ошибка генерации Prisma Client:', error.message);
  process.exit(1);
}

// Применение миграций
console.log('🗄️  Применение миграций базы данных...');
try {
  execSync('npm run db:migrate -- --name init', { cwd: rootDir, stdio: 'inherit' });
  console.log('✅ Миграции применены!\n');
} catch (error) {
  console.error('❌ Ошибка применения миграций:', error.message);
  console.log('💡 Попробуйте выполнить: npm run db:migrate\n');
}

console.log('✨ Настройка завершена!\n');
console.log('🚀 Запустите сервер: npm run dev\n');

