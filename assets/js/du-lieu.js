/* Trang công khai dữ liệu hộ làm nghề: đọc api/sohoa.php?a=public, mọi chữ đặt bằng textContent. */
(function () {
  'use strict';
  var TEN = { VP: 'Lụa Vạn Phúc', BT: 'Gốm Bát Tràng', TT: 'Mộc Cần Kiệm', NC: 'Nón Chuông', CM: 'Khảm trai Chuyên Mỹ' };
  var CHI_SO = [
    ['so_ho_khao_sat', 'hộ tham gia khảo sát'],
    ['lao_dong', 'người làm nghề trong các hộ'],
    ['da_xuat_khau', 'hộ đã có hàng xuất khẩu'],
    ['muon_xuat_khau', 'hộ muốn xuất khẩu'],
    ['co_ocop', 'hộ có sản phẩm OCOP'],
    ['ban_online', 'hộ bán hàng trên mạng']
  ];
  var duLieu = null, langChon = '';

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function trong(box, chu) { box.textContent = ''; box.appendChild(el('p', 'dl-trong', chu)); }
  function soVN(n) { return Number(n || 0).toLocaleString('vi-VN'); }
  function webAnToan(u) {
    try { var x = new URL(String(u || '').trim()); return (x.protocol === 'https:' || x.protocol === 'http:') ? x.href : ''; }
    catch (e) { return ''; }
  }

  function veThongKe() {
    var box = document.getElementById('tk');
    var rows = (duLieu.thong_ke || []).filter(function (r) { return !langChon || r.ma_lang === langChon; });
    var tong = {}, soHo = 0, chuaDu = [];
    CHI_SO.forEach(function (c) { tong[c[0]] = 0; });
    rows.forEach(function (r) {
      soHo += Number(r.so_ho_khao_sat || 0);
      if (!r.du_so_ho) { if (Number(r.so_ho_khao_sat) > 0) chuaDu.push(TEN[r.ma_lang]); return; }
      CHI_SO.forEach(function (c) { tong[c[0]] += Number(r[c[0]] || 0); });
    });
    if (soHo && !tong.so_ho_khao_sat) {
      trong(box, 'Đã có ' + soVN(soHo) + ' hộ tham gia khảo sát. Mỗi làng cần ít nhất 5 hộ mới công bố số liệu chi tiết, để không ai suy ra được thông tin của một hộ.');
      return;
    }
    if (!soHo) {
      trong(box, langChon
        ? 'Chưa có hộ nào ở ' + TEN[langChon] + ' tham gia khảo sát. Khảo sát bắt đầu từ Vạn Phúc, tháng 1/2027.'
        : 'Chưa có số liệu. Khảo sát bắt đầu từ Vạn Phúc, tháng 1/2027; số liệu sẽ hiện ở đây khi bà con đồng ý tham gia.');
      return;
    }
    box.textContent = '';
    CHI_SO.forEach(function (c) {
      var o = el('div', 'dl-o');
      o.appendChild(el('b', null, soVN(tong[c[0]])));
      o.appendChild(el('span', null, c[1]));
      box.appendChild(o);
    });
    if (chuaDu.length) box.appendChild(el('p', 'dl-trong', 'Chưa tính ' + chuaDu.join(', ') + ' vì làng chưa đủ 5 hộ tham gia khảo sát.'));
  }

  function theHo(h) {
    var t = el('article', 'dl-the');
    t.appendChild(el('p', 'dl-lang-ten', TEN[h.ma_lang] || h.ma_lang));
    var h3 = el('h3'), lk = el('a', null, h.ten_co_so || ('Hộ ' + h.ma_ho));
    lk.href = 'ho.html?ma=' + encodeURIComponent(h.ma_ho); h3.appendChild(lk); t.appendChild(h3);
    if (h.san_pham_chinh) t.appendChild(el('p', null, h.san_pham_chinh));
    if (h.chung_nhan) t.appendChild(el('p', 'dl-nhan', h.chung_nhan));
    var lh = el('p', 'dl-lh');
    if (h.dien_thoai) {
      var a = el('a', null, h.dien_thoai);
      a.href = 'tel:' + String(h.dien_thoai).replace(/[^\d+]/g, '');
      lh.appendChild(a);
    }
    var w = webAnToan(h.website);
    if (w) {
      var b = el('a', null, 'Trang của cơ sở');
      b.href = w; b.rel = 'nofollow noopener'; b.target = '_blank';
      lh.appendChild(b);
    }
    if (lh.childNodes.length) t.appendChild(lh);
    var m = el('p', 'dl-ma'), q = el('a', null, 'Hồ sơ và mã QR');
    q.href = 'ho.html?ma=' + encodeURIComponent(h.ma_ho);
    m.appendChild(document.createTextNode('Mã hộ ' + h.ma_ho + ' · ')); m.appendChild(q); t.appendChild(m);
    return t;
  }

  function veHo() {
    var box = document.getElementById('ho');
    var ds = (duLieu.ho || []).filter(function (h) { return !langChon || h.ma_lang === langChon; });
    if (!ds.length) { trong(box, 'Chưa có cơ sở nào đồng ý công khai thông tin.'); return; }
    box.textContent = '';
    ds.forEach(function (h) { box.appendChild(theHo(h)); });
  }

  function veNgheNhan() {
    var khoi = document.getElementById('khoi-nn'), box = document.getElementById('nn');
    var ds = (duLieu.nghe_nhan || []).filter(function (n) { return !langChon || String(n.ma_ho).slice(0, 2) === langChon; });
    khoi.hidden = !ds.length;
    box.textContent = '';
    ds.forEach(function (n) {
      var t = el('article', 'dl-the');
      t.appendChild(el('p', 'dl-lang-ten', TEN[String(n.ma_ho).slice(0, 2)] || ''));
      t.appendChild(el('h3', null, n.ho_ten));
      if (n.danh_hieu) t.appendChild(el('p', 'dl-nhan', n.danh_hieu));
      if (n.ky_thuat) t.appendChild(el('p', null, n.ky_thuat));
      box.appendChild(t);
    });
  }

  function ve() { veThongKe(); veHo(); veNgheNhan(); }

  document.querySelectorAll('.dl-lang button').forEach(function (b) {
    b.addEventListener('click', function () {
      langChon = b.getAttribute('data-lang') || '';
      document.querySelectorAll('.dl-lang button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      if (duLieu) ve();
    });
  });

  fetch('../api/sohoa.php?a=public', { credentials: 'same-origin' })
    .then(function (r) { return r.json(); })
    .then(function (j) {
      duLieu = (j && j.ok) ? j : { thong_ke: [], ho: [], nghe_nhan: [] };
      ve();
    })
    .catch(function () {
      trong(document.getElementById('tk'), 'Không tải được số liệu. Tải lại trang sau ít phút.');
      trong(document.getElementById('ho'), '');
    });
})();
