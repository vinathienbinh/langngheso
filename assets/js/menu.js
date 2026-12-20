/* Menu 6 mục có nhóm con: bấm để mở, Esc hoặc bấm ra ngoài để đóng. */
(function () {
  'use strict';
  var nav = document.getElementById('menu');
  if (!nav || !nav.classList.contains('menu6')) return;
  var nuts = nav.querySelectorAll('.nhom-nut');
  function dongHet(tru) { nuts.forEach(function (b) { if (b !== tru) b.setAttribute('aria-expanded', 'false'); }); }
  nuts.forEach(function (b) {
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      var mo = b.getAttribute('aria-expanded') !== 'true';
      dongHet(b);
      b.setAttribute('aria-expanded', mo ? 'true' : 'false');
    });
  });
  nav.addEventListener('click', function (e) { if (e.target.tagName === 'A') dongHet(); });
  document.addEventListener('click', function (e) { if (!nav.contains(e.target)) dongHet(); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var mo = nav.querySelector('.nhom-nut[aria-expanded="true"]');
    dongHet(); if (mo) mo.focus();
  });
})();
