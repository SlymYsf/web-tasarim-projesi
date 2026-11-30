// ─────────────────────────────────────────────────────────────────────────────
//  SATICI PANELİ — kabuk (kenar menü, üst bar, alt bilgi) üreticisi
//
//  Şablonun src/v4/shell-render.js dosyası DEĞİŞTİRİLMEDİ. O dosya İngilizce
//  ve sabit bir menü (şablonun 58 demo sayfası, "Gentelella" markası, şablon
//  yazarının adı) üretiyor. Buradaki fonksiyonlar şablonla BİREBİR AYNI HTML
//  iskeletini ve CSS sınıflarını üretir — yalnızca içerik bizimdir. Böylece:
//    • şablonun stilleri (sidebar, topbar, nav-tree, …) aynen uygulanır,
//    • şablonun çalışma zamanı kodu (src/v4/shell.js → mountShell) hazır
//      .sidebar'ı görüp yeniden çizmez; açılır menü, mobil çekmece, daraltılmış
//      menü ve tema düğmesi davranışlarını kendisi bağlar.
//  İkonlar şablonun kendi ikon setinden (ICONS) alınır.
// ─────────────────────────────────────────────────────────────────────────────

import { ICONS } from '../../v4/shell-render.js';
import { ADMIN_NAV, PANEL } from './admin-config.js';
import { SITE } from './site-config.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const CHEVRON = '<svg class="nav-chev" width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M6 4l4 4-4 4"/></svg>';
const rozet = (b) => (b ? `<span class="badge ${b.cls}">${esc(b.text)}</span>` : '');

function navOgesi(item, aktif) {
  if (item.children) {
    const cocukAktif = item.children.some((c) => c.key === aktif);
    const alt = item.children
      .map((c) => {
        const a = c.key === aktif;
        return `<a class="nav-sublink${a ? ' active' : ''}" href="${c.href}"${a ? ' aria-current="page"' : ''}>${esc(c.text)}${rozet(c.badge)}</a>`;
      })
      .join('');
    return `
      <div class="nav-tree${cocukAktif ? ' open has-active' : ''}">
        <button type="button" class="nav-link nav-toggle" aria-expanded="${cocukAktif}">
          ${ICONS[item.icon] || ''}
          <span class="nav-text">${esc(item.text)}</span>
          ${rozet(item.badge)}
          ${CHEVRON}
        </button>
        <div class="nav-sub"><div class="nav-sub-inner">${alt}</div></div>
      </div>`;
  }
  const a = item.key === aktif;
  return `
      <a class="nav-link${a ? ' active' : ''}" href="${item.href}"${a ? ' aria-current="page"' : ''}>
        ${ICONS[item.icon] || ''}
        <span class="nav-text">${esc(item.text)}</span>
        ${rozet(item.badge)}
      </a>`;
}

/** key → { text, href, ust } (sayfa yolu için) */
export function adminSayfaBul(key) {
  for (const g of ADMIN_NAV) {
    for (const it of g.items) {
      if (it.key === key) {return { text: it.text, href: it.href, ust: null };}
      for (const c of it.children || []) {
        if (c.key === key) {return { text: c.text, href: c.href, ust: { text: it.text, href: it.children[0].href } };}
      }
    }
  }
  return null;
}

export function adminKenarMenu(aktif) {
  const gruplar = ADMIN_NAV.map((g) => `
    <div class="nav-group">
      <div class="nav-label">${esc(g.label)}</div>
      ${g.items.map((it) => navOgesi(it, aktif)).join('')}
    </div>`).join('');

  return `
    <aside class="sidebar" id="sidebar" aria-label="Panel menüsü">
      <a class="sidebar-brand" href="index.html" style="text-decoration:none">
        <div class="brand-icon">${esc(SITE.brandShort)}</div>
        <div class="brand-name">${esc(SITE.brand)} <small>Panel</small></div>
      </a>
      <nav class="sidebar-nav" aria-label="Panel bölümleri">${gruplar}</nav>
      <div class="sidebar-footer">
        <div class="sidebar-user">
          <div class="avatar" aria-hidden="true">${esc(PANEL.kullanici.bas)}<span class="online"></span></div>
          <div class="sidebar-user-info">
            <div class="name">${esc(PANEL.kullanici.ad)}</div>
            <div class="role">${esc(PANEL.kullanici.rol)}</div>
          </div>
        </div>
      </div>
    </aside>`;
}

export function adminUstBar(aktif, sonHalka) {
  const s = adminSayfaBul(aktif);
  const halkalar = [{ text: 'Panel', href: 'index.html' }];
  if (s?.ust) {halkalar.push({ text: s.ust.text, href: s.ust.href });}
  if (s && aktif !== 'panel') {halkalar.push({ text: s.text, href: s.href });}
  if (sonHalka) {halkalar.push({ text: sonHalka });}

  const yol = halkalar.map((h, i, arr) => {
    const sep = i ? '<span class="sep" aria-hidden="true">›</span>' : '';
    const son = i === arr.length - 1;
    return sep + (son || !h.href
      ? `<span${son ? ' class="current" aria-current="page"' : ''}>${esc(h.text)}</span>`
      : `<a href="${h.href}">${esc(h.text)}</a>`);
  }).join('');

  return `
    <header class="topbar">
      <div class="topbar-left">
        <button class="sidebar-toggle" type="button" aria-label="Menüyü aç" aria-controls="sidebar" aria-expanded="false">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
        </button>
        <nav class="breadcrumb" aria-label="Sayfa yolu">${yol}</nav>
      </div>
      <div class="topbar-right">
        <a class="tb-btn tb-docs" href="${PANEL.vitrinHref}" target="_blank" rel="noopener" title="Vitrini yeni sekmede aç">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 9l1.5-5h15L21 9M3 9h18v11H3zM9 20v-6h6v6"/></svg>
          <span>Vitrini görüntüle</span><span class="sr-only">(yeni sekmede açılır)</span>
        </a>
        <button class="tb-btn theme-toggle" type="button" title="Açık / koyu tema" aria-label="Açık / koyu tema" aria-pressed="false">
          <svg class="theme-icon-light" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>
          <svg class="theme-icon-dark" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
        </button>
        <button class="tb-btn tb-docs tb-cikis" type="button" data-cikis aria-label="Çıkış yap" title="Oturumu kapat (göstermelik giriş)">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M15 4h3a2 2 0 012 2v12a2 2 0 01-2 2h-3M10 17l5-5-5-5M15 12H3"/></svg>
          <span>Çıkış yap</span>
        </button>
      </div>
    </header>`;
}

export function adminAltBilgi() {
  return `
    <footer class="footer">
      <span>${esc(SITE.brand)} · ${esc(PANEL.ad)} — göstermelik veri, sunucuya bağlı değildir</span>
      <span>Şablon: Gentelella v4 (MIT) · Tasarım: ${esc(SITE.designer.name)}</span>
    </footer>`;
}
