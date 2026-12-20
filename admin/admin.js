// backend/admin/admin.js
const API_URL = 'http://localhost:8080/api';
let adminKey = '';

// Функция входа
window.login = function() {
  const input = document.getElementById('adminKey').value;
  if (!input) return;

  fetch(`${API_URL}/users`, { headers: { 'x-admin-key': input } })
    .then(async (res) => {
      if (res.status === 403) throw new Error('Неверный ключ администратора');
      if (!res.ok) throw new Error('Ошибка сервера');
      return res.json();
    })
    .then(() => {
      adminKey = input;
      document.getElementById('authBlock').classList.add('hidden');
      document.getElementById('dataBlock').classList.remove('hidden');
      loadData();
    })
    .catch(err => {
      document.getElementById('authError').textContent = err.message;
    });
};

// Функция выхода
window.logout = function() {
  adminKey = '';
  document.getElementById('dataBlock').classList.add('hidden');
  document.getElementById('authBlock').classList.remove('hidden');
  document.getElementById('adminKey').value = '';
};

// Загрузка всех данных
async function loadData() {
  try {
    const usersRes = await fetch(`${API_URL}/users`, { headers: { 'x-admin-key': adminKey } });
    const users = await usersRes.json();
    
    const productsRes = await fetch(`${API_URL}/products`);
    const products = await productsRes.json();

    renderUsers(users);
    renderProducts(products);
    updateStats(users, products);
  } catch (err) {
    console.error('Ошибка загрузки данных:', err);
  }
}

// Отрисовка пользователей
function renderUsers(users) {
  const tbody = document.querySelector('#usersTable tbody');
  tbody.innerHTML = '';
  if (!Array.isArray(users)) return;

  users.forEach(user => {
    const statusText = user.isBlocked ? '<span style="color:red">Заблокирован</span>' : '<span style="color:green">Активен</span>';
    const btnText = user.isBlocked ? 'Разблокировать' : 'Заблокировать';
    
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${user.id}</td>
      <td>${user.name}</td>
      <td>${user.email}</td>
      <td>${statusText}</td>
      <td>
        <button onclick="toggleBlock(${user.id}, ${user.isBlocked})" style="margin-right: 5px;">${btnText}</button>
        <button onclick="deleteUser(${user.id})">Удалить</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

// Отрисовка товаров
function renderProducts(products) {
  const tbody = document.querySelector('#productsTable tbody');
  tbody.innerHTML = '';
  if (!Array.isArray(products)) return;

  products.forEach(p => {
    let imgSrc = '—';
    if (p.image) {
      imgSrc = p.image.startsWith('http') ? p.image : `http://localhost:3000${p.image}`;
    }
    
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${p.id}</td>
      <td>${p.image ? `<img src="${imgSrc}" alt="${p.title}">` : 'Нет'}</td>
      <td>${p.title}</td>
      <td>${p.price} ₽</td>
      <td>
        <button onclick="editProduct(${p.id})" style="margin-right: 5px; background: #ffc107; color: black;">Изменить</button>
        <button onclick="deleteProduct(${p.id})">Удалить</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

// Обновление статистики
function updateStats(users, products) {
  document.getElementById('statUsers').textContent = users.length || 0;
  document.getElementById('statProducts').textContent = products.length || 0;
  const totalPrice = products.reduce((sum, p) => sum + Number(p.price), 0);
  document.getElementById('statPrice').textContent = new Intl.NumberFormat('ru-RU').format(totalPrice);
}

// Удаление пользователя
window.deleteUser = async function(id) {
  if (!confirm('Удалить пользователя?')) return;
  await fetch(`${API_URL}/users/${id}`, { method: 'DELETE', headers: { 'x-admin-key': adminKey } });
  loadData();
};

// Блокировка / разблокировка
window.toggleBlock = async function(id, currentStatus) {
  await fetch(`${API_URL}/users/${id}/block`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'x-admin-key': adminKey },
    body: JSON.stringify({ isBlocked: !currentStatus })
  });
  loadData();
};

// Удаление товара
window.deleteProduct = async function(id) {
  if (!confirm('Удалить товар?')) return;
  await fetch(`${API_URL}/products/${id}`, { method: 'DELETE', headers: { 'x-admin-key': adminKey } });
  loadData();
};

// Изменение товара
window.editProduct = async function(id) {
  try {
    const res = await fetch(`${API_URL}/products/${id}`);
    if (!res.ok) throw new Error('Товар не найден на сервере');
    const p = await res.json();

    const newTitle = prompt('Название товара:', p.title);
    if (newTitle === null) return;

    const newPrice = prompt('Цена (в рублях):', p.price);
    if (newPrice === null) return;

    const newCategory = prompt('Категория:', p.category);
    if (newCategory === null) return;

    const newDesc = prompt('Описание товара:', p.description || '');
    if (newDesc === null) return;

    // НОВЫЕ ПОЛЯ:
    const newMaterial = prompt('Материал:', p.material || '');
    if (newMaterial === null) return;

    const newColor = prompt('Цвет:', p.color || '');
    if (newColor === null) return;

    const newSizes = prompt('Габариты:', p.sizes || '');
    if (newSizes === null) return;

    // Отправляем на сервер
    const updateRes = await fetch(`${API_URL}/products/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'x-admin-key': adminKey },
      body: JSON.stringify({ 
        title: newTitle, 
        price: Number(newPrice), 
        category: newCategory, 
        description: newDesc,
        material: newMaterial,
        color: newColor,
        sizes: newSizes
      })
    });

    if (updateRes.ok) {
      loadData(); 
    } else {
      // Теперь мы покажем точную ошибку сервера!
      const errorData = await updateRes.json();
      alert('Ошибка сервера: ' + (errorData.error || 'Неизвестная ошибка'));
    }
  } catch (err) {
    alert('Ошибка: ' + err.message);
  }
};

// Обработка формы добавления товара
const form = document.getElementById('addProductForm');
if (form) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(form);

    try {
      const res = await fetch(`${API_URL}/products`, {
        method: 'POST',
        headers: { 'x-admin-key': adminKey },
        body: formData
      });

      if (res.ok) {
        form.reset();
        loadData();
      } else {
        const error = await res.json();
        alert('Ошибка: ' + (error.error || 'Не удалось добавить товар'));
      }
    } catch (err) {
      alert('Ошибка сети. Проверьте, запущен ли сервер.');
    }
  });
}