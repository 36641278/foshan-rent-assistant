(function () {
  'use strict';

  var NS = 'fsa_mvp_';
  var API_BASE = window.FSA_API_BASE || ''; // 预留：后续接入后端后改成 https://api.example.com

  // 角色定义：landlord=房东, tenant=租客, admin=管理员
  var ROLES = {
    landlord: { label: '房东登录', icon: '🏠', desc: '发布房源、管理出租信息' },
    tenant:   { label: '租客登录', icon: '🔑', desc: '浏览房源、收藏对比、合同账单' },
    admin:    { label: '管理员登录', icon: '🛡', desc: '平台管理、房源审核、数据后台' }
  };
  function roleInfo(role) { return ROLES[role] || { label: '未知角色', icon: '👤', desc: '' }; }
  function isValidMobile(value) { return /^1[3-9]\d{9}$/.test(String(value == null ? '' : value)); }

  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function store(k, v) {
    var key = NS + k;
    if (arguments.length === 1) { try { var raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : null; } catch (e) { return null; } }
    try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {}
  }
  function todayPlus(days) { var d = new Date(); d.setDate(d.getDate() + (days || 1)); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

  function ensureCss() {
    if ($('#fsa-mvp-css')) return;
    var css = document.createElement('style');
    css.id = 'fsa-mvp-css';
    css.textContent = [
      '#fsaMvpToast{position:fixed;left:50%;bottom:86px;transform:translateX(-50%) translateY(20px);z-index:9999;background:#10201c;color:#eafffa;border:1px solid rgba(45,212,191,.35);padding:10px 14px;border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,.25);opacity:0;pointer-events:none;transition:.18s;max-width:min(520px,86vw);font-size:13px}',
      '#fsaMvpToast.show{opacity:1;transform:translateX(-50%) translateY(0)}',
      '.fsa-mvp-mask{position:fixed;inset:0;background:rgba(8,20,17,.48);backdrop-filter:blur(3px);z-index:1000;display:none;align-items:center;justify-content:center;padding:20px}',
      '.fsa-mvp-mask.show{display:flex}',
      '.fsa-mvp-card{width:min(560px,100%);max-height:86vh;overflow:auto;background:var(--panel,#fff);color:var(--text,#12211d);border:1px solid var(--line,#e2eae7);border-radius:18px;box-shadow:0 30px 80px rgba(0,0,0,.32)}',
      '.fsa-mvp-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;padding:18px 20px 12px;border-bottom:1px solid var(--line,#e2eae7);position:sticky;top:0;background:var(--panel,#fff);z-index:2}',
      '.fsa-mvp-head h3{margin:0;font-size:17px}.fsa-mvp-head p{margin:4px 0 0;color:var(--muted,#6b7f79);font-size:12.5px}',
      '.fsa-mvp-x{border:1px solid var(--line,#e2eae7);border-radius:10px;width:34px;height:34px;line-height:1}',
      '.fsa-mvp-body{padding:16px 20px 20px;display:grid;gap:12px}',
      '.fsa-mvp-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}.fsa-mvp-grid .full{grid-column:1/-1}',
      '.fsa-mvp-field{display:grid;gap:6px}.fsa-mvp-field span{font-size:12px;color:var(--muted,#6b7f79);font-weight:600}',
      '.fsa-mvp-field input,.fsa-mvp-field select,.fsa-mvp-field textarea{width:100%;border:1px solid var(--line,#e2eae7);background:var(--panel-2,#fbfdfc);color:var(--text,#12211d);border-radius:11px;padding:10px 12px;outline:none}',
      '.fsa-mvp-field textarea{min-height:82px;resize:vertical}.fsa-mvp-field input:focus,.fsa-mvp-field select:focus,.fsa-mvp-field textarea:focus{border-color:var(--brand,#0d9488);box-shadow:0 0 0 3px color-mix(in srgb,var(--brand,#0d9488) 15%,transparent)}',
      '.fsa-mvp-actions{display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap}.fsa-mvp-btn{border:1px solid var(--line,#e2eae7);background:var(--panel-2,#fbfdfc);color:var(--text,#12211d);border-radius:11px;padding:10px 14px;font-weight:700}.fsa-mvp-btn.primary{background:var(--brand,#0d9488);border-color:var(--brand,#0d9488);color:#fff}',
      '.fsa-mvp-note{font-size:12px;color:var(--muted,#6b7f79);background:var(--brand-soft,#e6f6f3);border:1px solid color-mix(in srgb,var(--brand,#0d9488) 20%,transparent);padding:10px 12px;border-radius:12px}',
      '.fsa-mvp-note.warn{font-size:14px;font-weight:800;color:#b42318;background:#fef3f2;border:2px solid #f04438;border-radius:12px;padding:12px 14px;line-height:1.6;box-shadow:0 0 0 3px rgba(240,68,56,.15)}',
      '#savePublish{min-width:140px;text-align:center;transition:background .2s,border-color .2s}',
      '#savePublish[disabled]{background:#c9d6d2;border-color:#c9d6d2;color:#fff;cursor:not-allowed;box-shadow:none}',
      '#savePublish.confirm{background:#b42318;border-color:#b42318;color:#fff}',
      '.fsa-mvp-note.warn.reading{animation:fsaWarnPulse .9s ease-in-out infinite}',
      '@keyframes fsaWarnPulse{0%,100%{box-shadow:0 0 0 3px rgba(240,68,56,.15)}50%{box-shadow:0 0 0 8px rgba(240,68,56,.45)}}',
      '.fsa-upload{display:grid;gap:10px}',
      '.fsa-upload-zone{display:block;border:1.5px dashed #9fb8b2;border-radius:12px;padding:14px 12px;text-align:center;color:var(--muted,#6b7f79);font-size:13px;cursor:pointer;background:var(--panel-2,#fbfdfc);transition:.15s;line-height:1.6}',
      '.fsa-upload-zone small{font-size:11px}',
      '.fsa-upload-zone:hover,.fsa-upload-zone.drag{border-color:var(--brand,#0d9488);background:var(--brand-soft,#e6f6f3);color:var(--brand,#0d9488)}',
      '.fsa-upload-zone input{display:none}',
      '.fsa-upload-list{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}',
      '.fsa-upload-item{position:relative;aspect-ratio:1;border:1px solid var(--line,#e2eae7);border-radius:10px;overflow:hidden;background:#0e1a17}',
      '.fsa-upload-item img,.fsa-upload-item video{width:100%;height:100%;object-fit:cover;display:block}',
      '.fsa-upload-del{position:absolute;top:4px;right:4px;width:22px;height:22px;border:none;border-radius:50%;background:rgba(0,0,0,.65);color:#fff;font-size:12px;line-height:22px;padding:0;cursor:pointer}',
      '.fsa-upload-tag{position:absolute;left:0;right:0;bottom:0;background:rgba(0,0,0,.6);color:#fff;font-size:10px;padding:2px 5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.fsa-upload-item.video .fsa-upload-tag::before{content:"▶ "}',
      '.fsa-visit-item{border:1px solid var(--line,#e2eae7);border-radius:14px;padding:12px;display:grid;gap:6px;background:var(--panel-2,#fbfdfc)}',
      '.fsa-visit-item b{font-size:14px}.fsa-visit-item small{color:var(--muted,#6b7f79)}',
      '.fsa-pill{display:inline-flex;align-items:center;border-radius:999px;padding:3px 9px;font-size:12px;border:1px solid var(--line,#e2eae7);color:var(--muted,#6b7f79)}',
      '@media (max-width:560px){.fsa-mvp-grid{grid-template-columns:1fr}}',
      /* ====== 角色选择登录 ====== */
      '.fsa-role-grid{display:grid;grid-template-columns:1fr;gap:14px}',
      '.fsa-role-btn{display:flex;align-items:center;gap:14px;padding:18px 16px;border:2px solid var(--line,#e2eae7);background:var(--panel-2,#fbfdfc);border-radius:16px;cursor:pointer;transition:.15s;text-align:left}',
      '.fsa-role-btn:hover{border-color:var(--brand,#0d9488);background:var(--brand-soft,#e6f6f3);transform:translateY(-1px)}',
      '.fsa-role-btn .ri{width:46px;height:46px;border-radius:14px;background:var(--brand-soft,#e6f6f3);color:var(--brand,#0d9488);display:grid;place-items:center;font-size:24px;flex:none}',
      '.fsa-role-btn .rt{flex:1;min-width:0}',
      '.fsa-role-btn .rt b{display:block;font-size:16px;font-weight:800;color:var(--text,#12211d)}',
      '.fsa-role-btn .rt small{display:block;font-size:12px;color:var(--muted,#6b7f79);margin-top:3px}',
      '.fsa-role-btn.landlord:hover{border-color:#b8432b;background:#fdf3ef}',
      '.fsa-role-btn.landlord .ri{background:#fdf3ef;color:#b8432b}',
      '.fsa-role-btn.tenant:hover{border-color:#2f7d4f;background:#eef7f1}',
      '.fsa-role-btn.tenant .ri{background:#eef7f1;color:#2f7d4f}',
      '.fsa-role-btn.admin:hover{border-color:#1d4ed8;background:#eef2fe}',
      '.fsa-role-btn.admin .ri{background:#eef2fe;color:#1d4ed8}',
      '.fsa-role-back{display:inline-flex;align-items:center;gap:6px;font-size:13px;color:var(--muted,#6b7f79);cursor:pointer;padding:6px 0;background:none;border:none}',
      '.fsa-role-back:hover{color:var(--brand,#0d9488)}',
      '.fsa-session-role{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:700}',
      '.fsa-session-role.landlord{background:#fdf3ef;color:#b8432b}',
      '.fsa-session-role.tenant{background:#eef7f1;color:#2f7d4f}',
      '.fsa-session-role.admin{background:#eef2fe;color:#1d4ed8}',
      '@media (min-width:561px){.fsa-role-grid{grid-template-columns:1fr}}',
      '.fsa-rep-warn{flex:1;min-width:200px;margin-right:auto;align-self:center;color:#d92d20;font-size:12.5px;font-weight:800;line-height:1.5}',
      '.fsa-rep-read{display:none;border:2px solid #d92d20;background:#fef3f2;border-radius:12px;padding:12px 14px;font-size:13px;line-height:1.9;color:#7a271a;max-height:200px;overflow-y:auto}',
      '.fsa-rep-read.show{display:block}',
      '.fsa-rep-read b{color:#b42318}',
      '#saveReport[disabled]{opacity:.55;cursor:not-allowed}'
    ].join('\n');
    document.head.appendChild(css);
  }

  function toast(msg) {
    var t = $('#fsaMvpToast');
    if (!t) { t = document.createElement('div'); t.id = 'fsaMvpToast'; document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._timer);
    t._timer = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }

  function modal(html) {
    ensureCss();
    var mask = $('#fsaMvpMask');
    if (!mask) {
      mask = document.createElement('div');
      mask.id = 'fsaMvpMask';
      mask.className = 'fsa-mvp-mask';
      mask.innerHTML = '<div class="fsa-mvp-card" role="dialog" aria-modal="true"></div>';
      document.body.appendChild(mask);
      mask.addEventListener('click', function (e) { if (e.target === mask) closeModal(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });
    }
    var card = $('.fsa-mvp-card', mask);
    card.innerHTML = html;
    mask.classList.add('show');
    var first = $('input,select,textarea,button.primary', card);
    if (first) setTimeout(function(){ first.focus(); }, 30);
  }
  function closeModal() { var m = $('#fsaMvpMask'); if (m) m.classList.remove('show'); if (m && m._pubTimer) { clearInterval(m._pubTimer); m._pubTimer = null; } }
  function head(title, sub) {
    return '<div class="fsa-mvp-head"><div><h3>' + esc(title) + '</h3>' + (sub ? '<p>' + esc(sub) + '</p>' : '') + '</div><button class="fsa-mvp-x" data-mvp-close aria-label="关闭">✕</button></div>';
  }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-mvp-close]')) closeModal(); });

  function session() { return store('session'); }

  // 样本导入按钮只供房东/管理员使用；租客登录后从 DOM 移除。
  // 保存原父节点和相邻节点，退出租客账号后可安全恢复给房东/管理员。
  var sampleImportBtn = null;
  var sampleImportParent = null;
  var sampleImportNext = null;

  // 根据角色控制发布按钮和样本导入按钮。
  function applyRoleUI() {
    var s = session();
    var pubBtn = $('#mvpPublishBtn');

    if (!sampleImportBtn) {
      sampleImportBtn = $('#importBtn');
      if (sampleImportBtn) {
        sampleImportParent = sampleImportBtn.parentNode;
        sampleImportNext = sampleImportBtn.nextSibling;
      }
    }

    var canImportSamples = !!(s && (s.role === 'landlord' || s.role === 'admin'));
    if (sampleImportBtn) {
      if (canImportSamples) {
        if (!document.body.contains(sampleImportBtn) && sampleImportParent) {
          var anchor = sampleImportNext && sampleImportNext.parentNode === sampleImportParent ? sampleImportNext : null;
          sampleImportParent.insertBefore(sampleImportBtn, anchor);
        }
        sampleImportBtn.style.display = '';
      } else if (sampleImportBtn.parentNode) {
        sampleImportBtn.parentNode.removeChild(sampleImportBtn);
      }
    }

    if (!pubBtn) return;
    if (!s) {
      // 未登录：保留原有发布按钮行为，点击后仍由登录拦截器引导登录。
      if (!document.body.contains(pubBtn)) {
        var ws = $('#mvpWorkspaceBtn');
        if (ws && ws.parentNode) ws.parentNode.insertBefore(pubBtn, ws);
      }
      pubBtn.style.display = '';
      return;
    }
    if (s.role === 'tenant') {
      // 租客：彻底移除发布按钮。
      if (pubBtn.parentNode) pubBtn.parentNode.removeChild(pubBtn);
    } else {
      // 房东/管理员：确保发布按钮存在并显示。
      if (!document.body.contains(pubBtn)) {
        var ws2 = $('#mvpWorkspaceBtn');
        if (ws2 && ws2.parentNode) ws2.parentNode.insertBefore(pubBtn, ws2);
      }
      pubBtn.style.display = '';
    }
  }

  function refreshAuthUI() {
    var b = $('#mvpLoginBtn');
    if (!b) return;
    var s = session();
    if (s) {
      var ri = roleInfo(s.role);
      var label = s.role === 'admin' ? (s.user || ri.label.replace('登录','')) : (s.phone ? s.phone.slice(-4) : ri.label.replace('登录',''));
      b.textContent = ri.icon + ' ' + label;
      b.title = '当前角色：' + ri.label.replace('登录','') + ' · ' + (s.user || s.phone || '') + '（点击退出）';
    } else {
      b.textContent = '👤 登录';
      b.title = '登录（手机号 + 验证码）';
    }
    applyRoleUI();
  }

  function showLogin() {
    var s = session();
    if (s) {
      var ri = roleInfo(s.role);
      var idField = s.role === 'admin' ? ('管理员账号：' + esc(s.user)) : ('已登录手机号：' + esc(s.phone));
      var note = s.role === 'admin' ? '管理员账号由后端校验，密码不存储在本地浏览器。' : '当前为本地演示账号，数据只保存在这台设备的浏览器里。后续接入后端后换成短信验证码 + JWT 会话。';
      modal(head('登录状态', '') +
        '<div class="fsa-mvp-body">' +
          '<div class="fsa-mvp-note">' +
            '<span class="fsa-session-role ' + esc(s.role) + '">' + ri.icon + ' ' + esc(ri.label.replace('登录','')) + '</span><br><br>' +
            idField + '<br>' +
            note +
          '</div>' +
          '<div class="fsa-mvp-actions"><button class="fsa-mvp-btn" data-mvp-logout>退出登录</button><button class="fsa-mvp-btn primary" data-mvp-close>完成</button></div>' +
        '</div>');
      return;
    }
    // 第一步：选择角色
    modal(head('选择登录身份', '不同身份拥有不同功能权限') +
      '<div class="fsa-mvp-body">' +
        '<div class="fsa-role-grid">' +
          Object.keys(ROLES).map(function (key) {
            var r = ROLES[key];
            return '<button class="fsa-role-btn ' + key + '" data-role="' + key + '">' +
              '<span class="ri">' + r.icon + '</span>' +
              '<span class="rt"><b>' + esc(r.label) + '</b><small>' + esc(r.desc) + '</small></span>' +
            '</button>';
          }).join('') +
        '</div>' +
        '<div class="fsa-mvp-note">房东、租客和管理员账号都必须使用恰好 11 位有效手机号；房东/租客使用验证码，管理员使用密码。</div>' +
      '</div>');
  }

  // 第二步：按角色显示不同登录表单
  function showLoginForm(role) {
    var r = roleInfo(role);
    if (role === 'admin') {
      // 管理员：用户名 + 密码，走后端校验（不硬编码密码）
      modal(head(r.label, r.desc) +
        '<div class="fsa-mvp-body">' +
          '<button class="fsa-role-back" data-role-back>← 返回选择身份</button>' +
          '<div class="fsa-mvp-grid">' +
            '<label class="fsa-mvp-field"><span>管理员手机号（11 位）</span><input id="mvpAdminPhone" type="tel" inputmode="numeric" autocomplete="tel-national" pattern="1[3-9][0-9]{9}" minlength="11" placeholder="请输入恰好 11 位手机号" required></label>' +
            '<label class="fsa-mvp-field"><span>管理员密码</span><input id="mvpAdminPass" type="password" autocomplete="current-password" placeholder="请输入管理员密码"></label>' +
          '</div>' +
          '<div class="fsa-mvp-actions"><button class="fsa-mvp-btn primary" id="mvpDoLogin">登录</button></div>' +
          '<div class="fsa-mvp-note">管理员手机号作为登录账号，由后端校验密码；密码不会存储在前端。如提示"服务未配置"，请联系技术部署后端接口。</div>' +
          '<input type="hidden" id="mvpRole" value="admin">' +
        '</div>');
      return;
    }
    // 房东/租客：手机号 + 验证码
    modal(head(r.label, r.desc) +
      '<div class="fsa-mvp-body">' +
        '<button class="fsa-role-back" data-role-back>← 返回选择身份</button>' +
        '<div class="fsa-mvp-grid">' +
          '<label class="fsa-mvp-field"><span>手机号（必须恰好 11 位）</span><input id="mvpPhone" type="tel" inputmode="numeric" autocomplete="tel-national" pattern="1[3-9][0-9]{9}" minlength="11" placeholder="请输入恰好 11 位手机号" required></label>' +
          '<label class="fsa-mvp-field"><span>验证码</span><input id="mvpCode" inputmode="numeric" maxlength="6" placeholder="6 位验证码"></label>' +
        '</div>' +
        '<div class="fsa-mvp-actions"><button class="fsa-mvp-btn primary" id="mvpAliyunLogin" type="button">运营商一键登录</button></div>' +
'<div class="fsa-mvp-actions"><button class="fsa-mvp-btn" id="mvpSendCode" type="button">获取验证码</button><button class="fsa-mvp-btn primary" id="mvpDoLogin" type="button">验证码登录</button></div>' +
       '<div class="fsa-mvp-note">运营商一键登录需要使用手机SIM卡移动数据网络，并关闭Wi-Fi。验证码入口目前仅为演示功能，不会发送真实短信。</div>' +
        '<input type="hidden" id="mvpRole" value="' + esc(role) + '">' +
      '</div>');
  }

  // 管理员登录：调用后端 API 校验，密码不落地前端
  function adminLogin(phone, pass) {
    if (!isValidMobile(phone)) { toast('管理员手机号必须是恰好 11 位有效手机号'); return; }
    // 失败次数限制：5 次失败锁定 10 分钟（前端层面，后端也应有限流）
    var lock = store('admin_lock');
    if (lock && lock.until > Date.now()) {
      var mins = Math.ceil((lock.until - Date.now()) / 60000);
      toast('登录失败次数过多，请 ' + mins + ' 分钟后再试');
      return;
    }
    if (!API_BASE) {
      toast('管理员后端服务暂未配置，请联系技术部署');
      return;
    }
    var btn = $('#mvpDoLogin');
    if (btn) { btn.disabled = true; btn.textContent = '登录中...'; }
    var url = API_BASE.replace(/\/$/, '') + '/admin/login';
    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: phone, password: pass })
    })
    .then(function (res) { return res.json().catch(function(){ return { ok: false, msg: '服务器响应异常' }; }); })
    .then(function (data) {
      if (data && data.ok) {
        store('session', { user: phone, phone: phone, role: 'admin', name: '管理员', token: data.token || '', createdAt: new Date().toISOString() });
        store('admin_lock', null);
        refreshAuthUI(); closeModal(); toast('管理员登录成功');
      } else {
        var fails = (lock && lock.count || 0) + 1;
        if (fails >= 5) {
          store('admin_lock', { count: fails, until: Date.now() + 10 * 60 * 1000 });
          toast('用户名或密码错误，已锁定 10 分钟');
        } else {
          store('admin_lock', { count: fails, until: 0 });
          toast('用户名或密码错误（还剩 ' + (5 - fails) + ' 次）');
        }
      }
    })
    .catch(function () { toast('网络异常，请稍后重试'); })
    .finally(function () {
      if (btn) { btn.disabled = false; btn.textContent = '登录'; }
    });
  }

