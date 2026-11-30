// ─────────────────────────────────────────────────────────────────────────────
//  VİTRİN — header / sayfa başlığı / footer üreticileri
//
//  Saf fonksiyonlar: girdi alır, HTML metni döndürür. DOM'a dokunmaz.
//  Vite eklentisi (vite-site-plugin.js) bunları derleme sırasında çağırıp
//  çıktıyı her sayfaya yerleştirir; böylece header/footer tek kaynaktan gelir
//  ve sayfa ilk boyandığında hazır olur (JS kapalıyken bile görünür).
//
//  `rel`: sayfadan vitrin/ köküne giden göreli önek ('' ya da '../').
// ─────────────────────────────────────────────────────────────────────────────

import { SITE, MENU, EXTRA_PAGES } from './site-config.js';

const esc = (s) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

// Basit, çizgi tabanlı ikonlar (currentColor ile temaya uyar).
const svg = (body, size = 18) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;

export const ICONS = {
  chevron: svg('<path d="m6 9 6 6 6-6"/>', 14),
  menu: svg('<path d="M4 6h16M4 12h16M4 18h16"/>', 22),
  close: svg('<path d="M6 6l12 12M18 6 6 18"/>', 22),
  sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
  moon: svg('<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>'),
  pin: svg('<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>', 16),
  phone: svg('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>', 16),
  mail: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>', 16),
  clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', 16),
  instagram: svg('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8" fill="currentColor"/>'),
  facebook: svg('<path d="M15 3h-2.5A4.5 4.5 0 0 0 8 7.5V10H5.5v4H8v7h4v-7h3l.5-4H12V7.5c0-.6.4-1 1-1h2z"/>'),
  x: svg('<path d="M4 4l16 16M20 4 4 20"/>'),
  youtube: svg('<rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="m10 9.5 5 2.5-5 2.5z" fill="currentColor"/>'),
  user: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>', 16)
};

// ── Yardımcılar ──────────────────────────────────────────────────────────────

/** key → { item, parent } araması (menü + menü dışı sayfalar). */
function findPage(key) {
  for (const item of MENU) {
    if (item.key === key) {return { item, parent: null };}
    for (const child of item.children || []) {
      if (child.key === key) {return { item: child, parent: item };}
    }
  }
  const extra = EXTRA_PAGES[key];
  if (extra) {
    const parent = MENU.find((m) => m.key === extra.parent) || null;
    return { item: { key, text: extra.text }, parent };
  }
  return null;
}

/** Üst menü öğesi, aktif sayfayı (kendisi ya da bir alt sayfası) içeriyor mu? */
function isActiveBranch(item, activeKey) {
  if (item.key === activeKey) {return true;}
  if ((item.children || []).some((c) => c.key === activeKey)) {return true;}
  return EXTRA_PAGES[activeKey]?.parent === item.key;
}

// ── Header ───────────────────────────────────────────────────────────────────

export function renderHeader({ activeKey = '', rel = '' } = {}) {
  const items = MENU.map((item) => {
    const active = isActiveBranch(item, activeKey);
    const current = item.key === activeKey ? ' aria-current="page"' : '';
    const linkCls = `site-menu__link${active ? ' is-active' : ''}`;

    if (!item.children) {
      return `<li class="site-menu__item"><a class="${linkCls}" href="${rel}${item.href}"${current}>${esc(item.text)}</a></li>`;
    }

    const subId = `submenu-${item.key}`;
    const children = item.children
      .map((c) => {
        const cCurrent = c.key === activeKey ? ' aria-current="page"' : '';
        return `<li><a class="site-submenu__link${c.key === activeKey ? ' is-active' : ''}" href="${rel}${c.href}"${cCurrent}><span class="site-submenu__title">${esc(c.text)}</span>${c.desc ? `<span class="site-submenu__desc">${esc(c.desc)}</span>` : ''}</a></li>`;
      })
      .join('');

    return `<li class="site-menu__item has-children">
      <a class="${linkCls}" href="${rel}${item.href}"${current}>${esc(item.text)}</a>
      <button type="button" class="site-menu__toggle" aria-expanded="false" aria-controls="${subId}" aria-label="${esc(item.text)} alt menüsünü aç">${ICONS.chevron}</button>
      <ul class="site-submenu" id="${subId}">${children}</ul>
    </li>`;
  }).join('\n');

  return `<a class="skip-link" href="#icerik">İçeriğe geç</a>
<header class="site-header" data-site-header>
  <div class="site-header__inner">
    <a class="site-brand" href="${rel}index.html" aria-label="${esc(SITE.brand)} — ana sayfa">
      <span class="site-brand__mark" aria-hidden="true">${esc(SITE.brandShort)}</span>
      <span class="site-brand__name">${esc(SITE.brand)}</span>
    </a>
    <nav class="site-nav" id="site-nav" aria-label="Ana menü">
      <ul class="site-menu">
${items}
      </ul>
    </nav>
    <div class="site-header__actions">
      <a class="site-giris" href="${rel}../admin/giris.html" data-site-giris data-panel-href="${rel}../admin/index.html">
        ${ICONS.user}<span data-site-giris-metin>Giriş yap</span>
      </a>
      <button type="button" class="site-icon-btn" data-site-theme aria-label="Koyu / açık tema">
        <span class="icon-sun">${ICONS.sun}</span><span class="icon-moon">${ICONS.moon}</span>
      </button>
      <button type="button" class="site-icon-btn site-nav-toggle" data-site-nav-toggle aria-controls="site-nav" aria-expanded="false" aria-label="Menüyü aç">
        <span class="icon-open">${ICONS.menu}</span><span class="icon-close">${ICONS.close}</span>
      </button>
    </div>
  </div>
</header>`;
}

