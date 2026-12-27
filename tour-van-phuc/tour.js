{
const $ = id => document.getElementById(id);
const VE = {
  loa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9a4 4 0 0 1 0 6"/></svg>',
  dung: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7h10v10H7z"/></svg>',
  duong: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/></svg>',
  nhac: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/></svg>',
  man: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>',
  nha: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11c4-1 6-3 9-6 3 3 5 5 9 6M6 11v8h12v-8M10 19v-5h4v5"/></svg>',
  toi: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
};
let tieng = (navigator.language || 'vi').startsWith('vi') ? 0 : 1;
let dang = null, khung = null, daMo = false, diemBam = null;
const T = cap => cap[tieng];
const tim = ma => DIEM.find(d => d.ma === ma);
const lienKet = ma => { const [ten, url] = NGUON[ma]; return `<a href="${url}" target="_blank" rel="noopener">${ten}</a>`; };
const dongNguon = ds => ds.length ? T(CHU.nguon) + ds.map(lienKet).join('; ') : '';

/* ---------- Điểm bấm trong ảnh ---------- */
function veDiem(hop, d) {
  hop.classList.add('diem');
  if (d.di) hop.classList.add('di');
  if (d.lui) hop.classList.add('lui');
  hop.tabIndex = 0;
  hop.setAttribute('role', 'button');
  hop.innerHTML = `<i>${d.di ? VE.toi : ''}</i><span></span>`;
  hop.lastChild.textContent = T(d.ten);
  hop.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); bamDiem(d, hop); } });
}
function bamDiem(d, hop) {
  if (d.di) return den(d.di);
  diemBam = hop;
  $('ct-ten').textContent = T(d.ten);
  $('ct-loi').textContent = T(d.loi);
  $('ct-nguon').innerHTML = dongNguon(d.nguon);
  $('chi-tiet').classList.toggle('khong-anh', !d.anh);
  if (d.anh) $('ct-anh').src = `anh/${d.anh}.jpg`;
  $('chi-tiet').hidden = false;
  $('dong').focus({ preventScroll: true });
}
function dongChiTiet() {
  if ($('chi-tiet').hidden) return;
  $('chi-tiet').hidden = true;
  if (diemBam && diemBam.isConnected) diemBam.focus({ preventScroll: true });
}

/* ---------- Khung nhìn ---------- */
// Góc nhìn rộng nhất mà không lộ mép ảnh, tuỳ khung màn hình.
function gocToiDa(d) {
  const o = $('canh'), rad = Math.PI / 180, doc = Math.min(d.vaov * .95, 100) / 2 * rad;
  return Math.min(2 * Math.atan(Math.tan(doc) * o.clientWidth / o.clientHeight) / rad, d.haov * .84, 95);
}
function canh(d) {
  const goc = gocToiDa(d), tron = d.haov >= 360;
  return {
    hfov: goc, maxHfov: goc, minHfov: Math.min(25, goc),
    minPitch: d.vOffset - d.vaov / 2, maxPitch: d.vOffset + d.vaov / 2,
    ...(tron ? {} : { minYaw: -d.haov / 2 + 4, maxYaw: d.haov / 2 - 4 }),
    type: 'equirectangular', panorama: `anh/${d.ma}.jpg`, ignoreGPanoXMP: true,
    haov: d.haov, vaov: d.vaov, vOffset: d.vOffset, yaw: d.yaw, pitch: d.pitch,
    hotSpots: d.bam.map(b => ({
      yaw: (b.x - .5) * d.haov, pitch: d.vOffset + (.5 - b.y) * d.vaov, type: 'info',
      cssClass: 'tour', createTooltipFunc: veDiem, createTooltipArgs: b,
      clickHandlerFunc: e => bamDiem(b, e.currentTarget)
    }))
  };
}
let co = '';
function moKhung(ma) {
  const cu = khung && khung.getScene() === ma ? [khung.getPitch(), khung.getYaw()] : null;
  co = $('canh').clientWidth + 'x' + $('canh').clientHeight;
  if (khung) khung.destroy();
  const giam = matchMedia('(prefers-reduced-motion:reduce)').matches;
  khung = pannellum.viewer('canh', {
    default: { firstScene: ma, sceneFadeDuration: giam ? 0 : 700, autoLoad: true, showControls: false,
      backgroundColor: [.12, .23, .45], mouseZoom: 'fullscreenonly', keyboardZoom: true,
      strings: { loadingLabel: '', fileAccessError: T(CHU.loi), genericWebGLError: T(CHU.loi) } },
    scenes: Object.fromEntries(DIEM.filter(d => !d.trong).map(d => [d.ma, canh(d)]))
  });
  if (cu) khung.on('load', () => { if (cu.length) khung.lookAt(...cu.splice(0), undefined, false); });
}

