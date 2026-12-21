/* ============================================================
   FlashStudy (LinguaFlow BTL-07) — TASK-25: JS quản lý người dùng
   Tệp: js/users.js
   Checklist:
     - Hiển thị & tìm kiếm / lọc danh sách người dùng
     - Khóa / mở tài khoản (có bảo vệ Admin cuối cùng & hoàn tác)
     - Đổi vai trò (Sinh viên / Giảng viên / Admin)
     - Thêm / sửa / xóa tài khoản, đồng bộ localStorage & FlashAPI
   ============================================================ */
(function (global) {
  'use strict';

  const UKEY = 'fs-users-v1';

  const ROLE_LABELS = {
    student: 'Sinh viên',
    teacher: 'Giảng viên',
    admin:   'Admin'
  };

  function createSeedUsers() {
    return [
      { id: 'u1', name: 'Nguyễn Minh Quang', email: 'quang.sv@e.tlu.edu.vn',   role: 'student', level: 'B1', status: 'active', streak: 7,  learnedCount: 148, createdAt: '2026-09-05T08:00:00Z' },
      { id: 'u2', name: 'Lê Thảo Vy',        email: 'vy.sv@e.tlu.edu.vn',      role: 'student', level: 'A2', status: 'active', streak: 4,  learnedCount: 86,  createdAt: '2026-09-08T09:15:00Z' },
      { id: 'u3', name: 'Phạm Đức Anh',      email: 'ducanh.sv@e.tlu.edu.vn',  role: 'student', level: 'B2', status: 'locked', streak: 0,  learnedCount: 210, createdAt: '2026-09-12T10:30:00Z' },
      { id: 'u4', name: 'Trần Thu Hà',       email: 'ha.sv@e.tlu.edu.vn',      role: 'student', level: 'B1', status: 'active', streak: 12, learnedCount: 265, createdAt: '2026-09-15T14:20:00Z' },
      { id: 'u5', name: 'ThS. Trần Thị Bích',email: 'bich.gv@e.tlu.edu.vn',    role: 'teacher', level: 'C1', status: 'active', streak: 15, learnedCount: 0,   createdAt: '2026-08-20T07:45:00Z' },
      { id: 'u6', name: 'ThS. Hoàng Quốc Bảo',email:'bao.gv@e.tlu.edu.vn',     role: 'teacher', level: 'C1', status: 'active', streak: 9,  learnedCount: 0,   createdAt: '2026-08-25T08:30:00Z' },
      { id: 'u7', name: 'Dương Tuấn Phong',  email: 'phong.admin@e.tlu.edu.vn',role: 'admin',   level: 'C1', status: 'active', streak: 21, learnedCount: 320, createdAt: '2026-08-01T07:00:00Z' }
    ];
  }

  function readUsersSync() {
    try {
      const raw = JSON.parse(global.localStorage.getItem(UKEY));
      if (Array.isArray(raw) && raw.length) return raw;
    } catch {}
    const seeded = createSeedUsers();
    global.localStorage.setItem(UKEY, JSON.stringify(seeded));
    return seeded;
  }

  function writeUsersSync(list) {
    global.localStorage.setItem(UKEY, JSON.stringify(list));
  }

  async function loadUsers() {
    if (global.FlashAPI && global.FlashAPI.users) {
      try {
        const list = await global.FlashAPI.users.list();
        if (Array.isArray(list) && list.length) return list;
      } catch {}
    }
    return readUsersSync();
  }

  const $ = id => document.getElementById(id);

  function initials(name) {
    const parts = String(name || '?').trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function validEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
  }

  /* Toast + nút Hoàn tác */
  let toastTimer;
  function showToast(msg, action) {
    const toast = $('toast');
    if (!toast) return;
    toast.textContent = '';
    const span = document.createElement('span');
    span.textContent = msg;
    toast.appendChild(span);
    if (action) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = action.label;
      btn.style.cssText = 'font:inherit;font-weight:800;color:var(--green-deep);background:var(--mint);border:0;border-radius:var(--radius-pill);padding:6px 14px;cursor:pointer';
      btn.addEventListener('click', () => { action.fn(); hideToast(); });
      toast.appendChild(btn);
    }
    toast.style.transform = 'translate(-50%, 0)';
    toast.style.opacity = '1';
    toast.style.pointerEvents = 'auto';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, action ? 4800 : 2800);
  }
  function hideToast() {
    const toast = $('toast');
    if (!toast) return;
    toast.style.transform = 'translate(-50%, 80px)';
    toast.style.opacity = '0';
    toast.style.pointerEvents = 'none';
  }
  global.showToast = showToast;

  function ensureThemeToggle() {
    const toggle = $('themeToggle');
    const label = $('themeLabel');
    if (!toggle || toggle.dataset.fsThemeBound) return;
    toggle.dataset.fsThemeBound = 'true';
    function apply(dark) {
      document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
      toggle.checked = dark;
      if (label) label.textContent = dark ? '☀️ Sáng' : '🌙 Tối';
      global.localStorage.setItem('fs-theme', dark ? 'dark' : 'light');
    }
    apply(global.localStorage.getItem('fs-theme') === 'dark');
    toggle.addEventListener('change', () => apply(toggle.checked));
  }

  async function init() {
    ensureThemeToggle();
    const tbody = $('userTbody');
    if (!tbody) return;

    let users = await loadUsers();
    let searchTerm = '';
    let roleFilter = '';
    let statusFilter = '';
    let sortDir = 1;

    function activeAdminCount(excludeId) {
      return users.filter(u => u.role === 'admin' && u.status === 'active' && u.id !== excludeId).length;
    }

    function persist() {
      writeUsersSync(users);
      if (global.FlashNav && typeof global.FlashNav.renderAll === 'function') {
        global.FlashNav.renderAll();
      }
    }

    function renderStats() {
      $('statTotal').textContent  = users.length;
      $('statActive').textContent = users.filter(u => u.status === 'active').length;
      $('statLocked').textContent = users.filter(u => u.status === 'locked').length;
      $('statStaff').textContent  = users.filter(u => u.role === 'teacher' || u.role === 'admin').length;
    }

    function renderTable() {
      tbody.textContent = '';
      renderStats();

      const shown = users
        .filter(u => !roleFilter || u.role === roleFilter)
        .filter(u => !statusFilter || u.status === statusFilter)
        .filter(u => {
          if (!searchTerm) return true;
          const hay = (u.name + ' ' + u.email + ' ' + u.id + ' ' + (ROLE_LABELS[u.role] || u.role)).toLowerCase();
          return hay.includes(searchTerm);
        })
        .sort((a, b) => a.name.localeCompare(b.name, 'vi') * sortDir);

      $('userCount').textContent = shown.length + ' tài khoản';
      const arrow = document.querySelector('[data-sort="name"] .sort-arrow');
      if (arrow) arrow.textContent = sortDir === 1 ? '▲' : '▼';

      if (!shown.length) {
        const tr = document.createElement('tr');
        const td = document.createElement('td');
        td.colSpan = 5;
        td.className = 'table-empty';
        td.textContent = 'Không tìm thấy tài khoản nào khớp điều kiện lọc.';
        tr.appendChild(td);
        tbody.appendChild(tr);
        return;
      }

      shown.forEach(u => {
        const tr = document.createElement('tr');
        if (u.status === 'locked') tr.classList.add('row-locked');

        /* Cột 1: Avatar + Tên + Email */
        const td1 = document.createElement('td');
        const cell = document.createElement('div');
        cell.className = 'user-cell';
        const av = document.createElement('span');
        av.className = 'avatar';
        av.textContent = initials(u.name);
        const info = document.createElement('div');
        const name = document.createElement('div');
        name.className = 'cell-title';
        name.textContent = u.name;
        const email = document.createElement('div');
        email.className = 'cell-sub';
        email.textContent = u.email + ' · mã ' + u.id;
        info.append(name, email);
        cell.append(av, info);
        td1.appendChild(cell);

        /* Cột 2: Trình độ & tiến độ */
        const td2 = document.createElement('td');
        const lvl = document.createElement('span');
        lvl.className = 'tag tag-blue';
        lvl.textContent = u.level || 'B1';
        const prog = document.createElement('div');
        prog.className = 'cell-sub';
        prog.style.marginTop = '4px';
        prog.textContent = u.role === 'student'
          ? (u.learnedCount || 0) + ' từ · 🔥 ' + (u.streak || 0) + ' ngày'
          : 'Tài khoản ' + (ROLE_LABELS[u.role] || u.role);
        td2.append(lvl, prog);

        /* Cột 3: Đổi vai trò trực tiếp */
        const td3 = document.createElement('td');
        const sel = document.createElement('select');
        sel.className = 'select role-select';
        sel.setAttribute('aria-label', 'Đổi vai trò của ' + u.name);
        ['student', 'teacher', 'admin'].forEach(r => {
          const opt = document.createElement('option');
          opt.value = r;
          opt.textContent = ROLE_LABELS[r];
          if (r === u.role) opt.selected = true;
          sel.appendChild(opt);
        });
        sel.addEventListener('change', () => changeRole(u.id, sel.value, sel));
        td3.appendChild(sel);

        /* Cột 4: Trạng thái */
        const td4 = document.createElement('td');
        const badge = document.createElement('span');
        badge.className = 'status-badge ' + (u.status === 'locked' ? 'status-locked' : 'status-active');
        badge.textContent = u.status === 'locked' ? '🔒 Đã khóa' : '● Hoạt động';
        td4.appendChild(badge);

        /* Cột 5: Thao tác (Khóa/Mở · Sửa · Xóa) */
        const td5 = document.createElement('td');
        const act = document.createElement('div');
        act.className = 'table-actions';

        const lockBtn = document.createElement('button');
        lockBtn.type = 'button';
        lockBtn.className = u.status === 'locked' ? 'btn btn-mint btn-sm' : 'btn btn-outline btn-sm';
        lockBtn.textContent = u.status === 'locked' ? '🔓 Mở khóa' : '🔒 Khóa';
        lockBtn.addEventListener('click', () => toggleLock(u.id));

        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'btn btn-ghost btn-sm';
        editBtn.textContent = 'Sửa';
        editBtn.addEventListener('click', () => openModal(u));

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'btn btn-danger btn-sm';
        delBtn.textContent = 'Xóa';
        delBtn.addEventListener('click', () => removeUser(u.id));

        act.append(lockBtn, editBtn, delBtn);
        td5.appendChild(act);

        tr.append(td1, td2, td3, td4, td5);
        tbody.appendChild(tr);
      });
    }

    /* Đổi vai trò người dùng */
    async function changeRole(id, newRole, selectEl) {
      const target = users.find(u => u.id === id);
      if (!target || target.role === newRole) return;
      if (target.role === 'admin' && newRole !== 'admin' && activeAdminCount(id) === 0) {
        if (selectEl) selectEl.value = 'admin';
        showToast('⚠ Phải giữ lại ít nhất 1 tài khoản Admin đang hoạt động.');
        return;
      }
      const prevRole = target.role;
      target.role = newRole;
      persist();
      if (global.FlashAPI && global.FlashAPI.users) {
        try { await global.FlashAPI.users.update(id, { role: newRole }); } catch {}
      }
      renderTable();
      showToast('✓ Đã đổi vai trò của ' + target.name + ' sang ' + ROLE_LABELS[newRole] + '.', {
        label: 'Hoàn tác',
        fn: () => {
          target.role = prevRole;
          persist();
          renderTable();
          showToast('↺ Đã hoàn tác vai trò về ' + ROLE_LABELS[prevRole] + '.');
        }
      });
    }

    /* Khóa / mở tài khoản */
    async function toggleLock(id) {
      const target = users.find(u => u.id === id);
      if (!target) return;
      const nextStatus = target.status === 'locked' ? 'active' : 'locked';
      if (nextStatus === 'locked' && target.role === 'admin' && activeAdminCount(id) === 0) {
        showToast('⚠ Không thể khóa tài khoản Admin hoạt động duy nhất.');
        return;
      }
      const prevStatus = target.status;
      target.status = nextStatus;
      persist();
      if (global.FlashAPI && global.FlashAPI.users) {
        try { await global.FlashAPI.users.update(id, { status: nextStatus }); } catch {}
      }
      renderTable();
      showToast(
        nextStatus === 'locked'
          ? '🔒 Đã khóa tài khoản ' + target.name + '.'
          : '🔓 Đã mở khóa tài khoản ' + target.name + '.',
        {
          label: 'Hoàn tác',
          fn: () => {
            target.status = prevStatus;
            persist();
            renderTable();
            showToast('↺ Đã khôi phục trạng thái tài khoản.');
          }
        }
      );
    }

    /* Xóa tài khoản (có Hoàn tác) */
    async function removeUser(id) {
      const idx = users.findIndex(u => u.id === id);
      if (idx < 0) return;
      const target = users[idx];
      if (target.role === 'admin' && activeAdminCount(id) === 0) {
        showToast('⚠ Không thể xóa tài khoản Admin hoạt động duy nhất.');
        return;
      }
      const [removed] = users.splice(idx, 1);
      persist();
      if (global.FlashAPI && global.FlashAPI.users) {
        try { await global.FlashAPI.users.remove(id); } catch {}
      }
      renderTable();
      showToast('Đã xóa tài khoản ' + removed.name + '.', {
        label: 'Hoàn tác',
        fn: () => {
          users.splice(Math.min(idx, users.length), 0, removed);
          persist();
          renderTable();
          showToast('✓ Đã khôi phục tài khoản ' + removed.name + '.');
        }
      });
    }

    /* Modal thêm / sửa tài khoản */
    const modal = $('userModal');
    const form = $('userForm');
    const uId = $('u-id'), uName = $('u-name'), uEmail = $('u-email'), uRole = $('u-role'), uLevel = $('u-level');

    function openModal(user) {
      $('f-name').classList.remove('invalid');
      $('f-email').classList.remove('invalid');
      if (user) {
        $('userModalTitle').textContent = 'Cập nhật tài khoản';
        $('btnSaveUser').textContent = 'Lưu thay đổi';
        uId.value = user.id;
        uName.value = user.name;
        uEmail.value = user.email;
        uRole.value = user.role;
        uLevel.value = user.level || 'B1';
      } else {
        $('userModalTitle').textContent = 'Thêm tài khoản mới';
        $('btnSaveUser').textContent = 'Tạo tài khoản';
        uId.value = '';
        form.reset();
        uLevel.value = 'B1';
      }
      modal.hidden = false;
      uName.focus();
    }

    function closeModal() {
      modal.hidden = true;
    }

    $('btnAddUser').addEventListener('click', () => openModal(null));
    $('btnCloseModal').addEventListener('click', closeModal);
    $('btnCancelModal').addEventListener('click', closeModal);
    modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !modal.hidden) closeModal();
    });

    uName.addEventListener('input', () => $('f-name').classList.remove('invalid'));
    uEmail.addEventListener('input', () => $('f-email').classList.remove('invalid'));

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const id = uId.value.trim();
      const name = uName.value.trim();
      const email = uEmail.value.trim().toLowerCase();
      const role = uRole.value;
      const level = uLevel.value;

      const okName = name.length >= 2;
      const duplicate = users.some(u => u.email.toLowerCase() === email && u.id !== id);
      const okEmail = validEmail(email) && !duplicate;

      $('f-name').classList.toggle('invalid', !okName);
      $('f-email').classList.toggle('invalid', !okEmail);
      $('emailErrText').textContent = duplicate
        ? 'Email này đã được sử dụng cho tài khoản khác.'
        : 'Vui lòng nhập địa chỉ email hợp lệ.';

      if (!okName || !okEmail) {
        showToast('⚠ Kiểm tra lại thông tin họ tên và email.');
        (okName ? uEmail : uName).focus();
        return;
      }

      if (id) {
        const target = users.find(u => u.id === id);
        if (target) {
          if (target.role === 'admin' && role !== 'admin' && activeAdminCount(id) === 0) {
            showToast('⚠ Phải giữ lại ít nhất 1 Admin đang hoạt động.');
            return;
          }
          target.name = name;
          target.email = email;
          target.role = role;
          target.level = level;
          persist();
          if (global.FlashAPI && global.FlashAPI.users) {
            try { await global.FlashAPI.users.update(id, { name, email, role, level }); } catch {}
          }
          showToast('✅ Đã cập nhật tài khoản ' + name + '.');
        }
      } else {
        const newUser = {
          id: 'u' + Date.now(),
          name,
          email,
          role,
          level,
          status: 'active',
          streak: 0,
          learnedCount: 0,
          createdAt: new Date().toISOString()
        };
        users.unshift(newUser);
        persist();
        if (global.FlashAPI && global.FlashAPI.users) {
          try { await global.FlashAPI.users.create(newUser); } catch {}
        }
        showToast('✅ Đã tạo tài khoản mới cho ' + name + '.');
      }

      closeModal();
      renderTable();
    });

    /* Sự kiện tìm kiếm, lọc, sắp xếp, khôi phục mẫu */
    $('userSearch').addEventListener('input', e => {
      searchTerm = e.target.value.trim().toLowerCase();
      renderTable();
    });
    $('roleFilter').addEventListener('change', e => {
      roleFilter = e.target.value;
      renderTable();
    });
    $('statusFilter').addEventListener('change', e => {
      statusFilter = e.target.value;
      renderTable();
    });
    document.querySelector('[data-sort="name"]').addEventListener('click', () => {
      sortDir *= -1;
      renderTable();
    });
    $('btnResetUsers').addEventListener('click', async () => {
      if (global.FlashAPI && global.FlashAPI.users) {
        users = await global.FlashAPI.users.reset();
      } else {
        users = createSeedUsers();
        persist();
      }
      renderTable();
      showToast('↻ Đã khôi phục danh sách người dùng mẫu.');
    });

    global.addEventListener('storage', e => {
      if (e.key === UKEY) {
        users = readUsersSync();
        renderTable();
      }
    });

    renderTable();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
