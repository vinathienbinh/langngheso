(function () {
  'use strict';
  var API = '../api/';
  var state = { csrf: '', status: null };
  var $ = function (s) { return document.querySelector(s); };

  function flash(msg, err) {
    var f = $('#flash'); f.textContent = msg; f.className = 'flash' + (err ? ' err' : ''); f.hidden = !msg;
    if (msg) { clearTimeout(flash.t); flash.t = setTimeout(function () { f.hidden = true; }, 6000); }
  }

  function call(path, data) {
    var opt = { method: data === undefined ? 'GET' : 'POST', credentials: 'same-origin', headers: {} };
    if (data !== undefined) { opt.headers['Content-Type'] = 'application/json'; opt.headers['X-CSRF'] = state.csrf; opt.body = JSON.stringify(data); }
    return fetch(API + path, opt).then(function (r) {
      return r.json().catch(function () { return { ok: false, error: 'Máy chủ trả lời không hợp lệ (mã ' + r.status + ').' }; });
    }).then(function (j) {
      if (j.csrf) state.csrf = j.csrf;
      if (!j.ok) { if (j.error === 'Bạn cần đăng nhập.') show(); throw new Error(j.error || 'Có lỗi xảy ra.'); }
      return j;
    });
  }

  // base64url <-> ArrayBuffer
  function b64uToBuf(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; }
  function bufToB64u(buf) { var u = new Uint8Array(buf), s = ''; for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }

  function view(id) { ['#v-setup', '#v-login', '#v-app'].forEach(function (v) { $(v).hidden = v !== id; }); }

  function show() {
    return call('auth.php?a=status').then(function (s) {
      state.status = s;
      $('#who').hidden = $('#logout').hidden = !s.logged_in;
      if (s.setup_needed) return view('#v-setup');
      if (!s.logged_in) {
        $('#face-box').hidden = !(s.has_passkeys && window.PublicKeyCredential);
        return view('#v-login');
      }
      $('#who').textContent = 'Đang đăng nhập: ' + s.user;
      view('#v-app');
      loadAll();
    }).catch(function (e) { flash(e.message, true); });
  }

  function formData(f) {
    var o = {}; Array.prototype.forEach.call(f.elements, function (el) {
      if (!el.name) return; o[el.name] = el.type === 'checkbox' ? el.checked : el.value;
    }); return o;
  }

  $('#f-setup').addEventListener('submit', function (e) {
    e.preventDefault(); var d = formData(e.target);
    if (d.password !== d.password2) return flash('Hai lần nhập mật khẩu chưa khớp.', true);
    call('auth.php?a=setup', d).then(function () { flash('Đã tạo tài khoản. Anh có thể bật đăng nhập bằng khuôn mặt ở mục Bảo mật.'); show(); })
      .catch(function (err) { flash(err.message, true); });
  });

  $('#f-login').addEventListener('submit', function (e) {
    e.preventDefault();
    call('auth.php?a=login', formData(e.target)).then(function () { e.target.reset(); flash(''); show(); })
      .catch(function (err) { flash(err.message, true); });
  });

  $('#b-face').addEventListener('click', function () {
    call('auth.php?a=passkey_login_options', {}).then(function (o) {
      return navigator.credentials.get({ publicKey: {
        challenge: b64uToBuf(o.challenge), rpId: o.rpId, timeout: 60000, userVerification: 'required',
        allowCredentials: o.allow.map(function (c) { return { type: 'public-key', id: b64uToBuf(c.id) }; })
      } });
    }).then(function (cred) {
      if (!cred) throw new Error('Đã huỷ.');
      return call('auth.php?a=passkey_login_verify', {
        id: bufToB64u(cred.rawId),
        clientDataJSON: bufToB64u(cred.response.clientDataJSON),
        authenticatorData: bufToB64u(cred.response.authenticatorData),
        signature: bufToB64u(cred.response.signature)
      });
    }).then(function () { flash(''); show(); })
      .catch(function (err) { flash(err.name === 'NotAllowedError' ? 'Đã huỷ hoặc hết thời gian xác minh khuôn mặt. Anh thử lại nhé.' : err.message, true); });
  });

  $('#logout').addEventListener('click', function () { call('auth.php?a=logout', {}).then(show); });

  // Thẻ
  document.querySelectorAll('.tabs button').forEach(function (b) { b.addEventListener('click', function () { tab(b.dataset.tab); }); });
  document.querySelectorAll('[data-go]').forEach(function (b) { b.addEventListener('click', function () { tab(b.dataset.go); }); });
  function tab(id) {
    document.querySelectorAll('.tabs button').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.tab === id); });
    document.querySelectorAll('.tab').forEach(function (t) { t.hidden = t.id !== id; });
  }

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function fmt(iso) { if (!iso) return ''; var d = new Date(iso); return isNaN(d) ? iso : d.toLocaleString('vi-VN'); }

  function renderList(box, items, opts) {
    box.innerHTML = '';
    if (!items.length) { box.appendChild(el('p', 'empty', opts.empty)); return; }
    items.forEach(function (it) {
      var row = el('div', 'item'), txt = el('div', 'txt');
      var b = el('b', '', opts.title(it));
      if (opts.on && !opts.on(it)) b.appendChild(el('span', 'badge off', 'Đang ẩn'));
      txt.appendChild(b);
      if (opts.sub) txt.appendChild(el('small', '', opts.sub(it)));
      if (opts.body) txt.appendChild(el('p', '', opts.body(it)));
      row.appendChild(txt);
      var acts = el('div', 'acts');
      if (opts.edit) { var e = el('button', '', 'Sửa'); e.type = 'button'; e.addEventListener('click', function () { opts.edit(it); }); acts.appendChild(e); }
      if (opts.del) { var d = el('button', 'del', 'Xoá'); d.type = 'button'; d.addEventListener('click', function () { opts.del(it, d); }); acts.appendChild(d); }
      row.appendChild(acts); box.appendChild(row);
    });
  }

  // Xoá cần bấm hai lần (không dùng hộp thoại của trình duyệt)
  function confirmDel(btn, go) {
    if (btn.dataset.armed) return go();
    btn.dataset.armed = '1'; btn.textContent = 'Bấm lần nữa để xoá';
    setTimeout(function () { delete btn.dataset.armed; btn.textContent = 'Xoá'; }, 4000);
  }

  function crud(kind, form, box, opts) {
    function fill(it) {
      Array.prototype.forEach.call(form.elements, function (x) {
        if (!x.name) return; if (x.type === 'checkbox') x.checked = !!it[x.name]; else x.value = it[x.name] || '';
      });
      form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    function reset() { form.reset(); form.elements.id.value = ''; if (form.elements.date) form.elements.date.value = new Date().toISOString().slice(0, 10); }
    function draw(items) {
      $('#k-' + kind).textContent = items.filter(function (x) { return x.published; }).length;
      renderList(box, items, Object.assign({}, opts, {
        edit: fill,
        del: function (it, btn) { confirmDel(btn, function () { call('admin.php?a=' + kind + '_delete', { id: it.id }).then(function (j) { draw(j.items); flash('Đã xoá.'); }).catch(function (e) { flash(e.message, true); }); }); }
      }));
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      call('admin.php?a=' + kind + '_save', formData(form)).then(function (j) { draw(j.items); reset(); flash('Đã lưu.'); })
        .catch(function (err) { flash(err.message, true); });
    });
    form.querySelector('[data-reset]').addEventListener('click', reset);
    reset();
    return function () { return call('admin.php?a=' + kind + '_list').then(function (j) { draw(j.items); }); };
  }

  var loadNews = crud('news', $('#f-news'), $('#l-news'), {
    empty: 'Chưa có tin nào. Viết tin đầu tiên ở khung trên.',
    title: function (n) { return n.title; }, on: function (n) { return n.published; },
    sub: function (n) { return n.date.split('-').reverse().join('/') + (n.source ? '. Nguồn: ' + n.source : ''); },
    body: function (n) { return n.body.length > 220 ? n.body.slice(0, 220) + '…' : n.body; }
  });
  var loadFaq = crud('faq', $('#f-faq'), $('#l-faq'), {
    empty: 'Chưa có câu hỏi nào. Trợ lý vẫn trả lời được dựa trên nội dung trang chủ.',
    title: function (f) { return f.q; }, on: function (f) { return f.published; },
    body: function (f) { return f.a; }
  });

  function loadKeys() {
    return call('auth.php?a=passkey_list').then(function (j) {
      $('#k-keys').textContent = j.items.length;
      $('#face-tip').hidden = j.items.length > 0 || !window.PublicKeyCredential;
      renderList($('#l-keys'), j.items, {
        empty: 'Chưa đăng ký thiết bị nào.',
        title: function (k) { return k.name; },
        sub: function (k) { return 'Thêm lúc ' + fmt(k.added) + (k.last ? '. Dùng gần nhất ' + fmt(k.last) : ''); },
        del: function (k, btn) { confirmDel(btn, function () { call('auth.php?a=passkey_delete', { id: k.id }).then(function () { flash('Đã gỡ thiết bị.'); loadKeys(); }); }); }
      });
    });
  }
  function loadLog() {
    return call('auth.php?a=log').then(function (j) {
      renderList($('#l-log'), j.items.slice(0, 30), { empty: 'Chưa có.', title: function (x) { return x.what; }, sub: function (x) { return fmt(x.t) + (x.ip ? ', mạng ' + x.ip : ''); } });
    });
  }
  function loadAll() { Promise.all([loadNews(), loadFaq(), loadKeys(), loadLog()]).catch(function (e) { flash(e.message, true); }); }

  $('#b-addkey').addEventListener('click', function () {
    if (!window.PublicKeyCredential) return flash('Trình duyệt này chưa hỗ trợ đăng nhập bằng khuôn mặt. Anh dùng Safari trên iPhone, Chrome trên Android, hoặc Chrome, Edge trên máy tính.', true);
    var name = $('#dev-name').value.trim() || (/iPhone|iPad/.test(navigator.userAgent) ? 'iPhone/iPad' : /Android/.test(navigator.userAgent) ? 'Điện thoại Android' : 'Máy tính');
    call('auth.php?a=passkey_register_options', {}).then(function (o) {
      return navigator.credentials.create({ publicKey: {
        challenge: b64uToBuf(o.challenge),
        rp: { name: 'Làng Nghề Số', id: o.rpId },
        user: { id: b64uToBuf(o.userId), name: o.user, displayName: o.user },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
        authenticatorSelection: { userVerification: 'required', residentKey: 'preferred' },
        attestation: 'none', timeout: 60000,
        excludeCredentials: o.exclude.map(function (c) { return { type: 'public-key', id: b64uToBuf(c.id) }; })
      } });
    }).then(function (cred) {
      return call('auth.php?a=passkey_register_verify', {
        name: name,
        clientDataJSON: bufToB64u(cred.response.clientDataJSON),
        attestationObject: bufToB64u(cred.response.attestationObject)
      });
    }).then(function () { $('#dev-name').value = ''; flash('Đã đăng ký. Lần sau anh bấm “Đăng nhập bằng khuôn mặt” trên thiết bị này.'); loadKeys(); loadLog(); })
      .catch(function (err) {
        flash(err.name === 'InvalidStateError' ? 'Thiết bị này đã được đăng ký rồi.' : err.name === 'NotAllowedError' ? 'Đã huỷ hoặc hết thời gian. Anh thử lại nhé.' : err.message, true);
      });
  });

  $('#f-pass').addEventListener('submit', function (e) {
    e.preventDefault();
    call('auth.php?a=change_password', formData(e.target)).then(function () { e.target.reset(); flash('Đã đổi mật khẩu.'); loadLog(); })
      .catch(function (err) { flash(err.message, true); });
  });

  show();
})();