/* ---------- Đi tới một điểm ---------- */
function den(ma) {
  const d = tim(ma) || DIEM[0];
  im();
  dongChiTiet();
  $('cho-anh').hidden = !d.trong;
  $('gan').hidden = $('xa').hidden = !!d.trong;
  if (!d.trong) {
    if (!khung) moKhung(d.ma);
    else if (khung.getScene() !== d.ma) khung.loadScene(d.ma);
  }
  dang = d;
  veChu();
  $('bai').scrollTop = 0;
  if (location.hash.slice(1) !== d.ma && daMo) history.replaceState(null, '', '#' + d.ma);
}
const GM = 'https://www.google.com/maps/';
function duongDi(d) {
  const nut = (url, chu, phu) => `<a ${phu ? 'class="phu"' : ''} href="${url}" target="_blank" rel="noopener">${VE.duong}${T(chu)}</a>`;
  let s = d.toaDo ? nut(`${GM}dir/?api=1&destination=${d.toaDo}`, CHU.duong, 1)
                  : nut(`${GM}search/?api=1&query=${encodeURIComponent(d.tim)}`, CHU.timDuong, 1);
  if (d.phoGoogle) s += nut(`${GM}@?api=1&map_action=pano&viewpoint=${d.phoGoogle}`, CHU.pho, 1);
  if (d.trong) s += nut(`${GM}dir/?api=1&origin=${DIEM[0].toaDo}&destination=${d.toaDo}&travelmode=walking`, CHU.diBo, 1);
  return s;
}
function veChu() {
  const d = dang, i = DIEM.indexOf(d), cuoi = i === DIEM.length - 1;
  document.documentElement.lang = tieng ? 'en' : 'vi';
  $('doi-tieng').textContent = tieng ? 'Tiếng Việt' : 'English';
  $('bia-ten').textContent = T(CHU.biaTen);
  $('bia-loi').textContent = T(CHU.biaLoi);
  $('bat-dau').textContent = T(CHU.batDau);
  for (const [id, chu] of [['nhac', 'nhac'], ['gan', 'gan'], ['xa', 'xa'], ['toan-man', 'man'], ['dong', 'dong']]) { $(id).setAttribute('aria-label', T(CHU[chu])); $(id).title = T(CHU[chu]); }
  $('tuyen').setAttribute('aria-label', T(CHU.tuyen));
  $('tuyen').innerHTML = DIEM.map(x => `<button type="button" data-ma="${x.ma}" ${x === d ? 'aria-current="step"' : ''}><b ${x.trong ? '' : `style="background-image:url(anh/nho-${x.ma}.jpg)"`}>${x.trong ? VE.nha : ''}</b>${T(x.ten)}</button>`).join('');
  const chon = $('tuyen').querySelector('[aria-current]');
  $('tuyen').scrollLeft = chon.offsetLeft - ($('tuyen').clientWidth - chon.offsetWidth) / 2;
  if (d.trong) $('cho-anh').innerHTML = `<h2>${T(d.choAnh)}</h2><p>${T(d.choAnhLoi)}</p>`;
  $('bai').innerHTML = `<h2>${T(d.ten)}</h2><p>${T(d.loi)}</p>
    ${d.moc ? `<ul class="moc">${d.moc.map(m => `<li><b>${T(m[0])}</b><span>${T(m[1])}</span></li>`).join('')}</ul>` : ''}
    <div class="viec"><button type="button" id="nghe"></button><button type="button" id="tiep" data-ma="${DIEM[cuoi ? 0 : i + 1].ma}">${VE.toi}${T(cuoi ? CHU.lai : CHU.tiep)}</button></div>
    <div class="viec">${duongDi(d)}</div>
    <p class="nguon">${dongNguon(d.nguon)}${d.anh ? '<br>' + T(d.anh) : ''}</p>
    <p class="mau">${T(CHU.mau)}</p>`;
  veNghe();
}

