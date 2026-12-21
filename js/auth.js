/* ============================================================
   FlashStudy (LinguaFlow BTL-07) — TASK-23: Xác thực & phân quyền
   Tệp: js/auth.js
   Checklist:
     - Quản lý phiên đăng nhập theo 4 vai trò: Khách / Sinh viên / Giảng viên / Admin
     - Chặn truy cập trang không đúng quyền (guardPage / canAccess)
     - Đăng xuất & đồng bộ trạng thái tài khoản khóa với fs-users-v1
   ============================================================ */
(function (global) {
  'use strict';

  const AUTH_KEY  = 'fs-current-user-v1';
  const USERS_KEY = 'fs-users-v1';

  const ROLES = {
    guest: {
      code: 'guest',
      label: 'Khách',
      badgeClass: 'tag-outline',
      home: 'index.html'
    },
    student: {
      code: 'student',
      label: 'Sinh viên',
      badgeClass: 'tag-mint',
      home: 'flashcard.html'
    },
    teacher: {
      code: 'teacher',
      label: 'Giảng viên',
      badgeClass: 'tag-yellow',
      home: 'submissions.html'
    },
    admin: {
      code: 'admin',
      label: 'Admin',
      badgeClass: 'tag-coral',
      home: 'users.html'
    }
  };

  /* Tài khoản mẫu khớp với data/data.json để đăng nhập thử nhanh */
  const DEMO_ACCOUNTS = {
    student: {
      id: 'u1',
      name: 'Nguyễn Minh Quang',
      email: 'quang.sv@e.tlu.edu.vn',
      role: 'student',
      level: 'B1',
      status: 'active'
    },
    teacher: {
      id: 'u5',
      name: 'ThS. Trần Thị Bích',
      email: 'bich.gv@e.tlu.edu.vn',
      role: 'teacher',
      level: 'C1',
      status: 'active'
    },
    admin: {
      id: 'u7',
      name: 'Dương Tuấn Phong',
      email: 'phong.admin@e.tlu.edu.vn',
      role: 'admin',
      level: 'C1',
      status: 'active'
    }
  };

  /* Ma trận phân quyền từng trang trong toàn hệ thống */
  const PAGE_PERMISSIONS = {
    /* Trang công khai (Khách trở lên) */
    'index.html':               ['guest', 'student', 'teacher', 'admin'],
    'lessons.html':             ['guest', 'student', 'teacher', 'admin'],
    'visitor-preview.html':     ['guest', 'student', 'teacher', 'admin'],
    'login.html':               ['guest', 'student', 'teacher', 'admin'],
    'register.html':            ['guest', 'student', 'teacher', 'admin'],
    'forgot-password.html':     ['guest', 'student', 'teacher', 'admin'],
    '403.html':                 ['guest', 'student', 'teacher', 'admin'],
    '404.html':                 ['guest', 'student', 'teacher', 'admin'],

    /* Trang Sinh viên */
    'student.html':             ['student', 'admin'],
    'student-dashboard.html':   ['student', 'admin'],
    'flashcard.html':           ['guest', 'student', 'teacher', 'admin'],
    'student-flashcard.html':   ['student', 'admin'],
    'listening.html':           ['student', 'admin'],
    'student-listening.html':   ['student', 'admin'],
    'quiz.html':                ['student', 'admin'],
    'student-quiz.html':        ['student', 'admin'],
    'submit.html':              ['student', 'admin'],
    'student-submission.html':  ['student', 'admin'],

    /* Trang Giảng viên */
    'dashboard.html':           ['teacher', 'admin'],
    'teacher.html':             ['teacher', 'admin'],
    'teacher-dashboard.html':   ['teacher', 'admin'],
    'vocab-admin.html':         ['teacher', 'admin'],
    'teacher-vocab-manage.html':['teacher', 'admin'],
    'listening-admin.html':     ['teacher', 'admin'],
    'teacher-content-build.html':['teacher', 'admin'],
    'quiz-admin.html':          ['teacher', 'admin'],
    'teacher-assignment.html':  ['teacher', 'admin'],
    'submissions.html':         ['teacher', 'admin'],
    'grading.html':             ['teacher', 'admin'],
    'teacher-grading.html':     ['teacher', 'admin'],

    /* Trang Quản trị viên (Admin) */
    'users.html':               ['admin'],
    'admin.html':               ['admin'],
    'admin-dashboard.html':     ['admin'],
    'admin-user-management.html':['admin'],
    'admin-config.html':        ['admin']
  };

  function getCurrentPageName() {
    if (!global.location) return 'index.html';
    const parts = global.location.pathname.split('/').filter(Boolean);
    const last = parts[parts.length - 1] || 'index.html';
    return last.includes('.') ? last.toLowerCase() : 'index.html';
  }

  function readUsersStore() {
    try {
      const raw = global.localStorage.getItem(USERS_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  function emitAuthChange(user) {
    if (typeof global.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
      global.dispatchEvent(new CustomEvent('fs:auth-change', {
        detail: { user: user, role: user ? user.role : 'guest' }
      }));
    }
  }

  const ADMIN_PASSWORD = 'SVQUANG';

  function verifyAdminPassword(password) {
    return String(password || '') === ADMIN_PASSWORD;
  }

  /* Đọc người dùng hiện tại; đồng thời đồng bộ nếu Admin đổi vai trò hoặc khóa tài khoản */
  function getCurrentUser() {
    try {
      const raw = global.localStorage.getItem(AUTH_KEY);
      if (!raw) return null;
      const session = JSON.parse(raw);
      if (!session || !session.role || !ROLES[session.role]) return null;
      if (session.role === 'admin' && session.adminVerified !== true) {
        global.localStorage.removeItem(AUTH_KEY);
        return null;
      }

      const users = readUsersStore();
      if (users && session.id) {
        const fresh = users.find(u => u.id === session.id);
        if (fresh) {
          if (fresh.status === 'locked') {
            global.localStorage.removeItem(AUTH_KEY);
            return null;
          }
          if (fresh.role === 'admin' && session.adminVerified !== true) {
            global.localStorage.removeItem(AUTH_KEY);
            return null;
          }
          const synced = {
            id: fresh.id,
            name: fresh.name,
            email: fresh.email,
            role: fresh.role,
            level: fresh.level || 'B1',
            status: fresh.status,
            adminVerified: fresh.role === 'admin' ? session.adminVerified === true : false
          };
          if (synced.role !== session.role || synced.name !== session.name) {
            global.localStorage.setItem(AUTH_KEY, JSON.stringify(synced));
          }
          return synced;
        }
      }
      return session;
    } catch {
      return null;
    }
  }

  function getRole() {
    const u = getCurrentUser();
    return u ? u.role : 'guest';
  }

  function isLoggedIn() {
    return getCurrentUser() !== null;
  }

  function getRoleMeta(role) {
    return ROLES[role] || ROLES.guest;
  }

  /* Đăng nhập bằng email (kiểm tra danh sách fs-users-v1 hoặc tài khoản mẫu) */
  function login(email, password) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail) {
      return { ok: false, error: 'Vui lòng nhập địa chỉ email.' };
    }
    const users = readUsersStore() || Object.values(DEMO_ACCOUNTS);
    const found = users.find(u => String(u.email || '').toLowerCase() === cleanEmail);
    if (!found) {
      return { ok: false, error: 'Không tìm thấy tài khoản với email này.' };
    }
    if (found.status === 'locked') {
      return { ok: false, error: 'Tài khoản này đang bị khóa. Vui lòng liên hệ Admin.' };
    }
    if (found.role === 'admin') {
      if (!verifyAdminPassword(password)) {
        return { ok: false, error: 'Tài khoản Admin yêu cầu nhập đúng mật khẩu quản trị.' };
      }
    } else if (password !== undefined && String(password).length > 0 && String(password).length < 4) {
      return { ok: false, error: 'Mật khẩu cần tối thiểu 4 ký tự.' };
    }
    const session = {
      id: found.id,
      name: found.name,
      email: found.email,
      role: found.role,
      level: found.level || 'B1',
      status: found.status || 'active',
      adminVerified: found.role === 'admin'
    };
    global.localStorage.setItem(AUTH_KEY, JSON.stringify(session));
    emitAuthChange(session);
    return { ok: true, user: session };
  }

  /* Chuyển nhanh vai trò (phục vụ kiểm thử / trình diễn 4 vai trò; Admin bắt buộc xác thực mật khẩu) */
  function switchRole(role, options) {
    if (!ROLES[role]) return { ok: false, error: 'Vai trò không hợp lệ.' };
    if (role === 'guest') {
      global.localStorage.removeItem(AUTH_KEY);
      emitAuthChange(null);
      return { ok: true, user: null, role: 'guest' };
    }
    if (role === 'admin') {
      const current = getCurrentUser();
      const alreadyAdmin = current && current.role === 'admin' && current.adminVerified === true;
      const passOk = options && verifyAdminPassword(options.password);
      if (!alreadyAdmin && !passOk) {
        return { ok: false, requirePassword: true, error: 'Mật khẩu Admin không chính xác.' };
      }
    }
    const users = readUsersStore();
    let target = users && users.find(u => u.role === role && u.status !== 'locked');
    if (!target) target = DEMO_ACCOUNTS[role];
    const session = {
      id: target.id,
      name: target.name,
      email: target.email,
      role: target.role,
      level: target.level || 'B1',
      status: 'active',
      adminVerified: target.role === 'admin'
    };
    global.localStorage.setItem(AUTH_KEY, JSON.stringify(session));
    emitAuthChange(session);
    return { ok: true, user: session, role: session.role };
  }

  /* Đăng xuất: xóa phiên hiện tại và tùy chọn điều hướng */
  function logout(options) {
    const opts = options || {};
    global.localStorage.removeItem(AUTH_KEY);
    emitAuthChange(null);
    if (opts.redirect) {
      global.location.href = opts.redirect;
    }
    return { ok: true };
  }

  /* Kiểm tra quyền truy cập của 1 vai trò đối với 1 trang */
  function getAllowedRoles(pageName, explicitRoles) {
    if (Array.isArray(explicitRoles) && explicitRoles.length) return explicitRoles;
    if (typeof document !== 'undefined' && document.body && document.body.dataset.roles) {
      return document.body.dataset.roles.split(',').map(r => r.trim()).filter(Boolean);
    }
    const key = (pageName || getCurrentPageName()).toLowerCase();
    return PAGE_PERMISSIONS[key] || ['guest', 'student', 'teacher', 'admin'];
  }

  function canAccess(pageName, role, explicitRoles) {
    const currentRole = role || getRole();
    const allowed = getAllowedRoles(pageName, explicitRoles);
    return allowed.includes(currentRole);
  }

  /* Chặn truy cập trang không đúng quyền: ẩn nội dung chính, hiện màn hình 403 */
  function guardPage(explicitRoles) {
    if (typeof document === 'undefined' || !document.body) return true;
    if (document.body.dataset.noGuard === 'true') return true;

    const page = getCurrentPageName();
    const role = getRole();
    const allowed = getAllowedRoles(page, explicitRoles);
    const hasAccess = allowed.includes(role);

    const mainEl = document.querySelector('main');
    const headEl = document.querySelector('header.page-head');
    let gate = document.getElementById('fsAccessDeniedGate');

    if (hasAccess) {
      if (gate) gate.remove();
      if (mainEl) mainEl.hidden = false;
      if (headEl) headEl.hidden = false;
      return true;
    }

    if (mainEl) mainEl.hidden = true;
    if (headEl) headEl.hidden = true;

    if (!gate) {
      gate = document.createElement('section');
      gate.id = 'fsAccessDeniedGate';
      gate.className = 'section';
      gate.style.paddingTop = 'calc(64px + var(--space-7))';
      document.body.insertBefore(gate, mainEl || document.body.firstChild);
    }

    const roleMeta = getRoleMeta(role);
    const allowedLabels = allowed.map(r => getRoleMeta(r).label).join(' / ');
    const suggestedRole = allowed.find(r => r !== 'guest') || 'student';
    const suggestedMeta = getRoleMeta(suggestedRole);

    gate.textContent = '';
    const container = document.createElement('div');
    container.className = 'container';

    const box = document.createElement('div');
    box.className = 'access-denied';
    box.setAttribute('role', 'alert');

    const icon = document.createElement('div');
    icon.className = 'state-icon';
    icon.textContent = '🔒';

    const badge = document.createElement('span');
    badge.className = 'tag tag-coral';
    badge.textContent = '403 · Không đủ quyền truy cập';

    const h2 = document.createElement('h2');
    h2.style.marginTop = 'var(--space-3)';
    h2.textContent = 'Bạn không có quyền xem trang này';

    const desc = document.createElement('p');
    desc.textContent = 'Trang "' + page + '" chỉ dành cho vai trò: ' + allowedLabels +
      '. Vai trò hiện tại của bạn là "' + roleMeta.label + '".';

    const actions = document.createElement('div');
    actions.className = 'row';
    actions.style.justifyContent = 'center';

    const homeBtn = document.createElement('a');
    homeBtn.className = 'btn btn-outline';
    homeBtn.href = roleMeta.home;
    homeBtn.textContent = '← Về trang của ' + roleMeta.label;

    const switchBtn = document.createElement('button');
    switchBtn.type = 'button';
    switchBtn.className = 'btn btn-primary';
    switchBtn.textContent = 'Chuyển sang vai trò ' + suggestedMeta.label;
    switchBtn.addEventListener('click', () => {
      if (suggestedRole === 'admin' && global.FlashNav && typeof global.FlashNav.promptAdminSwitch === 'function') {
        global.FlashNav.promptAdminSwitch();
        return;
      }
      switchRole(suggestedRole);
    });

    actions.append(homeBtn, switchBtn);
    box.append(icon, badge, h2, desc, actions);
    container.appendChild(box);
    gate.appendChild(container);
    return false;
  }

  const FlashAuth = {
    AUTH_KEY,
    ROLES,
    DEMO_ACCOUNTS,
    PAGE_PERMISSIONS,
    verifyAdminPassword,
    getCurrentPageName,
    getCurrentUser,
    getRole,
    getRoleMeta,
    isLoggedIn,
    login,
    switchRole,
    logout,
    getAllowedRoles,
    canAccess,
    guardPage
  };

  global.FlashAuth = FlashAuth;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = FlashAuth;
  }
})(typeof window !== 'undefined' ? window : globalThis);
