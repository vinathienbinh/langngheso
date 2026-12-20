// Làng Nghề Số • Tab "Phân quyền": tài khoản người cập nhật theo làng, duyệt đề xuất, lịch sử.
(function () {
  'use strict';
  var api, $ = function (id) { return document.getElementById(id); }, nhan = {}, LANG = {};
  var TT = { cho: 'Chờ duyệt', duyet: 'Đã duyệt', tu_choi: 'Không duyệt' };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function msg(t, err) { var m = $('pqmsg'); m.textContent = t || ''; m.className = err ? 'error' : ''; }
  function run(btn, fn) { if (btn) btn.disabled = true; return fn().catch(function (e) { msg(e.message, true); }).then(function () { if (btn) btn.disabled = false; }); }
  function ngay(s) { return s ? String(s).replace('T', ' ').slice(0, 16) : ''; }

  function dongDeXuat(d, coChon) {
    var r = el('div', 'vitem pqdx');
    if (coChon) { var c = el('input'); c.type = 'checkbox'; c.value = d.id; c.setAttribute('aria-label', 'Chọn đề xuất ' + d.id); r.appendChild(c); }
    var t = el('div');
    t.appendChild(el('small', '', '#' + d.id + ' · ' + (d.loai === 'lang' ? 'Làng ' + (LANG[d.ma_lang] || d.ma_lang) : d.ma) + ' · ' + (nhan[d.truong] || d.truong) + ' · ' + d.nguoi + ' · ' + ngay(d.luc)));
    var cu = el('p', 'pqcu', 'Cũ: ' + (d.gia_tri_cu || '(trống)')), moi = el('p', 'pqmoi', 'Mới: ' + (d.gia_tri_moi || '(trống)'));
    t.appendChild(cu); t.appendChild(moi);
    if (d.nguon) t.appendChild(el('small', '', 'Căn cứ: ' + d.nguon));
    if (!coChon) t.appendChild(el('small', '', (TT[d.trang_thai] || d.trang_thai) + (d.luc_duyet ? ' · ' + ngay(d.luc_duyet) : '') + (d.ly_do ? ' · ' + d.ly_do : '')));
    r.appendChild(t); return r;
  }

  function taiCho() {
    return api('cho_duyet').then(function (j) {
      nhan = j.nhan || nhan;
      var box = $('pqcho'); box.replaceChildren();
      $('pqdem').textContent = j.ds.length ? '(' + j.ds.length + ')' : '';
      $('pqnut').hidden = !j.ds.length;
      if (!j.ds.length) box.append(el('p', 'empty', 'Không có đề xuất nào đang chờ.'));
      j.ds.forEach(function (d) { box.append(dongDeXuat(d, true)); });
    }).catch(function (e) {
      $('pqcho').replaceChildren(el('p', 'empty', e.message)); $('pqnut').hidden = true;
    });
  }
  function taiTk() {
    return api('tk_ds').then(function (j) {
      LANG = j.lang;
      var sel = document.querySelector('#pqtao select');
      if (!sel.options.length) Object.keys(LANG).forEach(function (k) { var o = el('option', '', LANG[k]); o.value = k; sel.append(o); });
      var box = $('pqds'); box.replaceChildren();
      if (!j.tai_khoan.length) box.append(el('p', 'empty', 'Chưa cấp quyền cho ai.'));
      j.tai_khoan.forEach(function (u) {
        var r = el('div', 'vitem'), t = el('div');
        t.append(el('b', '', u.ho_ten + (u.chuc_vu ? ', ' + u.chuc_vu : '')),
          el('small', '', u.ten_lang + ' · ' + u.ten_dang_nhap + ' · ký cam kết ' + u.ngay_cam_ket),
          el('small', '', (u.hoat_dong ? (u.da_kich_hoat ? 'Đang hoạt động' : 'Chưa kích hoạt') : 'Đã khoá') + (u.dang_nhap_cuoi ? ' · đăng nhập cuối ' + ngay(u.dang_nhap_cuoi) : '')));
        var nut = el('div', 'vact');
        var k = el('button', 'btn o', u.hoat_dong ? 'Khoá' : 'Mở khoá');
        k.addEventListener('click', function () { run(k, function () { return api('tk_khoa', { ten_dang_nhap: u.ten_dang_nhap }).then(taiTk); }); });
        var m = el('button', 'btn o', 'Cấp mã mới');
        m.addEventListener('click', function () {
          if (!confirm('Cấp mã kích hoạt mới cho ' + u.ho_ten + '? Mật khẩu cũ sẽ không dùng được nữa.')) return;
          run(m, function () { return api('tk_ma_moi', { ten_dang_nhap: u.ten_dang_nhap }).then(function (j) { hienMa(j); return taiTk(); }); });
        });
        nut.append(k, m); r.append(t, nut); box.append(r);
      });
    });
  }
  function hienMa(j) {
    var b = $('pqma'); b.replaceChildren(); b.hidden = false;
    b.append(el('p', '', 'Mã kích hoạt cho ' + j.tai_khoan.ho_ten + ' (tên đăng nhập ' + j.tai_khoan.ten_dang_nhap + '):'),
      el('code', 'pqcode', j.ma_kich_hoat),
      el('p', '', 'Mã chỉ hiện một lần, dùng một lần, hết hạn ngày ' + j.han + '. Đưa trực tiếp cho người đó. Họ vào langngheso.top/cap-nhat/, bấm "Kích hoạt bằng mã được cấp" và tự đặt mật khẩu.'));
  }
  function duyet(dongY, btn) {
    var ids = Array.prototype.map.call(document.querySelectorAll('#pqcho input:checked'), function (c) { return Number(c.value); });
    if (!ids.length) { msg('Chưa chọn đề xuất nào.', true); return; }
    var lyDo = '';
    if (!dongY) { lyDo = prompt('Lý do không duyệt (người đề xuất sẽ thấy):', '') || ''; }
    run(btn, function () { return api('duyet', { ids: ids, dong_y: dongY, ly_do: lyDo }).then(function (j) { msg((dongY ? 'Đã duyệt ' : 'Đã không duyệt ') + j.so + ' mục.'); return taiCho(); }); });
  }

  window.lnsPhanQuyenStart = function (call) {
    api = function (a, data) { return call('cap-nhat.php?a=' + a, data); };
    $('pqtao').addEventListener('submit', function (e) {
      e.preventDefault(); var f = e.target, o = {};
      new FormData(f).forEach(function (v, k) { o[k] = v; });
      run(f.querySelector('button'), function () { return api('tk_tao', o).then(function (j) { f.reset(); hienMa(j); msg('Đã tạo tài khoản.'); return taiTk(); }); });
    });
    $('pqduyet').addEventListener('click', function (e) { duyet(true, e.target); });
    $('pqtuchoi').addEventListener('click', function (e) { duyet(false, e.target); });
    $('pqlsbtn').addEventListener('click', function (e) {
      run(e.target, function () { return api('lich_su').then(function (j) { var b = $('pqls'); b.replaceChildren(); if (!j.ds.length) b.append(el('p', 'empty', 'Chưa có thay đổi nào.')); j.ds.forEach(function (d) { b.append(dongDeXuat(d, false)); }); }); });
    });
    var tab = document.querySelector('[data-tab="t-phanquyen"]');
    if (tab) tab.addEventListener('click', function () { taiTk().catch(function (e) { msg(e.message, true); }); taiCho(); });
  };
})();
