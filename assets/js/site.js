(function () {
  var btn = document.querySelector('.menu-btn'), nav = document.getElementById('menu');
  if (btn && nav) {
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') { nav.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); }
    });
  }
  // Tin mới do quản trị viên đăng
  var box = document.getElementById('news-list');
  if (!box || location.protocol === 'file:') return;
  fetch('api/public.php?r=news').then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
    if (!j || !j.items || !j.items.length) return;
    j.items.slice(0, 6).forEach(function (n) {
      var a = document.createElement('article');
      var t = document.createElement('time'); t.textContent = n.date.split('-').reverse().join('/'); t.dateTime = n.date;
      var h = document.createElement('h3'); h.textContent = n.title;
      var p = document.createElement('p'); p.textContent = n.body;
      a.append(t, h, p);
      if (n.source) {
        var s = document.createElement('p'); s.className = 'src';
        s.append('Nguồn: ');
        if (n.source_url && /^https:\/\//i.test(n.source_url)) {
          var l = document.createElement('a'); l.href = n.source_url; l.textContent = n.source; l.rel = 'noopener'; s.append(l);
        } else s.append(n.source);
        a.append(s);
      }
      box.append(a);
    });
    document.getElementById('tin-moi').hidden = false;
  }).catch(function () {});
})();
