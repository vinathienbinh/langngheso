// Làng Nghề Số • Tab "Số hoá": tạo bảng, nhập CSV khảo sát có bước duyệt, rút đồng ý, xuất số tổng hợp.
(function () {
  'use strict';
  var api, token = '', rows = [];
  var $ = function (id) { return document.getElementById(id); };
  var LANG = { VP: 'Vạn Phúc', BT: 'Bát Tràng', TT: 'Chàng Sơn', NC: 'Nón Chuông', CM: 'Chuyên Mỹ' };
  var TT = { moi: 'Mới', cap_nhat: 'Cập nhật', tu_choi: 'Từ chối (chỉ lưu mã)', loi: 'Có lỗi' };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function msg(t, err) { var m = $('shmsg'); m.textContent = t || ''; m.className = err ? 'error' : ''; }
  function run(btn, fn) {
    if (btn) btn.disabled = true;
    return fn().catch(function (e) { msg(e.message, true); }).then(function () { if (btn) btn.disabled = false; });
  }
  function yn(v) { return v === 1 || v === '1' ? 'Có' : (v === 0 || v === '0' ? 'Không' : '–'); }

  function load(note) {
    return api('list').then(function (d) {
      $('shsetup').hidden = !!d.ready;
      $('shbody').hidden = !d.ready;
      if (!d.ready) return;
      $('shdem').textContent = d.dem.ho_co_so + ' hộ có hồ sơ · ' + d.tu_choi + ' hộ từ chối · ' + d.dem.nghe_nhan + ' nghệ nhân · ' +
        d.dem.san_pham + ' sản phẩm · ' + d.dem.tu_lieu + ' tư liệu';
      var list = $('shlist'); list.replaceChildren();
      if (!d.ho.length) list.append(el('p', 'empty', 'Chưa có hộ nào. Tải file CSV kết quả khảo sát lên ở trên.'));
      d.ho.forEach(function (h) {
        var row = el('div', 'vitem'), text = el('div');
        text.append(el('small', '', h.ma_ho + ' · ' + (LANG[h.ma_lang] || h.ma_lang) + ' · khảo sát ' + (h.ngay_khao_sat || '')),
          el('b', '', h.ten_co_so),
          el('small', '', h.ngay_rut ? 'Đã rút đồng ý ngày ' + h.ngay_rut + ': không công khai' :
            'Ảnh: ' + yn(h.c20) + ' · Công khai tên, sản phẩm: ' + yn(h.c21) + ' · Công khai điện thoại: ' + yn(h.c22) + ' · Giới thiệu đối tác: ' + yn(h.c23)));
        row.append(text);
        var pub = !h.ngay_rut && (h.c21 === 1 || h.c21 === '1');
        row.append(el('span', pub ? 'public' : 'draft', pub ? 'Công khai' : 'Nội bộ'));
        if (!h.ngay_rut) {
          var r = el('button', 'btn o small', 'Rút đồng ý');
          r.onclick = function () {
            if (!confirm('Ngừng công khai hộ ' + h.ma_ho + '? Thông tin vẫn giữ trong kho nội bộ.')) return;
            run(r, function () { return api('rut', { ma_ho: h.ma_ho }).then(function () { return load('Đã ngừng công khai ' + h.ma_ho + '.'); }); });
          };
          row.append(r);
        }
        var x = el('button', 'btn o small', 'Xoá thông tin');
        x.onclick = function () {
          if (!confirm('Xoá hẳn thông tin hộ ' + h.ma_ho + ' (hồ sơ, sản phẩm, nghệ nhân, tư liệu)? Không khôi phục được. Chỉ giữ lại mã hộ và lịch sử đồng ý.')) return;
          run(x, function () { return api('xoa', { ma_ho: h.ma_ho }).then(function () { return load('Đã xoá thông tin hộ ' + h.ma_ho + '.'); }); });
        };
        row.append(x);
        list.append(row);
      });
      msg(note || '');
    });
  }

  function preview(file) {
    if (!file) return Promise.resolve();
    if (file.size > 3000000) return Promise.reject(new Error('File lớn hơn 3 MB.'));
    return file.text().then(function (csv) { return api('preview', { csv: csv }); }).then(function (d) {
      token = d.token; rows = d.rows;
      var box = $('shpreview'), tb = el('tbody'), tbl = el('table', 'shtable'), hd = el('tr');
      ['', 'Dòng', 'Mã hộ', 'Tên cơ sở', 'Câu 19', '20', '21', '22', '23', 'Kết quả'].forEach(function (t) { hd.append(el('th', '', t)); });
      var th = el('thead'); th.append(hd); tbl.append(th, tb);
      rows.forEach(function (r) {
        var tr = el('tr', r.trang_thai), cb = el('input'), td = el('td');
        cb.type = 'checkbox'; cb.value = r.dong; cb.checked = r.trang_thai !== 'loi'; cb.disabled = r.trang_thai === 'loi';
        cb.setAttribute('aria-label', 'Chọn dòng ' + r.dong);
        td.append(cb); tr.append(td);
        [r.dong, r.ma_ho, r.ten, yn(r.c19), yn(r.c20), yn(r.c21), yn(r.c22), yn(r.c23)].forEach(function (v) { tr.append(el('td', '', String(v))); });
        tr.append(el('td', '', TT[r.trang_thai] + (r.loi.length ? ': ' + r.loi.join('; ') : '')));
        tb.append(tr);
      });
      var ok = rows.filter(function (r) { return r.trang_thai !== 'loi'; }).length;
      $('shtablewrap').replaceChildren(tbl);
      $('shsum').textContent = rows.length + ' dòng, ' + ok + ' dòng hợp lệ. Kiểm tra từng dòng, bỏ chọn dòng chưa muốn nhập, rồi bấm Nhập.';
      box.hidden = false;
      msg('');
    });
  }

  function csvCell(v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }

  window.lnsSohoaStart = function (call) {
    api = function (a, data) { return call('sohoa.php?a=' + a, data); };
    $('shinstall').onclick = function (e) { run(e.target, function () { return api('install', {}).then(function () { return load('Đã tạo 6 bảng dữ liệu số hoá.'); }); }); };
    $('shfile').onchange = function (e) { var f = e.target.files[0]; run(null, function () { return preview(f); }); };
    $('shcommit').onclick = function (e) {
      var dong = Array.prototype.map.call(document.querySelectorAll('#shtablewrap input:checked'), function (c) { return Number(c.value); });
      if (!dong.length) return msg('Chưa chọn dòng nào.', true);
      run(e.target, function () {
        return api('commit', { token: token, dong: dong }).then(function (d) {
          $('shpreview').hidden = true; $('shfile').value = '';
          return load('Đã nhập ' + d.ho + ' hộ' + (d.tu_choi ? ', ghi nhận ' + d.tu_choi + ' hộ từ chối' : '') + '.');
        });
      });
    };
    $('shcancel').onclick = function (e) {
      run(e.target, function () { return api('huy', {}).then(function () { $('shpreview').hidden = true; $('shfile').value = ''; msg('Đã huỷ, không nhập gì.'); }); });
    };
    $('shexport').onclick = function (e) {
      run(e.target, function () {
        return api('tonghop').then(function (d) {
          var head = ['Mã làng', 'Làng', 'Số hộ khảo sát', 'Lao động làm nghề', 'Hộ đã xuất khẩu', 'Hộ muốn xuất khẩu', 'Hộ có OCOP', 'Hộ bán online'];
          var lines = [head.join(',')].concat(d.thong_ke.map(function (t) {
            return [t.ma_lang, LANG[t.ma_lang], t.so_ho_khao_sat, t.lao_dong, t.da_xuat_khau, t.muon_xuat_khau, t.co_ocop, t.ban_online].map(csvCell).join(',');
          }));
          var a = document.createElement('a');
          a.href = URL.createObjectURL(new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8' }));
          a.download = 'so-lieu-tong-hop-lang-nghe-' + d.ngay + '.csv';
          document.body.append(a); a.click(); a.remove();
          msg('Đã tải số liệu tổng hợp. File không có tên, số điện thoại hay doanh thu từng hộ.');
        });
      });
    };
    load();
  };
})();
