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
import musterilerHam from '../../../data/musteriler.json';
import iadeler from '../../../data/iadeler.json';
import { TALEP_TURLERI as TALEP_TURLERI_AD } from '../talep-eposta.js';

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

// ── Müşteriler ──────────────────────────────────────────────────────────────
//  musteriler.json yalnızca iletişim bilgisini ve listedeki siparişlerden
//  ÖNCEKİ geçmişin özetini tutar; sayılar ve etiketler buradan hesaplanır.
export const YENI_MUSTERI_GUN = 30;
export const SADIK_SIPARIS = 3;
export const ETIKETLER = {
  sadik: { ad: 'Sadık', sinif: 'status-green', aciklama: `${SADIK_SIPARIS} ve üzeri sipariş` },
  yeni: { ad: 'Yeni', sinif: 'status-blue', aciklama: `ilk siparişi son ${YENI_MUSTERI_GUN} günde` },
  sorunlu: { ad: 'Sorunlu', sinif: 'status-red', aciklama: 'iade ya da açık şikayet var' }
};
export const etiketRozeti = (e) => `<span class="status ${ETIKETLER[e].sinif}">${ETIKETLER[e].ad}</span>`;

export const musteriBul = (ad) => musterilerHam.find((m) => m.ad === ad);

export function musteriOzeti(m) {
  const sip = siparisler.filter((s) => s.musteri === m.ad);
  const harcama = m.onceki.harcama + sip.filter((s) => s.durum !== 'iade').reduce((t, s) => t + s.toplam, 0);
  const siparisSayisi = m.onceki.siparis + sip.length;
  const sinir = new Date(BUGUN);
  sinir.setDate(sinir.getDate() - YENI_MUSTERI_GUN);
  const talep = talepler.filter((t) => t.ad === m.ad);
  const etiketler = [];
  if (siparisSayisi >= SADIK_SIPARIS) {etiketler.push('sadik');}
  if (new Date(m.ilkSiparis) >= sinir) {etiketler.push('yeni');}
  if (sip.some((s) => s.durum === 'iade') || talep.some((t) => t.tur === 'sikayet' && t.durum === 'acik')) {etiketler.push('sorunlu');}
  return {
    ...m,
    siparisler: sip,
    siparisSayisi,
    harcama: Math.round(harcama * 100) / 100,
    ortSepet: siparisSayisi ? harcama / siparisSayisi : 0,
    sonSiparis: sip[0]?.tarih || '',
    talepler: talep,
    etiketler
  };
}
export const musteriler = musterilerHam.map(musteriOzeti);

/** Normal akış (iade bu akışın dışında, teslimden sonra açılır). */
export const DURUM_AKISI = ['yeni', 'hazirlaniyor', 'kargoda', 'teslim'];

/** Ödeme yöntemi satış kanalından gelir (veride ayrıca saklanmaz). */
export const ODEME = {
  'Web sitesi': 'Kredi kartı',
  Instagram: 'Havale / EFT',
  Pazaryeri: 'Pazaryeri üzerinden'
};

/** Kurgusal kargo firmaları (gerçek firma adı kullanılmaz). */
export const KARGO_FIRMALARI = ['Anka Kargo', 'Marmara Kargo'];

export const IADE_SEBEPLERI = [
  'Kargoda hasar (kırık ürün)',
  'Yanlış ürün gönderildi',
  'Beden / ölçü uymadı',
  'Ürün beklentiyi karşılamadı',
  'Fikir değişikliği (14 gün içinde)'
];

// Teslim süreleri — vitrindeki "Kargo & Lojistik" sayfasıyla aynı kural.
const MARMARA = ['İstanbul', 'Bursa', 'Sakarya', 'Yalova', 'Tekirdağ', 'Edirne', 'Kırklareli', 'Çanakkale', 'Balıkesir', 'Bilecik'];
export const teslimSuresi = (il) =>
  il === 'Kocaeli' ? 'ertesi iş günü' : MARMARA.includes(il) ? '1–2 iş günü' : '2–3 iş günü';