// ── Sayfa başlığı + breadcrumb (ana sayfa hariç tüm sayfalar) ───────────────

export function renderPageHero({ activeKey = '', rel = '', title = '', lead = '' } = {}) {
  const found = findPage(activeKey);
  const heading = title || found?.item.text || '';

  const crumbs = [`<li><a href="${rel}index.html">Ana Sayfa</a></li>`];
  if (found?.parent) {
    crumbs.push(`<li><a href="${rel}${found.parent.href}">${esc(found.parent.text)}</a></li>`);
  }
  crumbs.push(`<li><span aria-current="page">${esc(found?.item.text || heading)}</span></li>`);

  return `<section class="page-hero">
  <div class="site-container">
    <nav class="breadcrumb" aria-label="Sayfa yolu"><ol>${crumbs.join('')}</ol></nav>
    <h1 class="page-hero__title">${esc(heading)}</h1>
    ${lead ? `<p class="page-hero__lead">${esc(lead)}</p>` : ''}
  </div>
</section>`;
}

// ── Footer ───────────────────────────────────────────────────────────────────

export function renderFooter({ rel = '' } = {}) {
  const { contact, social, designer } = SITE;
  const link = (key) => {
    const p = findPage(key);
    return p ? `<li><a href="${rel}${p.item.href}">${esc(p.item.text)}</a></li>` : '';
  };
  const products = MENU.find((m) => m.key === 'urunlerimiz');

  const socials = social
    .map((s) => `<li><a href="${s.href}" target="_blank" rel="noopener noreferrer" aria-label="${esc(s.label)} (yeni sekmede açılır)">${ICONS[s.key] || ''}<span>${esc(s.handle)}</span></a></li>`)
    .join('');

  const year = new Date().getFullYear();

  return `<footer class="site-footer">
  <div class="site-container site-footer__grid">
    <section class="site-footer__about" aria-labelledby="f-about">
      <a class="site-brand" href="${rel}index.html">
        <span class="site-brand__mark" aria-hidden="true">${esc(SITE.brandShort)}</span>
        <span class="site-brand__name" id="f-about">${esc(SITE.brand)}</span>
      </a>
      <p>${esc(SITE.intro)}</p>
      <ul class="site-footer__social" aria-label="Sosyal medya">${socials}</ul>
    </section>

    <nav aria-labelledby="f-kurumsal">
      <h2 class="site-footer__title" id="f-kurumsal">Kurumsal</h2>
      <ul class="site-footer__links">
        ${link('hakkimizda')}${link('misyon-vizyon')}${link('birimlerimiz')}${link('duyurular')}${link('rakamlarla')}
      </ul>
    </nav>

    <nav aria-labelledby="f-urunler">
      <h2 class="site-footer__title" id="f-urunler">Ürünlerimiz</h2>
      <ul class="site-footer__links">
        ${(products?.children || []).map((c) => link(c.key)).join('')}${link('urunlerimiz').replace('Ürünlerimiz', 'Tüm Ürünler')}
      </ul>
    </nav>

    <section aria-labelledby="f-iletisim">
      <h2 class="site-footer__title" id="f-iletisim">İletişim</h2>
      <address class="site-footer__contact">
        <p>${ICONS.pin}<span>${esc(contact.address)}</span></p>
        <p>${ICONS.phone}<a href="${contact.phoneHref}">${esc(contact.phone)}</a></p>
        <p>${ICONS.mail}<a href="mailto:${contact.email}">${esc(contact.email)}</a></p>
        <p>${ICONS.clock}<span>${esc(contact.hours)}</span></p>
      </address>
    </section>
  </div>

  <div class="site-footer__bottom">
    <div class="site-container site-footer__bottom-inner">
      <p>© ${year} ${esc(SITE.brand)}. Tüm hakları saklıdır.</p>
      <p class="site-footer__designer">${ICONS.user}<span>Web tasarım: <strong>${esc(designer.name)}</strong> (${esc(designer.studentNo)}) · ${esc(designer.school)} · ${esc(designer.course)}</span></p>
    </div>
  </div>
</footer>`;
}
