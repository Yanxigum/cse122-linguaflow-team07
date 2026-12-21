/* ============================================================
   FlashStudy (LinguaFlow BTL-07) — TASK-23: JS điều hướng theo vai trò
   Tệp: js/nav.js (nạp sau js/auth.js)
   Checklist:
     - Menu đổi theo vai trò (Khách / Sinh viên / Giảng viên / Admin)
     - Chặn truy cập trang không đúng quyền (gọi FlashAuth.guardPage)
     - Nút đăng xuất + đồng bộ nhiều tab + modal đăng nhập nhanh
   ============================================================ */
(function (global) {
  'use strict';

  /* Danh sách menu cho từng vai trò */
  const ROLE_MENUS = {
    guest: [
      { label: 'Trang chủ',     href: 'index.html',     icon: '🏠' },
      { label: 'Học thử mẫu',   href: 'lessons.html',   icon: '✨' },
      { label: 'Flashcard mẫu', href: 'flashcard.html', icon: '🗂️' }
    ],
    student: [
      { label: 'Trang chủ',  href: 'index.html',     icon: '🏠' },
      { label: 'Bài học',    href: 'lessons.html',   icon: '📘' },
      { label: 'Flashcard',  href: 'flashcard.html', icon: '🗂️' },
      { label: 'Luyện nghe', href: 'listening.html', icon: '🎧' },
      { label: 'Làm Quiz',   href: 'quiz.html',      icon: '❓' },
      { label: 'Nộp bài',    href: 'submit.html',    icon: '📤' }
    ],
    teacher: [
      { label: 'Dashboard', href: 'dashboard.html',       icon: '📊' },
      { label: 'Từ vựng',   href: 'vocab-admin.html',     icon: '📚' },
      { label: 'Bài nghe',  href: 'listening-admin.html', icon: '🎧' },
      { label: 'Tạo quiz',  href: 'quiz-admin.html',      icon: '🧩' },
      { label: 'Bài nộp',   href: 'submissions.html',     icon: '📥' },
      { label: 'Chấm bài',  href: 'grading.html',         icon: '✅' }
    ],
    admin: [
      { label: 'Dashboard',  href: 'dashboard.html',   icon: '📊' },
      { label: 'Người dùng', href: 'users.html',       icon: '👥' },
      { label: 'Bài nộp',    href: 'submissions.html', icon: '📥' },
      { label: 'Chấm bài',   href: 'grading.html',     icon: '✅' },
      { label: 'Từ vựng',    href: 'vocab-admin.html', icon: '📚' },
      { label: 'Tạo quiz',   href: 'quiz-admin.html',  icon: '🧩' }
    ]
  };

  function getAuth() {
    return global.FlashAuth || null;
  }

  function initials(name) {
    const parts = String(name || '?').trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  /* Hiển thị toast nếu trang có phần tử #toast */
  function notify(msg) {
    if (typeof global.showToast === 'function') {
      global.showToast(msg);
      return;
    }
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.style.transform = 'translate(-50%, 0)';
    toast.style.opacity = '1';
    clearTimeout(toast._navTimer);
    toast._navTimer = setTimeout(() => {
      toast.style.transform = 'translate(-50%, 80px)';
      toast.style.opacity = '0';
    }, 2600);
  }

  /* Dựng lại thanh menu chính (.nav-links) theo vai trò hiện tại */
  function renderTopMenu(role, currentPage) {
    const list = document.querySelector('.nav-links');
    if (!list) return;
    const items = ROLE_MENUS[role] || ROLE_MENUS.guest;
    const isUl = list.tagName === 'UL' || list.tagName === 'OL';
    list.textContent = '';

    items.forEach(item => {
      const a = document.createElement('a');
      a.href = item.href;
      a.textContent = item.label;
      if (item.href.toLowerCase() === currentPage) {
        a.classList.add('active');
        a.setAttribute('aria-current', 'page');
      }
      if (isUl) {
        const li = document.createElement('li');
        li.appendChild(a);
        list.appendChild(li);
      } else {
        list.appendChild(a);
      }
    });
  }

  /* Dựng lại menu sidebar (.sidebar-nav) nếu trang sử dụng bố cục có sidebar */
  function renderSidebarMenu(role, currentPage, user) {
    const nav = document.querySelector('.sidebar-nav');
    if (!nav) return;
    const items = ROLE_MENUS[role] || ROLE_MENUS.guest;
    nav.textContent = '';

    items.forEach(item => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.className = 'sidebar-link' + (item.href.toLowerCase() === currentPage ? ' active' : '');
      a.href = item.href;
      if (item.href.toLowerCase() === currentPage) a.setAttribute('aria-current', 'page');

      const ic = document.createElement('span');
      ic.textContent = item.icon;
      const tx = document.createElement('span');
      tx.textContent = item.label;
      a.append(ic, tx);
      li.appendChild(a);
      nav.appendChild(li);
    });

    const profileName = document.getElementById('sidebarUserName');
    const profileRole = document.getElementById('sidebarUserRole');
    const profileAvatar = document.getElementById('sidebarUserAvatar');
    const auth = getAuth();
    const meta = auth ? auth.getRoleMeta(role) : { label: role };
    if (profileName) profileName.textContent = user ? user.name : 'Khách vãng lai';
    if (profileRole) profileRole.textContent = meta.label;
    if (profileAvatar) profileAvatar.textContent = user ? initials(user.name) : 'K';
  }

  /* Cập nhật nhãn vai trò cạnh logo thương hiệu */
  function updateBrandBadge(role) {
    const auth = getAuth();
    if (!auth) return;
    const meta = auth.getRoleMeta(role);
    const badge = document.querySelector('[data-role-badge]') || document.querySelector('.navbar .brand .tag');
    if (badge) {
      badge.className = 'tag ' + meta.badgeClass;
      badge.textContent = meta.label;
    }
    const brand = document.querySelector('.navbar .brand');
    if (brand) brand.setAttribute('href', meta.home);
  }

  /* Tạo modal đăng nhập nhanh (hỗ trợ cả email thật trong fs-users-v1 và 1-click demo) */
  function openLoginModal() {
    const auth = getAuth();
    if (!auth) return;
    let backdrop = document.getElementById('fsLoginModal');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'fsLoginModal';
      backdrop.className = 'modal-backdrop';
      backdrop.innerHTML =
        '<div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="fsLoginTitle">' +
          '<div class="modal-head">' +
            '<h2 id="fsLoginTitle">Đăng nhập FlashStudy</h2>' +
            '<button type="button" class="btn btn-ghost btn-sm" id="fsLoginClose">✕ Đóng</button>' +
          '</div>' +
          '<form id="fsLoginForm" novalidate>' +
            '<div class="field">' +
              '<label class="label" for="fsLoginEmail">Email tài khoản <span class="req">*</span></label>' +
              '<input class="input" id="fsLoginEmail" type="email" placeholder="VD: phong.admin@e.tlu.edu.vn" required>' +
              '<span class="hint">Tài khoản bị khóa trong trang Quản lý người dùng sẽ không đăng nhập được.</span>' +
            '</div>' +
            '<div class="field">' +
              '<label class="label" for="fsLoginPass">Mật khẩu</label>' +
              '<input class="input" id="fsLoginPass" type="password" placeholder="Tối thiểu 4 ký tự (mô phỏng)">' +
            '</div>' +
            '<div class="alert alert-danger" id="fsLoginErr" hidden style="margin-bottom:var(--space-4)"></div>' +
            '<button type="submit" class="btn btn-primary btn-block">Đăng nhập</button>' +
          '</form>' +
          '<hr style="border:0;border-top:1px solid var(--line);margin:var(--space-5) 0">' +
          '<p class="small muted" style="margin-bottom:var(--space-3)">Hoặc chọn nhanh tài khoản demo theo vai trò:</p>' +
          '<div class="row">' +
            '<button type="button" class="btn btn-ghost btn-sm" data-quick-role="student">🎓 Sinh viên</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-quick-role="teacher">👩‍🏫 Giảng viên</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-quick-role="admin">🛡️ Admin</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(backdrop);

      backdrop.addEventListener('click', e => {
        if (e.target === backdrop) backdrop.hidden = true;
      });
      backdrop.querySelector('#fsLoginClose').addEventListener('click', () => {
        backdrop.hidden = true;
      });
      backdrop.querySelectorAll('[data-quick-role]').forEach(btn => {
        btn.addEventListener('click', () => {
          auth.switchRole(btn.dataset.quickRole);
          backdrop.hidden = true;
          notify('✓ Đã chuyển sang vai trò ' + auth.getRoleMeta(btn.dataset.quickRole).label + '.');
        });
      });
      backdrop.querySelector('#fsLoginForm').addEventListener('submit', e => {
        e.preventDefault();
        const email = backdrop.querySelector('#fsLoginEmail').value;
        const pass  = backdrop.querySelector('#fsLoginPass').value;
        const errBox = backdrop.querySelector('#fsLoginErr');
        const res = auth.login(email, pass);
        if (!res.ok) {
          errBox.textContent = res.error;
          errBox.hidden = false;
          return;
        }
        errBox.hidden = true;
        backdrop.hidden = true;
        notify('✓ Xin chào ' + res.user.name + ' (' + auth.getRoleMeta(res.user.role).label + ').');
      });
    }
    const errBox = backdrop.querySelector('#fsLoginErr');
    if (errBox) errBox.hidden = true;
    backdrop.hidden = false;
    const emailInput = backdrop.querySelector('#fsLoginEmail');
    if (emailInput) emailInput.focus();
  }

  /* Dựng khu thao tác vai trò & nút Đăng xuất trên navbar */
  function renderAuthControls(role, user) {
    const auth = getAuth();
    const inner = document.querySelector('.navbar-inner');
    if (!auth || !inner) return;

    let actions = inner.querySelector('.nav-actions[data-fs-nav-actions]');
    if (!actions) {
      actions = document.createElement('div');
      actions.className = 'nav-actions';
      actions.setAttribute('data-fs-nav-actions', 'true');
      const themeSwitch = inner.querySelector('.switch');
      if (themeSwitch) inner.insertBefore(actions, themeSwitch);
      else inner.appendChild(actions);
    }
    actions.textContent = '';

    /* Bộ chọn vai trò nhanh để kiểm thử menu & phân quyền */
    const select = document.createElement('select');
    select.className = 'nav-role-select';
    select.id = 'navRoleSwitcher';
    select.setAttribute('aria-label', 'Chọn vai trò hiển thị');
    ['guest', 'student', 'teacher', 'admin'].forEach(r => {
      const opt = document.createElement('option');
      opt.value = r;
      opt.textContent = auth.getRoleMeta(r).label;
      if (r === role) opt.selected = true;
      select.appendChild(opt);
    });
    select.addEventListener('change', () => {
      auth.switchRole(select.value);
      notify('🔄 Đã đổi vai trò: ' + auth.getRoleMeta(select.value).label);
    });
    actions.appendChild(select);

    if (user) {
      /* Thông tin tài khoản đang đăng nhập */
      const pill = document.createElement('span');
      pill.className = 'nav-user-pill';
      pill.title = user.name + ' (' + user.email + ')';
      const av = document.createElement('span');
      av.className = 'avatar';
      av.textContent = initials(user.name);
      const nm = document.createElement('span');
      nm.className = 'nav-user-name';
      nm.textContent = user.name;
      pill.append(av, nm);
      actions.appendChild(pill);

      /* Nút đăng xuất */
      const logoutBtn = document.createElement('button');
      logoutBtn.type = 'button';
      logoutBtn.id = 'btnLogout';
      logoutBtn.className = 'btn btn-outline nav-logout-btn';
      logoutBtn.textContent = 'Đăng xuất';
      logoutBtn.addEventListener('click', () => {
        auth.logout({ redirect: null });
        notify('👋 Đã đăng xuất. Bạn đang ở chế độ Khách.');
      });
      actions.appendChild(logoutBtn);
    } else {
      /* Nút đăng nhập khi là Khách */
      const loginBtn = document.createElement('button');
      loginBtn.type = 'button';
      loginBtn.id = 'btnOpenLogin';
      loginBtn.className = 'btn btn-primary nav-logout-btn';
      loginBtn.textContent = 'Đăng nhập';
      loginBtn.addEventListener('click', openLoginModal);
      actions.appendChild(loginBtn);
    }

    /* Nút đăng xuất ở sidebar (nếu trang có sidebar) */
    const sbLogout = document.getElementById('sidebarLogoutBtn');
    if (sbLogout) {
      sbLogout.hidden = !user;
      sbLogout.onclick = () => {
        auth.logout({ redirect: null });
        notify('👋 Đã đăng xuất. Bạn đang ở chế độ Khách.');
      };
    }
  }

  /* Khởi tạo công tắc sáng / tối nếu trang chưa tự gán */
  function bindThemeToggle() {
    const toggle = document.getElementById('themeToggle');
    const label  = document.getElementById('themeLabel');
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

  /* Nút mở/đóng sidebar trên thiết bị nhỏ */
  function bindSidebarToggle() {
    const btn = document.querySelector('.nav-toggle');
    const sidebar = document.querySelector('.app-sidebar, .sidebar');
    if (!btn || !sidebar || btn.dataset.fsSidebarBound) return;
    btn.dataset.fsSidebarBound = 'true';

    let backdrop = document.querySelector('.sidebar-backdrop');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.className = 'sidebar-backdrop';
      document.body.appendChild(backdrop);
    }
    function setOpen(open) {
      sidebar.classList.toggle('open', open);
      backdrop.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', String(open));
    }
    btn.addEventListener('click', () => setOpen(!sidebar.classList.contains('open')));
    backdrop.addEventListener('click', () => setOpen(false));
  }

  function renderAll() {
    const auth = getAuth();
    if (!auth) return;
    const user = auth.getCurrentUser();
    const role = user ? user.role : 'guest';
    const currentPage = auth.getCurrentPageName();

    updateBrandBadge(role);
    renderTopMenu(role, currentPage);
    renderSidebarMenu(role, currentPage, user);
    renderAuthControls(role, user);
    auth.guardPage();
  }

  function init() {
    bindThemeToggle();
    bindSidebarToggle();
    renderAll();

    global.addEventListener('fs:auth-change', renderAll);
    global.addEventListener('storage', e => {
      if (e.key === 'fs-current-user-v1' || e.key === 'fs-users-v1') {
        renderAll();
      }
    });
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }

  global.FlashNav = {
    ROLE_MENUS,
    renderAll,
    openLoginModal
  };
})(typeof window !== 'undefined' ? window : globalThis);