/** Tahmini teslim için üst sınır (iş günü). */
export const teslimIsGunu = (il) => (il === 'Kocaeli' ? 1 : MARMARA.includes(il) ? 2 : 3);
export const bolge = (il) => (il === 'Kocaeli' ? 'Kocaeli içi' : MARMARA.includes(il) ? 'Marmara' : 'Diğer iller');

/** Kargo firmalarıyla anlaşmalı paket ücreti (bize maliyeti, TL). Kurgusal. */
export const KARGO_MALIYETI = { 'Anka Kargo': 52.5, 'Marmara Kargo': 46 };

/** Tarihe iş günü ekler (hafta sonu atlanır). */
export function isGunuEkle(iso, gun) {
  const d = new Date(iso.slice(0, 10));
  for (let i = 0; i < gun; i++) {
    d.setDate(d.getDate() + 1);
    while (d.getDay() === 0 || d.getDay() === 6) {d.setDate(d.getDate() + 1);}
  }
  return d;
}

export const tarihUzun = (iso) =>
  new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', weekday: 'long', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));

/** Aramada büyük/küçük harf ve Türkçe karakter farkını yok sayar. */
export const sadelestir = (s) => String(s || '').toLocaleLowerCase('tr')
  .replace(/[çğıöşü]/g, (c) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' })[c]);

// Talep türleri vitrindeki form ile tek kaynaktan gelir.
export { TALEP_TURLERI as TALEP_TURU } from '../talep-eposta.js';
export const TALEP_TUR_SINIF = { sikayet: 'status-red', oneri: 'status-green', soru: 'status-blue' };
export const TALEP_DURUMLARI = {
  acik: { ad: 'Açık', sinif: 'status-yellow' },
  yanitlandi: { ad: 'Yanıtlandı', sinif: 'status-blue' },
  kapali: { ad: 'Kapandı', sinif: 'status-green' }
};
export const talepTurRozeti = (t) => `<span class="status ${TALEP_TUR_SINIF[t]}">${esc(TALEP_TURLERI_AD[t] || t)}</span>`;
export const talepDurumRozeti = (d) => `<span class="status ${TALEP_DURUMLARI[d]?.sinif || ''}">${esc(TALEP_DURUMLARI[d]?.ad || d)}</span>`;

export const kisaltma = (ad) => ad.split(' ').map((p) => p[0]).slice(0, 2).join('').toLocaleUpperCase('tr');

// ── Görünüm yardımcıları (şablonun .stat kartı) ─────────────────────────────
export const ikon = {
  siparis: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 4h2l2.4 11.2a2 2 0 002 1.6h8.2a2 2 0 002-1.5L21 8H6"/><circle cx="10" cy="20" r="1.2"/><circle cx="17" cy="20" r="1.2"/></svg>',
  ciro: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M7 4v16M7 9l10-4M7 14l10-4M5 20h14"/></svg>',
  kargo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/></svg>',
  acik: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  sepet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M5 8h14l-1.5 11a2 2 0 01-2 1.7h-7a2 2 0 01-2-1.7z"/><path d="M9 8V6a3 3 0 016 0v2"/></svg>',
  kisi: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0113 0M16 4.5a3.5 3.5 0 010 7M18 14a6 6 0 013.5 6"/></svg>',
  kalp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0112 7.3a4.3 4.3 0 017.5 2.5C19.5 15.4 12 20 12 20z"/></svg>',
  mesaj: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/></svg>',
  stok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 3l9 16H3z"/><path d="M12 10v4M12 17h.01"/></svg>'
};

export function statKart({ etiket, deger, alt, ikonAd, renk, uyari }) {
  return `
    <div class="card">
      <div class="stat">
        <div class="stat-icon ${renk}">${ikon[ikonAd]}</div>
        <div class="stat-content">
          <div class="stat-label">${esc(etiket)}</div>
          <div class="stat-value-row"><span class="stat-value">${deger}</span>${uyari ? `<span class="status status-red">${esc(uyari)}</span>` : ''}</div>
          <div class="stat-subtext">${alt}</div>
        </div>
      </div>
    </div>`;
}

/** Bir siparişin iade/değişim kaydı (iadeler.json). */
export const iadeKaydi = (siparisNo) => iadeler.find((x) => x.siparis === siparisNo) || null;
