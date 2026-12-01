// ─────────────────────────────────────────────────────────────────────────────
//  SATICI PANELİ — tarayıcı tarafı giriş noktası
//
//  Her panel sayfası yalnızca bunu yükler:
//    <script type="module" src="/src/js/custom/admin.js"></script>
//
//  • Şablonun ana paketini (kabuk davranışları, tablolar, modal, toast, form
//    kontrolleri) olduğu gibi kullanır,
//  • panel stillerini (kurumsal renkler) yükler,
//  • şablonun çalışma zamanında yazdığı İngilizce erişilebilirlik etiketlerini
//    Türkçeye çevirir,
//  • sayfadaki bileşenleri yalnızca gerektiğinde yükler.
// ─────────────────────────────────────────────────────────────────────────────

import '../../main-v4.js';
import '../../scss/custom/admin.scss';

// ── İngilizce etiketlerin Türkçeleştirilmesi ────────────────────────────────
const CEVIRI = {
  'Expand sidebar': 'Menüyü genişlet',
  'Collapse sidebar': 'Menüyü daralt',
  'Open menu': 'Menüyü aç',
  'Close menu': 'Menüyü kapat',
  Close: 'Kapat'
};
const cevir = (el) => {
  const t = el.getAttribute('aria-label');
  if (t && CEVIRI[t]) {el.setAttribute('aria-label', CEVIRI[t]);}
};
document.querySelectorAll('[aria-label]').forEach(cevir);
new MutationObserver((kayitlar) => {
  for (const k of kayitlar) {
    if (k.type === 'attributes') {cevir(k.target);}
    else {k.addedNodes.forEach((n) => n.nodeType === 1 && [n, ...n.querySelectorAll('[aria-label]')].forEach(cevir));}
  }
}).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-label'] });

// ── Sayfa bileşenleri (tembel yükleme) ──────────────────────────────────────
if (document.querySelector('[data-panel-ozet]')) {
  import('./admin/panel.js').then((m) => m.initPanel());
}
if (document.querySelector('[data-siparisler]')) {
  import('./admin/siparisler.js').then((m) => m.initSiparisler());
}
if (document.querySelector('[data-musteriler]')) {
  import('./admin/musteriler.js').then((m) => m.initMusteriler());
}
if (document.querySelector('[data-mesajlar]')) {
  import('./admin/mesajlar.js').then((m) => m.initMesajlar());
}
if (document.querySelector('[data-urun-listesi]')) {
  import('./admin/urun-listesi.js').then((m) => m.initUrunListesi());
}
if (document.querySelector('[data-duyuru-listesi]')) {
  import('./admin/duyuru-listesi.js').then((m) => m.initDuyuruListesi());
}
if (document.querySelector('[data-kargo]')) {
  import('./admin/kargo.js').then((m) => m.initKargo());
}
if (document.querySelector('[data-iade]')) {
  import('./admin/iade.js').then((m) => m.initIade());
}
if (document.querySelector('[data-kampanya]')) {
  import('./admin/kampanya.js').then((m) => m.initKampanya());
}
if (document.querySelector('[data-finans]')) {
  import('./admin/finans.js').then((m) => m.initFinans());
}
if (document.querySelector('[data-raporlar]')) {
  import('./admin/raporlar.js').then((m) => m.initRaporlar());
}
const formlar = document.querySelectorAll('[data-panel-form]');
if (formlar.length) {
  import('./admin/formlar.js').then((m) => formlar.forEach((f) => m.initPanelFormu(f)));
}

// ── Göstermelik giriş / çıkış ──────────────────────────────────────────────
const girisFormu = document.querySelector('[data-giris-formu]');
if (girisFormu) {
  import('./admin/giris.js').then((m) => m.initGiris(girisFormu));
}
const cikis = document.querySelector('[data-cikis]');
if (cikis) {
  cikis.addEventListener('click', async () => {
    const { cikisYap } = await import('./admin/oturum.js');
    cikisYap();
    window.location.href = 'giris.html?cikis=1';
  });
}
