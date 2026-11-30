// ─────────────────────────────────────────────────────────────────────────────
//  VİTRİN — tarayıcı tarafı giriş noktası
//
//  Her vitrin sayfası yalnızca bu dosyayı yükler:
//    <script type="module" src="/src/js/custom/site.js"></script>
//
//  • Şablonun ana paketini (stiller, modal, toast, grafikler) içe aktarır,
//  • vitrin stillerini yükler,
//  • header davranışlarını bağlar: mobil menü, alt menüler, tema, kaydırma.
//
//  Header/footer HTML'i burada ÜRETİLMEZ; Vite eklentisi derleme sırasında
//  sayfaya zaten yerleştirmiştir. Burada yalnızca olaylar bağlanır.
// ─────────────────────────────────────────────────────────────────────────────

import '../../main-v4.js';
import '../../scss/custom/site.scss';
import { sayfaUrl } from './data.js';
import { PANEL } from './admin-config.js';

const DESKTOP = window.matchMedia('(min-width: 1180px)');

function initSiteHeader() {
  const header = document.querySelector('[data-site-header]');
  if (!header || header.dataset.bound) {return;}
  header.dataset.bound = '1';

  const navToggle = header.querySelector('[data-site-nav-toggle]');
  const items = [...header.querySelectorAll('.site-menu__item.has-children')];

  // ── Alt menüler ───────────────────────────────────────────────────────────
  const setSub = (item, open) => {
    item.classList.toggle('is-open', open);
    const btn = item.querySelector('.site-menu__toggle');
    btn.setAttribute('aria-expanded', String(open));
    const name = item.querySelector('.site-menu__link').textContent.trim();
    btn.setAttribute('aria-label', `${name} alt menüsünü ${open ? 'kapat' : 'aç'}`);
  };
  const closeAllSubs = (except) => items.forEach((it) => it !== except && setSub(it, false));

  items.forEach((item) => {
    item.querySelector('.site-menu__toggle').addEventListener('click', () => {
      const open = !item.classList.contains('is-open');
      closeAllSubs(item);
      setSub(item, open);
    });
    // Masaüstünde fare çıkınca tıklamayla açılmış menüyü de kapat.
    item.addEventListener('mouseleave', () => {
      if (DESKTOP.matches) {setSub(item, false);}
    });
  });

  // ── Mobil menü ────────────────────────────────────────────────────────────
  const setNav = (open) => {
    header.classList.toggle('is-nav-open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Menüyü kapat' : 'Menüyü aç');
    document.body.classList.toggle('site-nav-locked', open);
    if (!open) {closeAllSubs();}
  };
  navToggle.addEventListener('click', () => setNav(!header.classList.contains('is-nav-open')));
  DESKTOP.addEventListener('change', () => setNav(false));

  // ── Esc ve dışarı tıklama ─────────────────────────────────────────────────
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') {return;}
    const openItem = items.find((it) => it.classList.contains('is-open'));
    if (openItem) {
      setSub(openItem, false);
      openItem.querySelector('.site-menu__toggle').focus();
    } else if (header.classList.contains('is-nav-open')) {
      setNav(false);
      navToggle.focus();
    }
  });
  document.addEventListener('click', (e) => {
    if (!header.contains(e.target)) {
      closeAllSubs();
      if (header.classList.contains('is-nav-open')) {setNav(false);}
    }
  });

  initTheme(header.querySelector('[data-site-theme]'));

  // ── Kaydırınca header gölgesi ─────────────────────────────────────────────
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 4);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
}

// ── Tema ────────────────────────────────────────────────────────────────────
//  Varsayılan: işletim sisteminin açık/koyu tercihi (canlı takip edilir).
//  Düğme: sistemden FARKLI bir tema seçilirse 'vitrin-tema' olarak saklanır;
//  sistemle aynı temaya dönülürse kayıt silinir → yeniden "otomatik" mod.
//  İlk boyamadaki tema, eklentinin <head>'e eklediği küçük betikle belirlenir.
const THEME_KEY = 'vitrin-tema';
const SYSTEM_DARK = window.matchMedia('(prefers-color-scheme: dark)');

