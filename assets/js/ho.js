/* Hồ sơ một cơ sở + mã QR truy xuất. Chỉ hiện hộ đã đồng ý công khai (câu 21); số điện thoại theo câu 22. */
(function () {
  'use strict';
  var LANG = {
    VP: ['Lụa Vạn Phúc', 'det-lua', 'van-phuc'], BT: ['Gốm Bát Tràng', 'gom', 'bat-trang'],
    TT: ['Mộc Cần Kiệm', 'moc', 'can-kiem'], NC: ['Nón Chuông', 'non-la', 'non-chuong'],
    CM: ['Khảm trai Chuyên Mỹ', 'kham-trai', 'chuyen-my']
  };
  var box = document.getElementById('hs');
  var ma = (new URLSearchParams(location.search).get('ma') || '').toUpperCase().trim();

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function thongBao(chu) { box.textContent = ''; box.appendChild(el('p', 'dl-trong', chu)); }
  function webAnToan(u) { try { var x = new URL(String(u || '').trim()); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch (e) { return ''; } }
  function veQR(noi, link, co) {
    if (typeof qrcode !== 'function') return;
    var q = qrcode(0, 'Q'); q.addData(link); q.make();
    noi.innerHTML = q.createSvgTag({ cellSize: co, margin: 2, scalable: true });
    var s = noi.querySelector('svg'); if (s) { s.setAttribute('role', 'img'); s.setAttribute('aria-label', 'Mã QR dẫn tới hồ sơ này'); }
  }

  if (!/^(VP|BT|TT|NC|CM)-\d{3}$/.test(ma)) { thongBao('Mã hộ không đúng. Mã hộ có dạng VP-001.'); return; }

  fetch('../api/sohoa.php?a=public', { credentials: 'same-origin' })
    .then(function (r) { return r.json(); })
    .then(function (j) {
      var h = ((j && j.ho) || []).filter(function (x) { return x.ma_ho === ma; })[0];
      if (!h) { thongBao('Không có hồ sơ công khai cho mã ' + ma + '. Có thể hộ chưa đồng ý công khai, hoặc đã rút đồng ý.'); return; }
      var L = LANG[h.ma_lang] || [h.ma_lang, '', ''];
      var link = location.origin + location.pathname + '?ma=' + encodeURIComponent(ma);
      document.title = (h.ten_co_so || 'Hộ ' + ma) + ' – ' + L[0] + ' – Làng Nghề Số';
      box.textContent = '';

      var dau = el('header', 'hs-dau');
      if (L[1]) { var i = el('img'); i.src = '../assets/brand/nghe/' + L[1] + '.svg'; i.alt = ''; i.width = 56; i.height = 56; dau.appendChild(i); }
      var t = el('div');
      t.appendChild(el('p', 'dl-lang-ten', L[0]));
      t.appendChild(el('h1', null, h.ten_co_so || ('Hộ ' + ma)));
      dau.appendChild(t);
      box.appendChild(dau);

      var luoi = el('div', 'hs-luoi');
      var tt = el('section', 'hs-tt');
      var dl = el('dl');
      function dong(nhan, giaTri) { if (!giaTri) return; dl.appendChild(el('dt', null, nhan)); var dd = el('dd'); if (typeof giaTri === 'string') dd.textContent = giaTri; else dd.appendChild(giaTri); dl.appendChild(dd); }
      dong('Sản phẩm chính', h.san_pham_chinh);
      dong('Chứng nhận', h.chung_nhan);
      if (h.dien_thoai) { var a = el('a', null, h.dien_thoai); a.href = 'tel:' + String(h.dien_thoai).replace(/[^\d+]/g, ''); dong('Điện thoại', a); }
      var w = webAnToan(h.website);
      if (w) { var b = el('a', null, new URL(w).hostname); b.href = w; b.rel = 'nofollow noopener'; b.target = '_blank'; dong('Trang web', b); }
      dong('Mã hộ', ma);
      tt.appendChild(dl);
      var ls = el('p', 'hs-ls'); var al = el('a', null, 'Đọc lịch sử làng ' + L[0]); al.href = '../lich-su-lang-nghe/#' + L[2]; ls.appendChild(al); tt.appendChild(ls);
      tt.appendChild(el('p', 'hs-nguon', 'Thông tin do hộ cung cấp qua phiếu khảo sát của Làng Nghề Số, và hộ đã đồng ý công khai. Làng Nghề Số không bán hàng, không bảo chứng giao dịch.'));
      luoi.appendChild(tt);

      var qr = el('section', 'hs-qr');
      qr.appendChild(el('h2', null, 'Mã QR truy xuất'));
      qr.appendChild(el('p', null, 'Dán lên sản phẩm hoặc bao bì. Khách quét mã sẽ mở đúng trang này.'));
      var o = el('div', 'hs-qr-o'); veQR(o, link, 6); qr.appendChild(o);
      var nut = el('button', 'btn', 'In tem QR'); nut.type = 'button';
      nut.addEventListener('click', function () { window.print(); });
      qr.appendChild(nut);
      luoi.appendChild(qr);
      box.appendChild(luoi);

      // Tem in: 12 tem trên một trang A4
      var trang = el('div', 'tem-trang');
      var mau = document.getElementById('mau-tem');
      for (var k = 0; k < 12; k++) {
        var tem = mau.content.cloneNode(true);
        veQR(tem.querySelector('.tem-qr'), link, 3);
        tem.querySelector('.tem-ten').textContent = h.ten_co_so || ('Hộ ' + ma);
        tem.querySelector('.tem-lang').textContent = L[0];
        tem.querySelector('.tem-ma').textContent = 'Mã hộ ' + ma + ' · langngheso.top';
        trang.appendChild(tem);
      }
      document.body.appendChild(trang);
    })
    .catch(function () { thongBao('Không tải được hồ sơ. Tải lại trang sau ít phút.'); });
})();
