// ─────────────────────────────────────────────────────────────────────────────
//  VERİ KATMANI — göstermelik (mock) veriye tek erişim noktası
//
//  Veriler src/data/*.json dosyalarındadır ve derleme sırasında pakete
//  gömülür (sunucuya istek atılmaz). Admin panelindeki formlar ileride bu
//  dosyaların alanlarını "besleyen" arayüz olarak tasarlanacak.
// ─────────────────────────────────────────────────────────────────────────────

import urunlerHam from '../../data/urunler.json';
import duyurularHam from '../../data/duyurular.json';
import { SITE, MENU } from './site-config.js';

// ── Biçimlendirme ───────────────────────────────────────────────────────────
const fiyatFmt = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' });
const tarihFmt = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
const kisaTarihFmt = new Intl.DateTimeFormat('tr-TR', { day: '2-digit', month: 'short' });

export const fiyat = (n) => fiyatFmt.format(n);
// "2026-11-20" → yerel saat diliminde kaymasın diye öğle saatiyle oluştur.
const tarihNesnesi = (iso) => new Date(`${iso}T12:00:00`);
export const tarih = (iso) => tarihFmt.format(tarihNesnesi(iso));
export const kisaTarih = (iso) => kisaTarihFmt.format(tarihNesnesi(iso));

/** HTML'e yazılacak her metin buradan geçer ({{marka}} → marka adı). */
export const esc = (s) =>
  String(s ?? '')
    .replaceAll('{{marka}}', SITE.brand)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** public/images altındaki görselin, alt yolda yayında da çalışan adresi. */
export const gorselUrl = (src) => `${import.meta.env.BASE_URL}images/${src}`;

/**
 * Vitrin kökünden (vitrin/) göreli bir sayfa adresini, bulunduğumuz sayfaya
 * göre çözer. Ör. alt klasördeki bir sayfadan 'urun-detay.html' → '../urun-detay.html'.
 */
export function sayfaUrl(yol) {
  const p = location.pathname;
  const i = p.indexOf('/vitrin/');
  const derinlik = i === -1 ? 0 : p.slice(i + 8).split('/').length - 1;
  return '../'.repeat(derinlik) + yol;
}

// ── Ürünler ─────────────────────────────────────────────────────────────────
export const urunler = urunlerHam;
export const urunBul = (id) => urunler.find((u) => u.id === id) || null;
export const urunUrl = (u) => sayfaUrl(`urun-detay.html?id=${encodeURIComponent(u.id)}`);
export const sliderUrunleri = () => urunler.filter((u) => u.slider);
export const oneCikanlar = () => urunler.filter((u) => u.oneCikan);
export const kategoriUrunleri = (k) => urunler.filter((u) => u.kategori === k);

const kategoriMenusu = MENU.find((m) => m.key === 'urunlerimiz')?.children || [];
export const kategoriAdi = (k) => kategoriMenusu.find((c) => c.key === k)?.text || k;
export const kategoriUrl = (k) => {
  const c = kategoriMenusu.find((x) => x.key === k);
  return c ? sayfaUrl(c.href) : sayfaUrl('urunlerimiz/index.html');
};

export const indirimYuzdesi = (u) =>
  u.eskiFiyat && u.eskiFiyat > u.fiyat ? Math.round((1 - u.fiyat / u.eskiFiyat) * 100) : 0;

// ── Duyurular ───────────────────────────────────────────────────────────────
//  İster: duyurular "en yeniden en eskiye" sıralanmalı. JSON dosyasındaki
//  sıra bilerek karışıktır; sıralama her zaman burada yapılır.
export const duyurular = [...duyurularHam].sort((a, b) => b.tarih.localeCompare(a.tarih));
export const duyuruBul = (id) => duyurular.find((d) => d.id === id) || null;

export const DUYURU_TURLERI = {
  duyuru: 'Duyuru',
  kampanya: 'Kampanya',
  firsat: 'Fırsat',
  'yeni-urun': 'Yeni Ürün',
  etkinlik: 'Etkinlik'
};
export const turAdi = (t) => DUYURU_TURLERI[t] || t;