/* ---------- Thuyết minh bằng giọng đọc của máy ---------- */
const doc = window.speechSynthesis;
let dangDoc = null;
const giong = () => doc ? doc.getVoices().find(v => v.lang.toLowerCase().startsWith(tieng ? 'en' : 'vi')) : null;
function veNghe() {
  const n = $('nghe');
  if (!n) return;
  n.hidden = !giong();
  n.innerHTML = dangDoc ? VE.dung + T(CHU.dung) : VE.loa + T(CHU.nghe);
}
function im() { dangDoc = null; if (doc) doc.cancel(); $('tieng-nhac').volume = .5; veNghe(); }
function nghe() {
  if (dangDoc) return im();
  const u = new SpeechSynthesisUtterance(T(dang.loi));
  u.voice = giong(); u.lang = u.voice.lang; u.rate = .95;
  u.onend = u.onerror = () => { if (dangDoc === u) im(); };
  doc.cancel(); dangDoc = u; doc.speak(u);
  $('tieng-nhac').volume = .15;
  veNghe();
}
if (doc) doc.addEventListener?.('voiceschanged', veNghe);

/* ---------- Nút ---------- */
$('nhac').innerHTML = VE.nhac;
$('toan-man').innerHTML = VE.man;
$('nhac').addEventListener('click', async () => {
  const a = $('tieng-nhac');
  a.volume = dangDoc ? .15 : .5;
  if (a.paused) { try { await a.play(); } catch { /* trình duyệt chặn phát nhạc */ } } else a.pause();
  $('nhac').setAttribute('aria-pressed', String(!a.paused));
});
$('gan').addEventListener('click', () => khung?.setHfov(khung.getHfov() - 12));
$('xa').addEventListener('click', () => khung?.setHfov(khung.getHfov() + 12));
const vung = document.querySelector('.nhin');
if (!document.fullscreenEnabled) $('toan-man').hidden = true;
$('toan-man').addEventListener('click', () => (document.fullscreenElement ? document.exitFullscreen() : vung.requestFullscreen()).catch(() => {}));
let cho = 0;
const theoKhung = new ResizeObserver(() => { clearTimeout(cho); cho = setTimeout(() => { if (khung && dang && !dang.trong && co !== $('canh').clientWidth + 'x' + $('canh').clientHeight) moKhung(dang.ma); }, 250); });
theoKhung.observe($('canh'));
$('dong').addEventListener('click', dongChiTiet);
document.addEventListener('keydown', e => { if (e.key === 'Escape') dongChiTiet(); });
$('bat-dau').addEventListener('click', () => { daMo = true; $('bia').hidden = true; $('canh').focus({ preventScroll: true }); });
$('doi-tieng').addEventListener('click', () => {
  im(); dongChiTiet(); tieng = 1 - tieng; veChu();
  const o = dang.trong ? null : dang.ma;
  if (o) moKhung(o); else { khung?.destroy(); khung = null; }
});
document.addEventListener('click', e => {
  const n = e.target.closest('#tuyen button,#tiep,#nghe');
  if (!n) return;
  if (n.id === 'nghe') return nghe();
  daMo = true; $('bia').hidden = true;
  den(n.dataset.ma);
  if (n.id === 'tiep' && innerWidth < 900) scrollTo({ top: 0 });
});
const theoHash = () => { const d = tim(location.hash.slice(1)); if (d && d !== dang) { daMo = true; $('bia').hidden = true; den(d.ma); } };
addEventListener('hashchange', theoHash);
const dau = tim(location.hash.slice(1));
if (dau) { daMo = true; $('bia').hidden = true; }
den((dau || DIEM[0]).ma);
}
