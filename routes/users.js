// backend/routes/users.js
const express = require('express');
const bcrypt = require('bcrypt');
const db = require('../db/init');
const checkAdmin = require('../middleware/checkAdmin');
const router = express.Router();

router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: 'Заполните все поля' });

    const hashedPassword = await bcrypt.hash(password, 10);
    const insert = db.prepare('INSERT INTO users (name, email, password) VALUES (?, ?, ?)');
    const result = insert.run(name, email, hashedPassword);
    res.status(201).json({ id: result.lastInsertRowid, name, email });
  } catch (error) {
    res.status(400).json({ error: 'Email уже используется' });
  }
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  
  if (!user) return res.status(401).json({ error: 'Неверный email или пароль' });
  if (user.isBlocked) return res.status(403).json({ error: 'Аккаунт заблокирован' });

  const isValid = await bcrypt.compare(password, user.password);
  if (!isValid) return res.status(401).json({ error: 'Неверный email или пароль' });

  res.json({ id: user.id, name: user.name, email: user.email });
});

router.get('/', checkAdmin, (req, res) => {
  const users = db.prepare('SELECT id, name, email, isBlocked FROM users').all();
  res.json(users);
});

router.patch('/:id/block', checkAdmin, (req, res) => {
  const { isBlocked } = req.body;
  db.prepare('UPDATE users SET isBlocked = ? WHERE id = ?').run(isBlocked ? 1 : 0, req.params.id);
  res.json({ success: true });
});

router.delete('/:id', checkAdmin, (req, res) => {
  db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;