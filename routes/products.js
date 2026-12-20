// backend/routes/products.js
const express = require('express');
const multer = require('multer');
const db = require('../db/init');
const checkAdmin = require('../middleware/checkAdmin');
const router = express.Router();

const storage = multer.diskStorage({
  destination: 'uploads/',
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});
const upload = multer({ storage });

// 1. Получить ВСЕ товары
router.get('/', (req, res) => {
  const products = db.prepare('SELECT * FROM products').all();
  res.json(products);
});

// 2. Получить ОДИН товар по ID (Именно этот маршрут у вас сломался)
router.get('/:id', (req, res) => {
  // Принудительно преобразуем ID в число, чтобы SQLite точно его нашел
  const productId = Number(req.params.id); 
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(productId);
  
  if (!product) {
    return res.status(404).json({ error: 'Товар не найден в базе данных' });
  }
  
  res.json(product);
});

// 3. Добавить товар
// 3. Добавить товар
router.post('/', checkAdmin, upload.single('image'), (req, res) => {
  try {
    const { title, price, category, description, material, color, sizes } = req.body;
    const imagePath = req.file ? `/uploads/${req.file.filename}` : null;

    const insert = db.prepare('INSERT INTO products (title, price, category, description, material, color, sizes, image) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    const result = insert.run(title, price, category, description || '', material || '', color || '', sizes || '', imagePath);
    
    res.status(201).json({ id: result.lastInsertRowid });
  } catch (error) {
    console.error('Ошибка при добавлении:', error.message);
    res.status(500).json({ error: 'Ошибка сервера при добавлении товара' });
  }
});

// 4. Изменить товар
router.patch('/:id', checkAdmin, (req, res) => {
  try {
    const { title, price, category, description, material, color, sizes } = req.body;
    const productId = Number(req.params.id);

    db.prepare('UPDATE products SET title = ?, price = ?, category = ?, description = ?, material = ?, color = ?, sizes = ? WHERE id = ?')
      .run(title, price, category, description || '', material || '', color || '', sizes || '', productId);
      
    res.json({ success: true });
  } catch (error) {
    console.error('Ошибка при обновлении:', error.message);
    res.status(500).json({ error: 'Ошибка сервера при обновлении' });
  }
});

// 5. Удалить товар
router.delete('/:id', checkAdmin, (req, res) => {
  const productId = Number(req.params.id);
  db.prepare('DELETE FROM products WHERE id = ?').run(productId);
  res.json({ success: true });
});

module.exports = router;