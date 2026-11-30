// ─────────────────────────────────────────────────────────────────────────────
//  PANEL VERİ YARDIMCILARI — siparişler, talepler, ürünler (göstermelik veri)
//
//  Sipariş tutarları dosyada SAKLANMAZ; ürün fiyatı × adet + kargo kuralından
//  hesaplanır (750 TL altı 64,90 TL kargo). Böylece fiyatlar değişse de
//  tutarlar hiçbir zaman çelişmez.
// ─────────────────────────────────────────────────────────────────────────────

import urunler from '../../../data/urunler.json';
import siparislerHam from '../../../data/siparisler.json';
import talepler from '../../../data/talepler.json';

export { urunler, talepler };

/** Göstermelik "bugün" — tüm panel verisi bu tarihe göre hazırlandı. */
export const BUGUN = '2026-11-30';

export const KARGO_UCRETI = 64.9;
export const UCRETSIZ_KARGO_ESIGI = 750;
export const DUSUK_STOK = 6;

export const fiyat = (n) => new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(n);
export const tarihSaat = (iso) =>
  new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
export const esc = (s) =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const urunBul = (id) => urunler.find((u) => u.id === id);

export function siparisTutari(s) {
  const ara = s.kalemler.reduce((t, k) => t + (urunBul(k.urun)?.fiyat || 0) * k.adet, 0);
  const kargo = ara >= UCRETSIZ_KARGO_ESIGI ? 0 : KARGO_UCRETI;
  return { ara, kargo, toplam: Math.round((ara + kargo) * 100) / 100 };
}

export const siparisler = siparislerHam
  .map((s) => ({ ...s, ...siparisTutari(s) }))
  .sort((a, b) => b.tarih.localeCompare(a.tarih));

/** CRM sipariş durumları — vitrindeki "Bir siparişin yolculuğu" ile aynı. */
export const DURUMLAR = {
  yeni: { ad: 'Yeni', sinif: 'status-blue' },
  hazirlaniyor: { ad: 'Hazırlanıyor', sinif: 'status-yellow' },
  kargoda: { ad: 'Kargoda', sinif: 'status-purple' },
  teslim: { ad: 'Teslim edildi', sinif: 'status-green' },
  iade: { ad: 'İade / değişim', sinif: 'status-red' }
};
export const durumRozeti = (d) => `<span class="status ${DURUMLAR[d]?.sinif || ''}">${esc(DURUMLAR[d]?.ad || d)}</span>`;

export const TALEP_TURU = { sikayet: 'Şikayet', oneri: 'Öneri', soru: 'Soru' };

export const kisaltma = (ad) => ad.split(' ').map((p) => p[0]).slice(0, 2).join('').toLocaleUpperCase('tr');
