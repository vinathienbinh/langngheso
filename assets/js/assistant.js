/* Trợ lý hỏi đáp Làng Nghề Số.
   Trả lời dựa trên nội dung website và câu hỏi do quản trị viên nhập.
   Chạy hoàn toàn trên trình duyệt: không gửi câu hỏi đi đâu, không ghi lại.
   Giọng nói dùng tính năng nhận dạng và đọc tiếng Việt có sẵn của trình duyệt. */
(function () {
  'use strict';

  var BUILTIN_FAQ = [
    { q: 'Làng Nghề Số là gì?', k: 'la gi gioi thieu du an website nay ai lap ra khoi xuong lam nguoi', a: 'Làng Nghề Số (tên đầy đủ: Dữ Liệu & Giao Thương Làng Nghề Số) là dự án số hoá tư liệu, kết nối và đưa sản phẩm làng nghề Việt Nam ra thị trường trong nước và quốc tế. Dự án do ông Phạm Khánh Tùng, Trưởng phòng Nghiên cứu và Thực nghiệm 16 của Viện Nghiên cứu, Tư vấn Kiến trúc và Bảo tồn Phát triển Làng nghề, khởi xướng.', link: '#du-an' },
    { q: 'Liên hệ với Làng Nghề Số thế nào?', k: 'lien he so dien thoai email dia chi goi', a: 'Anh chị gọi số 089.9999.360 hoặc gửi thư tới vinathienbinh@gmail.com. Địa chỉ: Công ty cổ phần đầu tư xây dựng Vina Thiên Bình, Số 03 Lô D49, cổng số 1, khu D, KĐT Geleximco, phường Dương Nội, Hà Nội.', link: '#chung-tay' },
    { q: 'Tôi muốn mua sản phẩm làng nghề', k: 'mua ban dat hang gia san pham si le gom lua non o dau', a: 'Làng Nghề Số không trực tiếp bán hay thu tiền. Dự án đang lập danh bạ cơ sở và sản phẩm để khách mua thẳng với bà con. Trong lúc chờ, anh chị cho biết cần sản phẩm gì, số lượng bao nhiêu qua số 089.9999.360 để được giới thiệu đúng làng, đúng cơ sở.', link: '#ket-noi' },
    { q: 'Cơ sở của tôi muốn được giới thiệu trên website', k: 'dang ky co so nghe nhan gioi thieu ho gia dinh tham gia', a: 'Bà con, nghệ nhân liên hệ số 089.9999.360 để đăng ký. Đội khảo sát sẽ về tận nơi chụp ảnh, ghi chép. Thông tin của gia đình chỉ được đăng khi bà con đã ký phiếu đồng ý, và có thể yêu cầu gỡ bất cứ lúc nào.', link: '#chung-tay' },
    { q: 'Thông tin cá nhân của tôi có được bảo vệ không?', k: 'du lieu ca nhan bao mat rieng tu quyen rieng tu luat 91', a: 'Có. Làng Nghề Số tuân thủ Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15. Chỉ đăng tên, số điện thoại, ảnh khi có đồng ý bằng văn bản, không thu số căn cước, và bà con có quyền xem, sửa, yêu cầu gỡ thông tin. Trợ lý này cũng không ghi lại câu hỏi của anh chị.', link: 'chinh-sach-du-lieu.html' },
    { q: 'Số liệu trên website lấy ở đâu?', k: 'nguon so lieu tin cay chinh thong', a: 'Mọi số liệu đều ghi nguồn ngay bên dưới, chỉ lấy từ báo cáo của cơ quan nhà nước, báo chí chính thống (như VietnamPlus của TTXVN, báo Nhân Dân), website của Viện, hoặc khảo sát trực tiếp có sự đồng ý của người được hỏi.', link: '#du-an' },
    { q: 'Có những làng nghề nào?', k: 'nhung lang nao danh sach nam lang', a: 'Chặng đầu có năm làng nghề ở Hà Nội: Lụa Vạn Phúc, Gốm Bát Tràng, Mộc Chàng Sơn, Nón Chuông và Khảm trai Chuyên Mỹ. Sau đó dự án mở rộng ra cả nước.', link: '#lang-nghe' }
  ];

  var STOP = ' dau va la cua co cho cac nhung mot nhu de thi ma o tai voi ve tu den duoc khong gi nao bao nhieu the nao sao toi minh ban anh chi em oi a nhe vay day do nay kia hay hoac khi neu cung da dang se roi lai '.split(' ');
  var stop = {}; STOP.forEach(function (w) { if (w) stop[w] = 1; });

  function strip(s) { return s.replace(/đ/g, 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function base(s) { return (s || '').toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}%]+/gu, ' ').trim(); }
  function toksA(s) { return base(s).split(' ').filter(function (w) { return w.length > 1 && !stop[strip(w)]; }); }
  function toksS(s) { return toksA(s).map(strip); }
  function bigrams(t) { var r = []; for (var i = 0; i < t.length - 1; i++) r.push(t[i] + '_' + t[i + 1]); return r; }
  function bag(t) { var m = {}; t.concat(bigrams(t)).forEach(function (w) { m[w] = (m[w] || 0) + 1; }); return m; }

  var docs = [], dfA = {}, dfS = {}, N = 0, totalLen = 0;
  function addDoc(d) {
    var plain = d.text + ' ' + (d.title || '');
    d.A = bag(toksA(plain));
    d.S = bag(toksS(plain + ' ' + (d.k || '')));
    d.len = toksA(plain).length || 1; totalLen += d.len;
    Object.keys(d.A).forEach(function (w) { dfA[w] = (dfA[w] || 0) + 1; });
    Object.keys(d.S).forEach(function (w) { dfS[w] = (dfS[w] || 0) + 1; });
    docs.push(d); N++;
  }

  function sentences(txt) {
    var parts = txt.match(/[^.!?]+(?:[.!?]+(?=\s|$)|$)/g) || [txt];
    var out = [], cur = '';
    parts.forEach(function (x) { cur += x; if (cur.trim().length > 40) { out.push(cur.trim()); cur = ''; } });
    if (cur.trim()) { if (out.length) out[out.length - 1] += ' ' + cur.trim(); else out.push(cur.trim()); }
    return out;
  }

  function buildFromPage() {
    document.querySelectorAll('main section, main .hero').forEach(function (sec) {
      var h = sec.querySelector('h2, h1'); var title = h ? h.textContent.trim() : '';
      var id = sec.id || 'top';
      sec.querySelectorAll('article.village').forEach(function (v) {
        var name = v.querySelector('h3').textContent.trim();
        v.querySelectorAll('p:not(.src):not(.credit), .stats').forEach(function (p) {
          var txt = p.classList.contains('stats')
            ? Array.prototype.map.call(p.children, function (c) { var b = c.querySelector('b'); var bt = b ? b.textContent : ''; return (bt + ' ' + c.textContent.slice(bt.length)).replace(/\s+/g, ' ').trim(); }).join('; ')
            : p.textContent.replace(/\s+/g, ' ').trim();
          if (p.classList.contains('stats')) { addDoc({ text: name + ': ' + txt + '.', title: name, k: name, link: '#' + v.id, label: name, compact: true }); return; }
          sentences(txt).forEach(function (st) { addDoc({ text: st, title: name, k: name, link: '#' + v.id, label: name }); });
        });
        var src = v.querySelector('.src'); if (src) addDoc({ text: name + '. ' + src.textContent.trim(), title: name + ' nguồn', link: '#' + v.id, label: name });
      });
      sec.querySelectorAll('p, li, .focus div').forEach(function (p) {
        if (p.closest('article.village') || p.closest('.strip')) return;
        var txt = Array.prototype.map.call(p.childNodes, function (n) { return n.textContent; }).join(' ').replace(/\s+/g, ' ').trim();
        if (txt.length < 25) return;
        var num = p.querySelector('b');
        if (num && /^\d+$/.test(num.textContent.trim()) && (p.closest('.focus') || p.closest('.nvgrid'))) {
          addDoc({ text: 'Nhiệm vụ ' + num.textContent.trim() + ': ' + txt.slice(num.textContent.length).trim(), title: title, link: '#' + id, label: title, compact: true });
          return;
        }
        sentences(txt).forEach(function (st) { addDoc({ text: st, title: title, link: '#' + id, label: title }); });
      });
    });
  }

  function scoreWith(t, map, df, d) {
    if (!t.length) return 0;
    var bi = bigrams(t), s = 0, uni = 0;
    t.forEach(function (w) { if (map[w]) { uni++; s += Math.log(1 + N / df[w]) * (/^\d+$/.test(w) ? 2.5 : 1); } });
    bi.forEach(function (w) { if (map[w]) s += 2.2 * Math.log(1 + N / df[w]); });
    var cover = uni / t.length;
    if (t.length > 1 && cover < 0.5) return 0;
    var lenNorm = (d.faq || d.compact) ? 1 : 0.6 + 0.4 * d.len / (totalLen / N);
    return s * cover * cover / lenNorm;
  }
  function score(q, d) {
    var ta = toksA(q), ts = ta.map(strip);
    var accented = ta.some(function (w, i) { return w !== ts[i]; });
    var sS = scoreWith(ts, d.S, dfS, d);
    var v = accented ? Math.max(scoreWith(ta, d.A, dfA, d), 0.8 * sS) : sS;
    return v * (d.faq ? 1.6 : 1);
  }

  function answer(q) {
    var ranked = docs.map(function (d) { return { d: d, s: score(q, d) }; })
      .filter(function (x) { return x.s > 1.2; }).sort(function (a, b) { return b.s - a.s; });
    if (!ranked.length) return { text: 'Em chưa tìm thấy thông tin này trên website. Anh chị thử hỏi cách khác, ví dụ “chợ nón Chuông họp ngày nào” hay “Vạn Phúc có bao nhiêu hộ”, hoặc gọi 089.9999.360 để được trả lời trực tiếp.', links: [] };
    var top = ranked[0];
    if (top.d.faq) return { text: top.d.a, links: top.d.link ? [{ href: top.d.link, label: 'Xem thêm' }] : [] };
    var picked = [top];
    for (var i = 1; i < ranked.length && picked.length < 2; i++) {
      if (ranked[i].s > top.s * 0.6 && ranked[i].d.text !== top.d.text && !ranked[i].d.faq) picked.push(ranked[i]);
    }
    var links = []; var seen = {};
    picked.forEach(function (p) { if (!seen[p.d.link]) { seen[p.d.link] = 1; links.push({ href: p.d.link, label: 'Xem mục ' + p.d.label }); } });
    return { text: picked.map(function (p) { return p.d.text; }).join('\n\n'), links: links };
  }

  // Giao diện
  var css = document.createElement('div');
  css.innerHTML =
    '<button class="as-fab" type="button" aria-haspopup="dialog" aria-controls="as-panel">' +
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg><span>Hỏi trợ lý</span></button>' +
    '<div class="as-panel" id="as-panel" role="dialog" aria-label="Trợ lý Làng Nghề Số" hidden>' +
    '<div class="as-head"><b>Trợ lý Làng Nghề Số</b><button type="button" class="as-speak" aria-pressed="false" title="Đọc to câu trả lời">Đọc to: tắt</button><button type="button" class="as-close" aria-label="Đóng trợ lý">×</button></div>' +
    '<div class="as-log" aria-live="polite"></div>' +
    '<div class="as-chips"></div>' +
    '<form class="as-form"><button type="button" class="as-mic" aria-label="Hỏi bằng giọng nói" title="Hỏi bằng giọng nói"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3" fill="none" stroke="currentColor" stroke-width="2"/></svg></button>' +
    '<input type="text" name="q" autocomplete="off" placeholder="Nhập câu hỏi về làng nghề..." aria-label="Câu hỏi"><button type="submit" class="as-send">Gửi</button></form>' +
    '<p class="as-note">Trả lời dựa trên nội dung website. Câu hỏi không được gửi đi hay lưu lại.</p></div>';
  document.body.appendChild(css);

  var fab = css.querySelector('.as-fab'), panel = css.querySelector('.as-panel'), log = css.querySelector('.as-log');
  var form = css.querySelector('.as-form'), input = form.q, mic = css.querySelector('.as-mic'), speakBtn = css.querySelector('.as-speak');
  var chips = css.querySelector('.as-chips');
  var speakOn = false, greeted = false;

  function bubble(who, text, links) {
    var b = document.createElement('div'); b.className = 'as-msg ' + who;
    var p = document.createElement('p'); p.textContent = text; b.appendChild(p);
    (links || []).forEach(function (l) {
      var a = document.createElement('a'); a.href = l.href; a.textContent = l.label;
      a.addEventListener('click', function () { if (window.matchMedia('(max-width:600px)').matches) close(); });
      b.appendChild(a);
    });
    log.appendChild(b); log.scrollTop = log.scrollHeight;
  }

  var viVoice = null;
  function pickVoice() {
    if (!('speechSynthesis' in window)) return;
    var vs = speechSynthesis.getVoices();
    viVoice = vs.filter(function (v) { return /^vi/i.test(v.lang); })[0] || null;
  }
  if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  else speakBtn.hidden = true;

  function say(text) {
    if (!speakOn || !('speechSynthesis' in window)) return;
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text.replace(/\n+/g, '. '));
    u.lang = 'vi-VN'; if (viVoice) u.voice = viVoice; u.rate = 1;
    speechSynthesis.speak(u);
  }

  function ask(q) {
    q = (q || '').trim(); if (!q) return;
    bubble('me', q);
    var r = answer(q);
    bubble('bot', r.text, r.links);
    say(r.text);
  }

  function open() {
    panel.hidden = false; fab.setAttribute('aria-expanded', 'true');
    if (!greeted) {
      greeted = true;
      bubble('bot', 'Xin chào! Em là trợ lý của Làng Nghề Số. Anh chị có thể gõ câu hỏi hoặc bấm nút micro để hỏi bằng giọng nói.');
      ['Chợ nón Chuông họp ngày nào?', 'Vạn Phúc có bao nhiêu hộ?', 'Làm sao mua sản phẩm?', 'Liên hệ thế nào?'].forEach(function (c) {
        var b = document.createElement('button'); b.type = 'button'; b.textContent = c;
        b.addEventListener('click', function () { ask(c); }); chips.appendChild(b);
      });
    }
    input.focus();
  }
  function close() { panel.hidden = true; fab.setAttribute('aria-expanded', 'false'); if ('speechSynthesis' in window) speechSynthesis.cancel(); fab.focus(); }

  fab.addEventListener('click', function () { panel.hidden ? open() : close(); });
  css.querySelector('.as-close').addEventListener('click', close);
  document.querySelectorAll('[data-open-assistant]').forEach(function (b) { b.addEventListener('click', open); });
  panel.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  form.addEventListener('submit', function (e) { e.preventDefault(); var q = input.value; input.value = ''; ask(q); });
  speakBtn.addEventListener('click', function () {
    speakOn = !speakOn; speakBtn.setAttribute('aria-pressed', speakOn); speakBtn.textContent = 'Đọc to: ' + (speakOn ? 'bật' : 'tắt');
    if (speakOn && !viVoice) bubble('bot', 'Máy này chưa có giọng đọc tiếng Việt nên có thể đọc chưa chuẩn. Trên điện thoại Android hoặc trình duyệt Chrome, Edge thường đã có sẵn.');
    if (!speakOn && 'speechSynthesis' in window) speechSynthesis.cancel();
  });

  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { mic.addEventListener('click', function () { bubble('bot', 'Trình duyệt này chưa hỗ trợ nhận giọng nói. Anh chị dùng Chrome, Edge hoặc Safari bản mới, hoặc gõ câu hỏi giúp em.'); }); }
  else {
    var rec = null, listening = false;
    mic.addEventListener('click', function () {
      if (listening && rec) { rec.stop(); return; }
      rec = new SR(); rec.lang = 'vi-VN'; rec.interimResults = true; rec.maxAlternatives = 1;
      rec.onstart = function () { listening = true; mic.classList.add('on'); input.placeholder = 'Đang nghe, mời anh chị nói...'; };
      rec.onresult = function (e) {
        var t = ''; for (var i = 0; i < e.results.length; i++) t += e.results[i][0].transcript;
        input.value = t;
        if (e.results[e.results.length - 1].isFinal) { input.value = ''; ask(t); }
      };
      rec.onerror = function (e) {
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') bubble('bot', 'Trình duyệt chưa được phép dùng micro. Anh chị bấm biểu tượng ổ khoá cạnh địa chỉ web để cho phép, rồi thử lại.');
        else if (e.error === 'no-speech') bubble('bot', 'Em chưa nghe thấy gì. Anh chị bấm micro và nói lại giúp em.');
      };
      rec.onend = function () { listening = false; mic.classList.remove('on'); input.placeholder = 'Nhập câu hỏi về làng nghề...'; };
      if ('speechSynthesis' in window) speechSynthesis.cancel();
      rec.start();
    });
  }

  // Nạp kiến thức
  buildFromPage();
  BUILTIN_FAQ.forEach(function (f) { addDoc({ faq: true, text: f.q, k: f.k, a: f.a, link: f.link }); });
  if (location.protocol !== 'file:') {
    fetch('api/public.php?r=faq').then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      (j && j.items || []).forEach(function (f) { addDoc({ faq: true, text: f.q, k: f.keywords || '', a: f.a, link: '' }); });
    }).catch(function () {});
  }
  window.LNSAssistant = { ask: answer };
})();
