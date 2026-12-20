// backend/db/init.js
const Database = require('better-sqlite3');
const db = new Database('database.sqlite');

// 1. Создаем базовую таблицу (если её вообще нет)
db.exec(`
  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    price INTEGER NOT NULL,
    category TEXT NOT NULL,
    description TEXT,
    image TEXT,
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP
  )
`);

// 2. ПРИНУДИТЕЛЬНО ДОБАВЛЯЕМ НОВЫЕ КОЛОНКИ (если база старая)
try { db.exec("ALTER TABLE products ADD COLUMN material TEXT"); console.log("Колонка material добавлена"); } catch (e) { /* уже есть */ }
try { db.exec("ALTER TABLE products ADD COLUMN color TEXT"); console.log("Колонка color добавлена"); } catch (e) { /* уже есть */ }
try { db.exec("ALTER TABLE products ADD COLUMN sizes TEXT"); console.log("Колонка sizes добавлена"); } catch (e) { /* уже есть */ }

// 3. Добавляем пользователей
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    isBlocked INTEGER DEFAULT 0
  )
`);

// 4. Добавляем начальные товары, если база пуста
const count = db.prepare('SELECT COUNT(*) as count FROM products').get().count;
if (count === 0) {
  const insertProduct = db.prepare('INSERT INTO products (title, price, category, description, material, color, sizes, image) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
  insertProduct.run('Диван «Осло»', 74900, 'Диваны', 'Трёхместный диван', 'Велюр', 'Графит', '220x95', 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=800');
  insertProduct.run('Стул «Вена»', 6900, 'Стулья', 'Классический стул', 'Бук', 'Орех', '45x52', 'https://images.unsplash.com/photo-1503602642458-232111445657?w=800');
  console.log('Добавлены тестовые товары');
}

console.log('База данных готова к работе');
module.exports = db;