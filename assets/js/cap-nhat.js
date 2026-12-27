/* Trang cập nhật dữ liệu làng: đăng nhập, kích hoạt, đề xuất sửa. Mọi chữ từ máy chủ đặt bằng textContent. */
(function () {
  'use strict';
  var API = '../api/cap-nhat.php?a=', csrf = '', duLieu = null;
  var $ = function (id) { return document.getElementById(id); };
  var TT = { cho: 'Chờ duyệt', duyet: 'Đã duyệt', tu_choi: 'Không duyệt' };
  var DAI = { san_pham_chinh: 1, ghi_chu: 1, nang_luc: 1 };

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function bao(t, loi) { var m = $('cn-msg'); m.textContent = t || ''; m.className = loi ? 'loi' : ''; }
  function goi(a, data) {
    var o = { method: data ? 'POST' : 'GET', credentials: 'same-origin', headers: {} };
    if (data) { o.headers['Content-Type'] = 'application/json'; o.headers['X-CSRF'] = csrf; o.body = JSON.stringify(data); }
    return fetch(API + a, o).then(function (r) {
      return r.json().catch(function () { return { ok: false, error: 'Máy chủ trả lời không hợp lệ (mã ' + r.status + ').' }; });
    }).then(function (j) {
      if (j.csrf) csrf = j.csrf;
      if (!j.ok) { var e = new Error(j.error || 'Có lỗi xảy ra.'); if (j.error === 'Bạn cần đăng nhập.') hien('v-dang-nhap'); throw e; }
      return j;
    });
  }
  function hien(id) { ['v-dang-nhap', 'v-kich-hoat', 'v-lam-viec'].forEach(function (v) { $(v).hidden = v !== id; }); }
  function chay(form, fn) {
    var nut = form.querySelector('[type=submit]'); if (nut) nut.disabled = true;
    return fn().catch(function (e) { bao(e.message, true); }).then(function () { if (nut) nut.disabled = false; });
  }
  function giaTri(form) { var o = {}; new FormData(form).forEach(function (v, k) { o[k] = v; }); return o; }

  function o(label, ten, giaTriCu, dai, kieu) {
    var l = el('label', dai ? 'rong' : '', label);
    var i = el(dai ? 'textarea' : 'input');
    i.name = ten; i.value = giaTriCu == null ? '' : String(giaTriCu);
    if (kieu) { i.inputMode = 'numeric'; i.pattern = '\\d*'; }
    l.appendChild(i); return l;
  }

  function veLang() {
    var f = $('f-lang'), L = duLieu.lang_nghe || {}; f.textContent = '';
    var luoi = el('div', 'cn-luoi');
    Object.keys(duLieu.truong_lang).forEach(function (k) {
      luoi.appendChild(o(duLieu.truong_lang[k][0], k, L[k], false, k !== 'xa_phuong'));
    });
    luoi.appendChild(o('Nguồn số liệu (bắt buộc khi sửa số hộ, lao động, nghệ nhân)', 'nguon', '', true));
    f.appendChild(luoi);
    if (L.nguon) { var p = el('p', 'cn-phu', 'Nguồn đã ghi: ' + L.nguon); p.style.whiteSpace = 'pre-line'; f.appendChild(p); }
    var b = el('button', 'btn', 'Gửi đề xuất'); b.type = 'submit'; f.appendChild(b);
  }

  function veHo() {
    var box = $('ds-ho'); box.textContent = '';
    if (!duLieu.ho.length) { box.appendChild(el('p', 'cn-trong', 'Chưa có hộ nào của làng trong kho dữ liệu. Hộ được thêm qua phiếu khảo sát có đồng ý.')); return; }
    duLieu.ho.forEach(function (h) {
      var d = el('details', 'cn-ho'), s = el('summary', null, h.ten_co_so || h.ma_ho);
      s.appendChild(el('small', null, h.ma_ho + (h.dien_thoai ? ' · ' + h.dien_thoai : '')));
      d.appendChild(s);
      var f = el('form'), luoi = el('div', 'cn-luoi');
      Object.keys(duLieu.truong_ho).forEach(function (k) { luoi.appendChild(o(duLieu.truong_ho[k][0], k, h[k], !!DAI[k], k === 'nguoi_lam_nghe')); });
      luoi.appendChild(o('Ghi rõ căn cứ sửa (ví dụ: hộ báo qua điện thoại ngày…)', 'nguon', '', true));
      f.appendChild(luoi);
      var b = el('button', 'btn', 'Gửi đề xuất'); b.type = 'submit'; f.appendChild(b);
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var v = giaTri(f), nguon = v.nguon; delete v.nguon;
        chay(f, function () {
          return goi('de_xuat', { loai: 'ho', ma: h.ma_ho, thay_doi: v, nguon: nguon }).then(function (j) {
            bao('Đã gửi ' + j.so_de_xuat + ' thay đổi cho ' + (h.ten_co_so || h.ma_ho) + '. Chờ quản trị viên duyệt.'); return tai();
          });
        });
      });
      d.appendChild(f); box.appendChild(d);
    });
  }

  function veDeXuat() {
    var box = $('ds-de-xuat'); box.textContent = '';
    if (!duLieu.de_xuat.length) { box.appendChild(el('p', 'cn-trong', 'Chưa có đề xuất nào.')); return; }
    var nhan = Object.assign({}, duLieu.truong_ho, duLieu.truong_lang);
    duLieu.de_xuat.forEach(function (d) {
      var r = el('div', 'cn-dx');
      r.appendChild(el('span', null, (d.loai === 'lang' ? 'Làng' : d.ma) + ' · ' + (nhan[d.truong] ? nhan[d.truong][0] : d.truong)));
      var m = el('span', 'moi', d.gia_tri_moi === '' ? '(xoá trống)' : d.gia_tri_moi);
      r.appendChild(m);
      r.appendChild(el('span', 'tt tt-' + d.trang_thai, TT[d.trang_thai] || d.trang_thai));
      if (d.ly_do) r.appendChild(el('small', 'cn-phu', 'Lý do: ' + d.ly_do));
      box.appendChild(r);
    });
  }

  function tai() {
    return goi('du_lieu').then(function (j) { duLieu = j; veLang(); veHo(); veDeXuat(); });
  }
  function vao(toi) {
    $('cn-ten-lang').textContent = toi.ten_lang;
    $('cn-xin-chao').textContent = 'Xin chào ' + toi.ho_ten;
    hien('v-lam-viec');
    return tai().catch(function (e) { bao(e.message, true); });
  }

  $('f-lang').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, v = giaTri(f), nguon = v.nguon; delete v.nguon;
    chay(f, function () {
      return goi('de_xuat', { loai: 'lang', thay_doi: v, nguon: nguon }).then(function (j) {
        bao('Đã gửi ' + j.so_de_xuat + ' thay đổi thông tin làng. Chờ quản trị viên duyệt.'); return tai();
      });
    });
  });
  $('f-dang-nhap').addEventListener('submit', function (e) {
    e.preventDefault(); var f = e.target;
    chay(f, function () { return goi('dang_nhap', giaTri(f)).then(function (j) { f.reset(); bao(''); return vao(j.toi); }); });
  });
  $('f-kich-hoat').addEventListener('submit', function (e) {
    e.preventDefault(); var f = e.target, v = giaTri(f);
    if (v.mat_khau !== v.mat_khau_2) { bao('Hai lần nhập mật khẩu không khớp.', true); return; }
    delete v.mat_khau_2; v.dong_y_quy_tac = !!v.dong_y_quy_tac;
    chay(f, function () { return goi('kich_hoat', v).then(function (j) { f.reset(); bao('Kích hoạt xong. Lần sau anh/chị đăng nhập bằng tên và mật khẩu vừa đặt.'); return vao(j.toi); }); });
  });
  $('sang-kich-hoat').addEventListener('click', function () { bao(''); hien('v-kich-hoat'); });
  $('sang-dang-nhap').addEventListener('click', function () { bao(''); hien('v-dang-nhap'); });
  $('dang-xuat').addEventListener('click', function () {
    goi('dang_xuat', {}).then(function () { duLieu = null; bao('Đã đăng xuất.'); hien('v-dang-nhap'); }).catch(function (e) { bao(e.message, true); });
  });

  goi('toi').then(function (j) { if (j.dang_nhap) vao(j.toi); else hien('v-dang-nhap'); })
    .catch(function (e) { bao(e.message, true); hien('v-dang-nhap'); });
})();