var ALIYUN_AUTH_API_BASE = 'https://foshan-rent-test-d9e983naacc6a91-1323233655.ap-shanghai.app.tcloudbase.com';
var aliyunLoginBusy = false;

function aliyunOneClickLogin(button, role) {
  if (aliyunLoginBusy) return;

  if (role !== 'landlord' && role !== 'tenant') {
    toast('请先选择房东或租客身份');
    return;
  }

  if (!window.PhoneNumberServer) {
    toast('阿里云认证组件未加载，请刷新页面后重试');
    return;
  }

  aliyunLoginBusy = true;
  var oldText = button ? button.textContent : '运营商一键登录';

  function finish() {
    aliyunLoginBusy = false;
    if (button) {
      button.disabled = false;
      button.textContent = oldText;
    }
  }

  function reportSdkError(stage, result) {
    var code = result && result.code != null
      ? String(result.code)
      : '';

    toast(stage + (code
      ? '（错误码 ' + code + '）'
      : '，请检查网络后重试'));

    finish();
  }

  function postJson(path, payload) {
    return fetch(ALIYUN_AUTH_API_BASE + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload || {}),
      cache: 'no-store'
    }).then(function (response) {
      return response.json().then(function (body) {
        return {
          ok: response.ok,
          body: body
        };
      });
    });
  }

  if (button) {
    button.disabled = true;
    button.textContent = '正在连接运营商…';
  }

  // 第一步：向腾讯云后端获取阿里云授权Token
  postJson('/api/aliyun/auth-token', {})
    .then(function (result) {
      var body = result.body || {};
      var tokenData = body.data || {};

      if (
        !result.ok ||
        body.success !== true ||
        !tokenData.accessToken ||
        !tokenData.jwtToken
      ) {
        throw new Error(
          body.message || '获取运营商认证参数失败'
        );
      }

      // 第二步：初始化阿里云H5 SDK
      var phoneNumberServer = new window.PhoneNumberServer();

      if (button) {
        button.textContent = '正在验证运营商环境…';
      }

      // 第三步：验证一键登录能力
      phoneNumberServer.checkLoginAvailable({
        accessToken: tokenData.accessToken,
        jwtToken: tokenData.jwtToken,

        success: function (checkResult) {
          if (
            !checkResult ||
            Number(checkResult.code) !== 600000
          ) {
            reportSdkError(
              '运营商鉴权未通过',
              checkResult
            );
            return;
          }

          if (button) {
            button.textContent = '请在授权页面确认登录…';
          }

          // 第四步：唤起阿里云官方授权页面
          try {
            phoneNumberServer.getLoginToken({
              authPageOption: {
                navText: '手机号一键登录',
                subtitle: '请核对本机号码并阅读运营商服务协议',
                btnText: '登录',
                isDialog: true
              },

              success: function (authResult) {
                if (
                  !authResult ||
                  Number(authResult.code) !== 600000 ||
                  !authResult.spToken
                ) {
                  reportSdkError(
                    '获取运营商授权凭证失败',
                    authResult
                  );
                  return;
                }

                if (button) {
                  button.textContent = '正在完成手机号验证…';
                }

                // 第五步：将spToken交给腾讯云后端换取手机号
                postJson('/api/aliyun/get-phone', {
                  spToken: authResult.spToken
                })
                  .then(function (phoneResult) {
                    var phoneBody = phoneResult.body || {};
                    var mobile = phoneBody.data &&
                      phoneBody.data.mobile;

                    if (
                      !phoneResult.ok ||
                      phoneBody.success !== true ||
                      !isValidMobile(mobile)
                    ) {
                      throw new Error(
                        phoneBody.message ||
                        '运营商手机号验证失败，请改用其他方式登录'
                      );
                    }

                    // 第六步：沿用现有房东/租客会话结构
                    var roleName = roleInfo(role)
                      .label.replace('登录', '');

                    store('session', {
                      phone: String(mobile),
                      role: role,
                      name: roleName,
                      createdAt: new Date().toISOString()
                    });

                    store('pending_code', null);

                    finish();
                    refreshAuthUI();
                    closeModal();
                    toast(roleName + '登录成功');
                  })
                  .catch(function (error) {
                    finish();
                    toast(
                      error && error.message
                        ? error.message
                        : '手机号验证网络异常，请重试'
                    );
                  });
              },

              error: function (authError) {
                reportSdkError('授权未完成', authError);
              },

              watch: function (status) {
                // 用户主动关闭授权页面时恢复按钮
                if (status === 2) finish();
              }
            });
          } catch (error) {
            finish();
            toast('无法打开运营商授权页面，请刷新后重试');
          }
        },

        error: function (checkError) {
          reportSdkError(
            '运营商环境验证失败',
            checkError
          );
        }
      });
    })
    .catch(function (error) {
      finish();
      toast(
        error && error.message
          ? error.message
          : '连接运营商服务失败，请稍后重试'
      );
    });
}
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (t.id === 'mvpLoginBtn') { showLogin(); return; }
    // 角色选择按钮
    var roleBtn = t.closest && t.closest('[data-role]');
    if (roleBtn && roleBtn.getAttribute('data-role')) { showLoginForm(roleBtn.getAttribute('data-role')); return; }
    // 返回角色选择
    if (t.closest && t.closest('[data-role-back]')) { showLogin(); return; }
    if (t.id === 'mvpAliyunLogin') {
  var role = ($('#mvpRole') && $('#mvpRole').value) || 'tenant';
  aliyunOneClickLogin(t, role);
  return;
}
    if (t.id === 'mvpSendCode') {
      var phone = ($('#mvpPhone') && $('#mvpPhone').value) || '';
      if (!isValidMobile(phone)) { toast('手机号必须是恰好 11 位有效数字，多一位或少一位都不能提交'); return; }
      var code = String(Math.floor(100000 + Math.random() * 900000));
      store('pending_code', { phone: phone, code: code, exp: Date.now() + 5 * 60 * 1000 });
      toast('演示验证码：' + code + '（5 分钟内有效）');
      return;
    }
    if (t.id === 'mvpDoLogin') {
      var role = ($('#mvpRole') && $('#mvpRole').value) || 'tenant';
      // 管理员：用户名 + 密码 → 后端校验
      if (role === 'admin') {
        var phone = ($('#mvpAdminPhone') && $('#mvpAdminPhone').value) || '';
        var pass = ($('#mvpAdminPass') && $('#mvpAdminPass').value) || '';
        if (!isValidMobile(phone)) { toast('管理员手机号必须是恰好 11 位有效数字，多一位或少一位都不能提交'); return; }
        if (!pass) { toast('请输入管理员密码'); return; }
        adminLogin(phone, pass);
        return;
      }
      // 房东/租客：手机号 + 验证码
      var phone = ($('#mvpPhone') && $('#mvpPhone').value) || '';
      var code = ($('#mvpCode') && $('#mvpCode').value || '').trim();
      var pending = store('pending_code');
      if (!isValidMobile(phone)) { toast('手机号必须是恰好 11 位有效数字，多一位或少一位都不能登录'); return; }
      if (!pending || pending.phone !== phone || pending.code !== code || pending.exp < Date.now()) { toast('验证码不正确或已过期'); return; }
      var roleName = roleInfo(role).label.replace('登录', '');
      store('session', { phone: phone, role: role, name: roleName, createdAt: new Date().toISOString() });
      store('pending_code', null);
      refreshAuthUI(); closeModal(); toast(roleName + '登录成功');
      return;
    }
    if (t.closest && t.closest('[data-mvp-logout]')) { store('session', null); refreshAuthUI(); closeModal(); toast('已退出登录'); return; }
    var sweepBtn = t.closest && t.closest('[data-act="sweep"]');
    if (sweepBtn) {
      var card = sweepBtn.closest('#cards .card');
      var id = card && card.dataset.id;
      showSweepRecommend(id);
    }
  });

  function listingById(id) {
    if (window.LISTINGS) return LISTINGS.find(function (x) { return String(x.id) === String(id); });
    return null;
  }

  function showSweepRecommend(id) {
    var it = listingById(id);
    if (!it) { toast('未找到房源'); return; }
    modal(head('推荐线下扫楼', it.community + ' · ' + it.district + ' ' + it.zone) +
      '<div class="fsa-mvp-body">' +
        '<div class="fsa-mvp-note">本软件只提供大概租房位置参考，不提供在线预约看房；推荐直接去线下扫楼，实地找房更靠谱。</div>' +
        '<div class="fsa-visit-item"><b>扫楼目标位置</b><small>' + esc(it.addr) + '</small>' +
          '<a href="' + esc(it.amap) + '" target="_blank" rel="noopener">在高德地图中打开 ↗</a></div>' +
        '<div class="fsa-visit-item"><b>扫楼小贴士</b>' +
          '<small>① 到楼栋门口、公告栏找“招租 / 出租”广告；</small>' +
          '<small>② 问保安或者物业，有一定概率知道租房信息；</small>' +
          '<small>③ 拨打广告电话，确认租金、押金和是否还有空房；</small>' +
          '<small>④ 实地看房、核验房东身份后再谈钱。</small></div>' +
        '<div class="fsa-mvp-note">安全提醒：未实地看房前，不要支付定金、押金或任何“留房费”。</div>' +
        '<div class="fsa-mvp-actions"><button class="fsa-mvp-btn primary" data-mvp-close>知道了</button></div>' +
      '</div>');
  }

  function enqueue(job) {
    var q = store('outbox') || [];
    q.push({ id: 'j_' + Date.now().toString(36), createdAt: new Date().toISOString(), status: 'pending', job: job });
    store('outbox', q);
  }

  function needLogin(actionName) {
    if (session()) return true;
    showLogin();
    toast('请先登录后再' + actionName);
    return false;
  }
  function field(label, inner, full) { return '<label class="fsa-mvp-field' + (full ? ' full' : '') + '"><span>' + esc(label) + '</span>' + inner + '</label>'; }
  function input(id, attrs, value) { return '<input id="' + id + '" ' + (attrs || '') + (value ? ' value="' + esc(value) + '"' : '') + '>'; }
  function textarea(id, ph) { return '<textarea id="' + id + '" placeholder="' + esc(ph || '') + '"></textarea>'; }
  function select(id, options) { return '<select id="' + id + '">' + options.map(function(o){ return '<option value="' + esc(o) + '">' + esc(o) + '</option>'; }).join('') + '</select>'; }
  function saveRecord(key, rec, jobType) {
    var list = store(key) || [];
    list.unshift(rec);
    store(key, list);
    enqueue({ type: jobType, payload: rec });
    refreshWorkspaceBadge();
    return rec;
  }
  function recordShell(title, sub, body, actions) {
    modal(head(title, sub) + '<div class="fsa-mvp-body">' + body + '<div class="fsa-mvp-actions">' + (actions || '<button class="fsa-mvp-btn primary" data-mvp-close>完成</button>') + '</div></div>');
  }
  function miniList(key, emptyText, renderItem) {
    var list = store(key) || [];
    if (!list.length) return '<div class="fsa-mvp-note">' + esc(emptyText) + '</div>';
    return list.slice(0, 20).map(renderItem).join('');
  }
  function statusPill(s) { return '<span class="fsa-pill">' + esc(s || 'pending_sync') + '</span>'; }

  function showPublish() {
    if (!needLogin('发布房源')) return;
    recordShell('发布房源', '先进入平台审核队列；正式版需上传产权/委托证明与实拍图。',
      '<div class="fsa-mvp-grid">' +
        field('小区 / 城中村', input('pubCommunity','placeholder="如：桂城 · 万科金色家园"')) +
        field('行政区', select('pubDistrict',['南海区','禅城区','顺德区','三水区','高明区'])) +
        field('出租方式', select('pubRentType',['整租','合租','短租'])) +
        field('月租（元）', input('pubPrice','type="number" min="0" step="50" placeholder="1500"')) +
        field('户型', input('pubLayout','placeholder="1室1厅"')) +
        field('面积（㎡）', input('pubArea','type="number" min="0" step="1" placeholder="45"')) +
        field('联系电话', input('pubPhone','inputmode="tel" maxlength="11" value="' + esc((session()||{}).phone || '') + '"')) +
        field('可入住时间', input('pubMovein','type="date" value="' + todayPlus(7) + '"')) +
        field('房源说明', textarea('pubDesc','补充楼层、电梯、朝向、水电、押金、是否实拍等。'), true) +
        '<div class="fsa-upload full"><span style="font-size:12px;color:var(--muted,#6b7f79);font-weight:600">图片 / 视频附件</span>' +
          '<label class="fsa-upload-zone" id="pubUploadZone">点击选择或拖拽到这里上传<small>支持图片、视频，最多 9 个，单个不超过 50MB</small><input type="file" id="pubFileInput" accept="image/*,video/*" multiple></label>' +
          '<div class="fsa-upload-list" id="pubUploadList"></div></div>' +
      '</div><div class="fsa-mvp-note warn">提示：一经发布虚假房源举报，抓到，永远拉入黑名单。</div>',
      '<button class="fsa-mvp-btn" data-mvp-close>取消</button><button class="fsa-mvp-btn primary" id="savePublish">提交审核</button>');
    var pubBtn = $('#savePublish'), pubMask = $('#fsaMvpMask'), pubLeft = 5, pubStage = 'edit', pubRec = null, pubFiles = [];
    var pubInput = $('#pubFileInput'), pubZone = $('#pubUploadZone'), pubList = $('#pubUploadList');
    function fmtSize(b) { return b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; }
    function renderFiles() {
      pubList.innerHTML = pubFiles.map(function (it, i) {
        var isVideo = /^video\//.test(it.file.type);
        var media = isVideo ? '<video src="' + it.url + '" muted></video>' : '<img src="' + it.url + '" alt="">';
        return '<div class="fsa-upload-item' + (isVideo ? ' video' : '') + '">' + media +
          '<span class="fsa-upload-tag">' + esc(it.file.name) + ' · ' + fmtSize(it.file.size) + '</span>' +
          '<button type="button" class="fsa-upload-del" data-del="' + i + '" aria-label="删除">✕</button></div>';
      }).join('');
      pubZone.innerHTML = (pubFiles.length ? '继续添加附件（' + pubFiles.length + '/9）' : '点击选择或拖拽到这里上传') +
        '<small>支持图片、视频，最多 9 个，单个不超过 50MB</small><input type="file" id="pubFileInput" accept="image/*,video/*" multiple>';
      pubInput = $('#pubFileInput');
      pubInput.onchange = function () { addFiles(pubInput.files); pubInput.value = ''; };
    }
    function addFiles(arr) {
      Array.prototype.forEach.call(arr || [], function (f) {
        if (!/^(image|video)\//.test(f.type)) { toast('只能上传图片或视频：' + f.name); return; }
        if (f.size > 50 * 1048576) { toast('单个文件不能超过 50MB：' + f.name); return; }
        if (pubFiles.length >= 9) { toast('最多上传 9 个附件'); return; }
        pubFiles.push({ id: 'f_' + Date.now().toString(36) + '_' + pubFiles.length, file: f, url: URL.createObjectURL(f) });
      });
      renderFiles();
    }
    pubInput.onchange = function () { addFiles(pubInput.files); pubInput.value = ''; };
    pubZone.ondragover = function (e) { e.preventDefault(); pubZone.classList.add('drag'); };
    pubZone.ondragleave = function () { pubZone.classList.remove('drag'); };
    pubZone.ondrop = function (e) { e.preventDefault(); pubZone.classList.remove('drag'); if (e.dataTransfer && e.dataTransfer.files) addFiles(e.dataTransfer.files); };
    pubList.onclick = function (e) {
      var b = e.target.closest('[data-del]'); if (!b) return;
      var i = +b.getAttribute('data-del');
      URL.revokeObjectURL(pubFiles[i].url); pubFiles.splice(i, 1); renderFiles();
    };
    if (pubMask._pubTimer) { clearInterval(pubMask._pubTimer); pubMask._pubTimer = null; }
    pubBtn.onclick = function () {
      if (pubStage === 'reading') return;
      if (pubStage === 'edit') {
        pubRec = { id:'l_'+Date.now().toString(36), community:$('#pubCommunity').value.trim(), district:$('#pubDistrict').value, rentType:$('#pubRentType').value, price:Number($('#pubPrice').value||0), layout:$('#pubLayout').value.trim(), area:Number($('#pubArea').value||0), phone:($('#pubPhone').value||'').replace(/\D/g,''), movein:$('#pubMovein').value, desc:$('#pubDesc').value.trim(), status:'pending_review', createdAt:new Date().toISOString() };
        if (!pubRec.community || !pubRec.price || !/^1[3-9]\d{9}$/.test(pubRec.phone)) { toast('请完善小区、月租和 11 位手机号'); return; }
        pubStage = 'reading'; pubLeft = 5;
        pubBtn.disabled = true; pubBtn.textContent = '请阅读提示 5 秒';
        var pubNote = $('.fsa-mvp-note.warn');
        if (pubNote) { pubNote.classList.add('reading'); pubNote.scrollIntoView({ behavior:'smooth', block:'center' }); }
        pubMask._pubTimer = setInterval(function () {
          pubLeft--;
          if (pubLeft > 0) { pubBtn.textContent = '请阅读提示 ' + pubLeft + ' 秒'; return; }
          clearInterval(pubMask._pubTimer); pubMask._pubTimer = null;
          pubStage = 'ready'; pubBtn.disabled = false; pubBtn.textContent = '确认提交'; pubBtn.classList.add('confirm');
        }, 1000);
        return;
      }
      pubRec.attachments = pubFiles.map(function (it) { return { id: it.id, name: it.file.name, size: it.file.size, type: it.file.type }; });
      var filesToSave = pubFiles.slice();
      pubFiles.forEach(function (it) { URL.revokeObjectURL(it.url); });
      saveRecord('my_listings', pubRec, 'listing.create'); closeModal(); toast(pubRec.attachments.length ? '已提交到本地审核队列，附件 ' + pubRec.attachments.length + ' 个已保存' : '已提交到本地审核队列'); showWorkspace('publish');
      saveFiles(filesToSave);
    };
  }

  function saveFiles(files) {
    if (!files.length || !window.indexedDB) return;
    var req = indexedDB.open('fsa_mvp_files', 1);
    req.onupgradeneeded = function () { req.result.createObjectStore('files', { keyPath: 'id' }); };
    req.onsuccess = function () {
      var db = req.result;
      try {
        var tx = db.transaction('files', 'readwrite'), st = tx.objectStore('files');
        files.forEach(function (it) { st.put({ id: it.id, name: it.file.name, type: it.file.type, size: it.file.size, createdAt: new Date().toISOString(), blob: it.file }); });
        tx.oncomplete = function () { db.close(); };
        tx.onerror = function () { db.close(); };
      } catch (e) { db.close(); }
    };
  }

  function showContract() {
    if (!needLogin('生成合同草稿')) return;
    var appointments = store('visits') || [];
    var opts = ['自定义房源'].concat(appointments.map(function(v){ return v.community + '（' + v.date + ' ' + v.time + '）'; }));
    recordShell('电子合同草稿', '预览版仅生成文本草稿；正式版接电子签、身份核验与存证。', 
      '<div class="fsa-mvp-grid">' +
        field('关联房源', select('conRef', opts)) +
        field('出租方', input('conLandlord','placeholder="房东/机构姓名"')) +
        field('承租方', input('conTenant','value="'+esc((session()||{}).name || '租客')+'"')) +
        field('月租（元）', input('conPrice','type="number" min="0" step="50" placeholder="1500"')) +
        field('押金（元）', input('conDeposit','type="number" min="0" step="50" placeholder="3000"')) +
        field('租期开始', input('conStart','type="date" value="'+todayPlus(1)+'"')) +
        field('租期结束', input('conEnd','type="date" value="'+todayPlus(366)+'"')) +
        field('补充条款', textarea('conTerms','水电、物业、维修责任、转租、退租结算等。'), true) +
      '</div>',
      '<button class="fsa-mvp-btn" data-mvp-close>取消</button><button class="fsa-mvp-btn primary" id="saveContract">生成草稿</button>');
    $('#saveContract').onclick = function () {
      var price=Number($('#conPrice').value||0), deposit=Number($('#conDeposit').value||0);
      var text='佛山市房屋租赁合同草稿\n出租方：'+($('#conLandlord').value.trim()||'____')+'\n承租方：'+($('#conTenant').value.trim()||'____')+'\n关联：'+$('#conRef').value+'\n月租：¥'+(price||'____')+'，押金：¥'+(deposit||'____')+'\n租期：'+$('#conStart').value+' 至 '+$('#conEnd').value+'\n补充条款：'+($('#conTerms').value.trim()||'无')+'\n\n请在正式签署前核验房源、出租方身份与费用明细。';
      var rec={ id:'c_'+Date.now().toString(36), ref:$('#conRef').value, landlord:$('#conLandlord').value.trim(), tenant:$('#conTenant').value.trim(), price:price, deposit:deposit, start:$('#conStart').value, end:$('#conEnd').value, terms:$('#conTerms').value.trim(), draft:text, status:'draft', createdAt:new Date().toISOString() };
      if (!price || !rec.start || !rec.end) { toast('请填写月租与租期'); return; }
      saveRecord('contracts', rec, 'contract.draft'); closeModal(); previewText('合同草稿', text); refreshWorkspaceBadge();
    };
  }

  function showBill() {
    if (!needLogin('记一笔账单')) return;
    recordShell('账单 / 交租提醒', '本地记录租金、水电、押金；正式版接支付与发票。', 
      '<div class="fsa-mvp-grid">' +
        field('类型', select('billType',['租金','押金','水费','电费','燃气费','物业费','宽带费','维修费'])) +
        field('金额（元）', input('billAmount','type="number" min="0" step="0.01" placeholder="1500"')) +
        field('应付日期', input('billDue','type="date" value="'+todayPlus(30)+'"')) +
        field('状态', select('billStatus',['待支付','已支付','已逾期'])) +
        field('备注', input('billNote','placeholder="如：2026年1月租金"')) +
      '</div>',
      '<button class="fsa-mvp-btn" data-mvp-close>取消</button><button class="fsa-mvp-btn primary" id="saveBill">保存账单</button>');
    $('#saveBill').onclick=function(){ var rec={ id:'b_'+Date.now().toString(36), type:$('#billType').value, amount:Number($('#billAmount').value||0), due:$('#billDue').value, status:$('#billStatus').value, note:$('#billNote').value.trim(), createdAt:new Date().toISOString() }; if(!rec.amount||!rec.due){toast('请填写金额和应付日期');return;} saveRecord('bills',rec,'bill.create'); closeModal(); toast('账单已保存'); showWorkspace('bill'); };
  }

  function showReport(id) {
    var it = listingById(id);
    recordShell('举报房源', it ? (it.community + ' · ' + it.district + ' ' + it.zone) : '举报问题内容', 
      '<div class="fsa-mvp-grid">' +
        field('举报类型', select('repType',['虚假房源','价格异常','联系方式无效','疑似诈骗','违规隔断','图片盗用'])) +
        field('联系方式（选填）', input('repPhone','inputmode="tel" maxlength="11" placeholder="便于平台回访"')) +
        field('详细说明', textarea('repDetail','请描述问题，平台会优先处理疑似诈骗与虚假房源。'), true) +
      '</div>' +
      '<div class="fsa-rep-read" id="repReadBox"><b>举报审核详细说明（阅读 5 秒后方可提交）</b><br>1. 一经发布虚假房源，抓到，举报，<b>永远拉入黑名单</b>。<br>2. 举报须实事求是，恶意举报、诬告同样记录信用档案。<br>3. 提交后进入平台审核，疑似诈骗与虚假房源优先核查。<br>4. 审核结果通过所留联系方式回访，请保持畅通。</div>',
      '<span class="fsa-rep-warn">一经发布虚假房源，抓到，举报，永远拉入黑名单</span><button class="fsa-mvp-btn" data-mvp-close>取消</button><button class="fsa-mvp-btn primary" id="saveReport">审核</button>');
    var stage = 1, timer = null;
    $('#saveReport').onclick = function () {
      var btn = $('#saveReport');
      if (!btn) return;
      var detail = ($('#repDetail').value || '').trim();
      if (stage === 1) {
        if (!detail) { toast('请填写举报说明'); return; }
        stage = 2;
        var box = $('#repReadBox'); if (box) box.classList.add('show');
        var left = 5;
        btn.disabled = true;
        btn.textContent = '阅读详细说明 ' + left + 's';
        timer = setInterval(function () {
          var b = $('#saveReport');
          if (!b) { clearInterval(timer); return; }
          left--;
          if (left <= 0) { clearInterval(timer); b.disabled = false; b.textContent = '提交审核'; }
          else { b.textContent = '阅读详细说明 ' + left + 's'; }
        }, 1000);
        return;
      }
      if (btn.disabled) return;
      var rec = { id:'rp_'+Date.now().toString(36), targetId:it?it.id:'', community:it?it.community:'', type:$('#repType').value, phone:($('#repPhone').value||'').replace(/\D/g,''), detail:detail, status:'open', createdAt:new Date().toISOString() };
      saveRecord('reports',rec,'report.create'); closeModal(); toast('已收到举报，平台审核后会处理');
    };
  }

  function previewText(title, text) {
    recordShell(title, '可复制到备忘录；正式版将接电子签。', '<label class="fsa-mvp-field full"><span>草稿内容</span><textarea id="previewText" readonly>'+esc(text)+'</textarea></label><div class="fsa-mvp-actions"><button class="fsa-mvp-btn" id="copyPreview">复制</button><button class="fsa-mvp-btn primary" data-mvp-close>关闭</button></div>');
    $('#copyPreview').onclick=function(){ var ta=$('#previewText'); ta.select(); try{ document.execCommand('copy'); toast('已复制草稿'); }catch(e){ toast('复制失败，请手动选择复制'); } };
  }

  function showWorkspace(tab) {
    var s = session();
    var isTenant = s && s.role === 'tenant';
    var tabs = [
      ['publish','发布'],['contract','合同'],['bill','账单'],['report','举报']
    ];
    // 租客：去掉发布标签
    if (isTenant) { tabs = tabs.filter(function(t){ return t[0] !== 'publish'; }); }
    // 如果当前 tab 是 publish 但被过滤了，默认跳到合同
    if (isTenant && tab === 'publish') tab = 'contract';
    var counts = {
      publish:(store('my_listings')||[]).length,
      contract:(store('contracts')||[]).length, bill:(store('bills')||[]).length,
      report:(store('reports')||[]).length
    };
    var nav = tabs.map(function(t){ return '<button class="fsa-mvp-btn ' + (tab===t[0]?'primary':'') + '" data-ws="'+t[0]+'">'+t[1]+' '+(counts[t[0]]||0)+'</button>'; }).join('');
    var createBtn = '';
    if (tab==='contract') createBtn='<button class="fsa-mvp-btn primary" data-ws-new="contract">＋ 新建合同</button>';
    if (tab==='bill') createBtn='<button class="fsa-mvp-btn primary" data-ws-new="bill">＋ 记一笔账单</button>';
    var body='';
    if (tab==='publish') body=miniList('my_listings','暂无发布记录。', function(v){ return '<div class="fsa-visit-item"><div style="display:flex;justify-content:space-between;gap:8px"><b>'+esc(v.community)+'</b>'+statusPill(v.status)+'</div><small>'+esc(v.district+' · '+v.rentType+' · ¥'+v.price+' · '+v.phone)+'</small><small>'+esc(v.desc||'')+'</small>'+(v.attachments&&v.attachments.length?'<small>附件 '+v.attachments.length+' 个：'+esc(v.attachments.map(function(a){return a.name;}).join('、'))+'</small>':'')+'</div>'; });
    if (tab==='contract') body=miniList('contracts','暂无合同草稿。', function(v){ return '<div class="fsa-visit-item"><div style="display:flex;justify-content:space-between;gap:8px"><b>'+esc(v.ref)+'</b>'+statusPill(v.status)+'</div><small>'+esc('月租¥'+v.price+' 押金¥'+v.deposit+' '+v.start+' 至 '+v.end)+'</small></div>'; });
    if (tab==='bill') body=miniList('bills','暂无账单。', function(v){ return '<div class="fsa-visit-item"><div style="display:flex;justify-content:space-between;gap:8px"><b>'+esc(v.type)+' ¥'+esc(v.amount)+'</b>'+statusPill(v.status)+'</div><small>'+esc('应付 '+v.due+(v.note?' · '+v.note:''))+'</small></div>'; });
    if (tab==='report') body=miniList('reports','暂无举报。', function(v){ return '<div class="fsa-visit-item"><div style="display:flex;justify-content:space-between;gap:8px"><b>'+esc(v.community||v.type)+'</b>'+statusPill(v.status)+'</div><small>'+esc(v.type+(v.phone?' · '+v.phone:''))+'</small><small>'+esc(v.detail||'')+'</small></div>'; });
    recordShell('我的租房工作台', '本地数据总览；接后端后这里会变成真正的个人中心。', '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">'+nav+'</div>'+(createBtn?'<div style="margin-bottom:12px">'+createBtn+'</div>':'')+body, '<button class="fsa-mvp-btn primary" data-mvp-close>关闭</button>');
  }

  function refreshWorkspaceBadge() {
    var b=$('#mvpWorkspaceBtn'); if(!b) return;
    var total=(store('my_listings')||[]).length+(store('contracts')||[]).length+(store('bills')||[]).length+(store('reports')||[]).length;
    b.textContent='☰ 我的'+(total?' '+total:'');
  }

  document.addEventListener('click', function(e){
    var t=e.target;
    if (t.id==='mvpPublishBtn') { showPublish(); return; }
    if (t.id==='mvpWorkspaceBtn') { showWorkspace('publish'); return; }
    var ws=t.closest && t.closest('[data-ws]'); if (ws) { showWorkspace(ws.getAttribute('data-ws')); return; }
    var wsNew=t.closest && t.closest('[data-ws-new]');
    if (wsNew) { var kind=wsNew.getAttribute('data-ws-new'); if (kind==='contract') showContract(); else if (kind==='bill') showBill(); return; }
    var r=t.closest && t.closest('[data-act="report"]'); if (r) { var card=r.closest('#cards .card'); showReport(card && card.dataset.id); return; }
  });

  // 未登录只允许浏览：功能类点击统一先引导登录
  document.addEventListener('click', function (e) {
    if (session()) return;
    var t = e.target;
    if (!t || !t.closest) return;
    var el = t.closest('#cards .card,[data-act],[data-flip],[data-remove],[data-cmp],[data-favmodal],[data-copy],[data-copywx],[data-editcoord],#doCompare,#clearCompare,#exportBtn,#backupBtn,#installBtn,#mvpPublishBtn,#mvpWorkspaceBtn,.tab[data-view="fav"],.tab[data-view="stats"],.tab[data-view="official"]');
    if (!el) return;
    e.preventDefault();
    e.stopPropagation();
    showLogin();
    toast('请先登录后再使用该功能');
  }, true);

  ensureCss(); refreshAuthUI(); refreshWorkspaceBadge();
})();