const systemTheme = () => (SYSTEM_DARK.matches ? 'dark' : 'light');
const storedTheme = () => {
  try {
    const t = localStorage.getItem(THEME_KEY);
    return t === 'light' || t === 'dark' ? t : null;
  } catch {
    return null;
  }
};

function applyTheme(theme, button) {
  document.documentElement.setAttribute('data-theme', theme);
  if (button) {
    const auto = storedTheme() === null;
    button.setAttribute(
      'aria-label',
      `${theme === 'dark' ? 'Açık' : 'Koyu'} temaya geç (şu an: ${theme === 'dark' ? 'koyu' : 'açık'}${auto ? ', sistem ayarı' : ''})`
    );
    button.title = button.getAttribute('aria-label');
  }
}

function initTheme(button) {
  applyTheme(storedTheme() || systemTheme(), button);

  button?.addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    try {
      if (next === systemTheme()) {localStorage.removeItem(THEME_KEY);}
      else {localStorage.setItem(THEME_KEY, next);}
    } catch { /* gizli sekme vb. — tema yine de bu sayfada değişir */ }
    applyTheme(next, button);
  });

  // Sistem modu değişince (Windows/macOS ayarı), kullanıcı elle seçmediyse uy.
  SYSTEM_DARK.addEventListener('change', () => {
    if (storedTheme() === null) {applyTheme(systemTheme(), button);}
  });
}

initSiteHeader();

// ── Header'daki "Giriş yap" → oturum açıksa "Panele git" ────────────────────
//  Satıcı paneli girişi göstermeliktir (bkz. admin/oturum.js); oturum işareti
//  tarayıcıda tutulur. Burada yalnızca okunur.
(function girisDugmesi() {
  const a = document.querySelector('[data-site-giris]');
  if (!a) {return;}
  let acik = false;
  try {
    acik = !!(window.sessionStorage.getItem(PANEL.oturumAnahtari) || window.localStorage.getItem(PANEL.oturumAnahtari));
  } catch { /* depolama kapalı — "Giriş yap" kalır */ }
  if (acik) {
    a.href = a.dataset.panelHref;
    a.querySelector('[data-site-giris-metin]').textContent = 'Panele git';
  }
})();

// ── Sayfa bileşenleri ───────────────────────────────────────────────────────
//  Şablonun kuralıyla aynı: bir bileşenin kodu, yalnızca sayfada onun yerleşim
//  noktası varsa yüklenir (sayfa başına gereksiz JS indirilmez).

const slider = document.querySelector('[data-slider]');
if (slider) {import('./components/slider.js').then((m) => m.initSlider(slider));}

const duyuruListeleri = document.querySelectorAll('[data-duyurular]');
if (duyuruListeleri.length) {
  import('./components/duyurular.js').then((m) =>
    duyuruListeleri.forEach((el) => m.initDuyurular(el, { tumuUrl: sayfaUrl('duyurular.html') }))
  );
}

const sayaclar = document.querySelector('[data-sayaclar]');
const grafikler = document.querySelectorAll('[data-grafik]');
if (sayaclar || grafikler.length) {
  import('./components/rakamlar.js').then((m) => {
    m.initSayaclar(sayaclar);
    m.initGrafikler(grafikler);
  });
}

const harita = document.querySelector('[data-harita]');
const iletisimFormu = document.querySelector('[data-iletisim-formu]');
if (harita || iletisimFormu) {
  import('./components/iletisim.js').then((m) => {
    m.initHarita(harita);
    m.initIletisimFormu(iletisimFormu);
  });
}

const urunListeleri = document.querySelectorAll('[data-urunler]');
const urunDetay = document.querySelector('[data-urun-detay]');
if (urunListeleri.length || urunDetay) {
  import('./components/urunler.js').then((m) => {
    urunListeleri.forEach((el) => m.initUrunListesi(el));
    if (urunDetay) {m.initUrunDetay(urunDetay);}
  });
}
