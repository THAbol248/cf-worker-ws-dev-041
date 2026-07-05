export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    // ========== صفحه ورود ==========
    if (path === '/' || path === '/login') {
      return new Response(loginPage, {
        headers: { 'Content-Type': 'text/html' },
      });
    }

    // ========== احراز هویت ==========
    if (path === '/api/auth' && request.method === 'POST') {
      const body = await request.json();
      const isValid = body.password === env.ADMIN_PASSWORD;
      if (isValid) {
        return new Response(JSON.stringify({ success: true }), {
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ error: 'رمز عبور اشتباه است' }), { status: 401 });
    }

    // ========== دریافت لیست کاربران ==========
    if (path === '/api/users') {
      const users = await env.KV_NAMESPACE.get('users', 'json');
      return new Response(JSON.stringify(users || []), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // ========== افزودن کاربر جدید ==========
    if (path === '/api/users' && request.method === 'POST') {
      const body = await request.json();
      const users = await env.KV_NAMESPACE.get('users', 'json') || [];
      const newUser = {
        id: Date.now().toString(),
        name: body.name || 'Unknown',
        active: true,
        config: {
          conm: 1,
          cfgs: 10,
          port: 443,
          protocol: 'VLESS'
        },
        traffic: {
          daily: 0,
          total: 0,
          limit: 20.00
        },
        createdAt: new Date().toISOString()
      };
      users.push(newUser);
      await env.KV_NAMESPACE.put('users', JSON.stringify(users));
      return new Response(JSON.stringify(newUser), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // ========== تغییر وضعیت کاربر ==========
    if (path.startsWith('/api/users/') && request.method === 'PATCH') {
      const id = path.split('/')[3];
      const body = await request.json();
      let users = await env.KV_NAMESPACE.get('users', 'json') || [];
      const index = users.findIndex(u => u.id === id);
      if (index !== -1) {
        users[index].active = body.active;
        await env.KV_NAMESPACE.put('users', JSON.stringify(users));
        return new Response(JSON.stringify(users[index]));
      }
      return new Response(JSON.stringify({ error: 'User not found' }), { status: 404 });
    }

    // ========== حذف کاربر ==========
    if (path.startsWith('/api/users/') && request.method === 'DELETE') {
      const id = path.split('/')[3];
      let users = await env.KV_NAMESPACE.get('users', 'json') || [];
      users = users.filter(u => u.id !== id);
      await env.KV_NAMESPACE.put('users', JSON.stringify(users));
      return new Response(JSON.stringify({ success: true }));
    }

    // ========== تولید کانفیگ VLESS ==========
    if (path === '/api/generate' && request.method === 'POST') {
      const body = await request.json();
      const config = {
        protocol: 'vless',
        address: '83e.workers.dev',
        port: 443,
        uuid: body.id || crypto.randomUUID(),
        encryption: 'none',
        flow: 'xtls-rprx-vision',
        network: 'tcp',
        name: body.name || 'Nahan Gate'
      };
      return new Response(JSON.stringify({ config }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // ========== داشبورد ==========
    if (path === '/dashboard') {
      return new Response(dashboardPage, {
        headers: { 'Content-Type': 'text/html' },
      });
    }

    return new Response('Not Found', { status: 404 });
  }
};

// ========== HTML صفحه ورود ==========
const loginPage = `<!DOCTYPE html>
<html lang="fa">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>دروازه نهان</title>
  <style>
    body { direction: rtl; background: #0b0b1a; color: #fff; font-family: sans-serif; display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; }
    .login-box { background: #1a1a2e; padding: 40px 30px; border-radius: 20px; box-shadow: 0 8px 32px rgba(0,0,0,0.5); width: 340px; text-align: center; }
    .login-box h1 { font-size: 24px; margin-bottom: 10px; color: #00d4ff; }
    .login-box .status { font-size: 14px; color: #4ade80; margin-bottom: 20px; }
    .login-box input { width: 100%; padding: 12px; margin: 10px 0; border: none; border-radius: 12px; background: #2a2a44; color: #fff; font-size: 16px; }
    .login-box button { width: 100%; padding: 12px; background: #00d4ff; border: none; border-radius: 12px; color: #0b0b1a; font-weight: bold; font-size: 18px; cursor: pointer; }
    .login-box button:hover { background: #00b4d8; }
    .error { color: #ff6b6b; margin-top: 10px; }
  </style>
</head>
<body>
  <div class="login-box">
    <h1>دروازه نهان</h1>
    <div class="status">🔒 اتصال امن | سیستم آنلاین</div>
    <input type="password" id="password" placeholder="رمز ورود / کلیکد اصلی">
    <button onclick="login()">ورود به سیستم</button>
    <div id="error" class="error"></div>
  </div>
  <script>
    async function login() {
      const pass = document.getElementById('password').value;
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: pass })
      });
      if (res.ok) {
        window.location.href = '/dashboard';
      } else {
        document.getElementById('error').textContent = 'رمز عبور اشتباه است';
      }
    }
  </script>
</body>
</html>`;

// ========== HTML داشبورد ==========
const dashboardPage = `<!DOCTYPE html>
<html lang="fa">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>داشبورد - دروازه نهان</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { direction: rtl; background: #0b0b1a; color: #fff; font-family: sans-serif; padding: 20px; }
    .container { max-width: 1200px; margin: 0 auto; }
    .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 30px; }
    .header h1 { color: #00d4ff; font-size: 28px; }
    .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 15px; margin-bottom: 30px; }
    .stat-card { background: #1a1a2e; padding: 20px; border-radius: 15px; text-align: center; }
    .stat-card span { display: block; font-size: 14px; color: #aaa; }
    .stat-card strong { font-size: 24px; display: block; margin-top: 5px; color: #00d4ff; }
    .search-bar { display: flex; gap: 10px; margin-bottom: 20px; }
    .search-bar input { flex: 1; padding: 12px; border-radius: 12px; border: none; background: #1a1a2e; color: #fff; }
    .search-bar button { padding: 12px 24px; border-radius: 12px; border: none; background: #00d4ff; color: #0b0b1a; font-weight: bold; cursor: pointer; }
    table { width: 100%; background: #1a1a2e; border-radius: 15px; overflow: hidden; }
    th, td { padding: 15px; text-align: right; border-bottom: 1px solid #2a2a44; }
    th { background: #2a2a44; color: #00d4ff; }
    .badge { padding: 5px 12px; border-radius: 20px; font-size: 12px; }
    .badge.active { background: #4ade80; color: #0b0b1a; }
    .badge.inactive { background: #ff6b6b; color: #fff; }
    .btn { padding: 6px 14px; border-radius: 8px; border: none; cursor: pointer; font-size: 13px; }
    .btn-primary { background: #00d4ff; color: #0b0b1a; }
    .btn-danger { background: #ff6b6b; color: #fff; }
    .modal { display: none; position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.7); justify-content: center; align-items: center; }
    .modal-content { background: #1a1a2e; padding: 40px; border-radius: 20px; width: 400px; }
    .modal-content input { width: 100%; padding: 12px; margin: 10px 0; border-radius: 12px; border: none; background: #2a2a44; color: #fff; }
    .modal-content button { padding: 12px 24px; border-radius: 12px; border: none; background: #00d4ff; color: #0b0b1a; font-weight: bold; cursor: pointer; margin-top: 10px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🚪 دروازه نهان</h1>
      <div>🌐 83e.workers.dev</div>
    </div>

    <div class="stats" id="stats">
      <div class="stat-card"><span>کل کاربران</span><strong id="totalUsers">0</strong></div>
      <div class="stat-card"><span>فعال</span><strong id="activeUsers">0</strong></div>
      <div class="stat-card"><span>غیرفعال</span><strong id="inactiveUsers">0</strong></div>
      <div class="stat-card"><span>ترافیک کل</span><strong id="totalTraffic">0.00 GB</strong></div>
    </div>

    <div class="search-bar">
      <input type="text" id="searchInput" placeholder="جستجو بر اساس نام یا شناسه...">
      <button onclick="openModal()">➕ افزودن کاربر جدید</button>
    </div>

    <table>
      <thead><tr><th>نام</th><th>وضعیت</th><th>کانفیگ</th><th>ترافیک</th><th>عملیات</th></tr></thead>
      <tbody id="usersTable"></tbody>
    </table>
  </div>

  <!-- مودال افزودن کاربر -->
  <div class="modal" id="addModal">
    <div class="modal-content">
      <h3>افزودن کاربر جدید</h3>
      <input type="text" id="userName" placeholder="نام کاربر">
      <button onclick="addUser()">ذخیره</button>
      <button onclick="closeModal()" style="background:#ff6b6b;">انصراف</button>
    </div>
  </div>

  <script>
    async function loadUsers() {
      const res = await fetch('/api/users');
      const users = await res.json();
      const tbody = document.getElementById('usersTable');
      tbody.innerHTML = '';
      
      let total = 0, active = 0, inactive = 0, traffic = 0;
      
      users.forEach(u => {
        if (u.active) active++; else inactive++;
        total++;
        traffic += u.traffic?.total || 0;
        
        const tr = document.createElement('tr');
        tr.innerHTML = \`
          <td>\${u.name}</td>
          <td><span class="badge \${u.active ? 'active' : 'inactive'}">\${u.active ? 'فعال' : 'غیرفعال'}</span></td>
          <td><button class="btn btn-primary" onclick="showConfig('\${u.id}')">مشاهده</button></td>
          <td>\${(u.traffic?.total || 0).toFixed(2)} GB</td>
          <td>
            <button class="btn btn-primary" onclick="toggleUser('\${u.id}', \${!u.active})">\${u.active ? 'غیرفعال' : 'فعال'}</button>
            <button class="btn btn-danger" onclick="deleteUser('\${u.id}')">🗑️</button>
          </td>
        \`;
        tbody.appendChild(tr);
      });
      
      document.getElementById('totalUsers').textContent = total;
      document.getElementById('activeUsers').textContent = active;
      document.getElementById('inactiveUsers').textContent = inactive;
      document.getElementById('totalTraffic').textContent = traffic.toFixed(2) + ' GB';
    }

    async function toggleUser(id, active) {
      await fetch(\`/api/users/\${id}\`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active })
      });
      loadUsers();
    }

    async function deleteUser(id) {
      if (confirm('آیا مطمئن هستید؟')) {
        await fetch(\`/api/users/\${id}\`, { method: 'DELETE' });
        loadUsers();
      }
    }

    async function addUser() {
      const name = document.getElementById('userName').value;
      await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name })
      });
      closeModal();
      loadUsers();
    }

    function openModal() {
      document.getElementById('addModal').style.display = 'flex';
    }
    function closeModal() {
      document.getElementById('addModal').style.display = 'none';
    }

    async function showConfig(id) {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, name: 'User-' + id.slice(-4) })
      });
      const data = await res.json();
      alert('کانفیگ VLESS:\n' + JSON.stringify(data.config, null, 2));
    }

    loadUsers();
  </script>
</body>
</html>`;
