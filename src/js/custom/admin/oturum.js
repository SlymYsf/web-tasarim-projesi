// ─────────────────────────────────────────────────────────────────────────────
//  PANEL OTURUMU — GÖSTERMELİK
//
//  Proje sunucu kodu içermez (ister). Bu yüzden buradaki "giriş" yalnızca
//  tarayıcıda tutulan bir işarettir: panelin bir kapısı olduğu akışını
//  (giriş → panel → çıkış) göstermek içindir, GÜVENLİK SAĞLAMAZ. Kodu açan
//  herkes demo şifreyi görebilir ya da işareti elle ekleyebilir. Giriş
//  sayfasında da bu açıkça yazılıdır.
//
//  Gerçek bir sistemde şifre sunucuda (özetlenmiş olarak) doğrulanır ve
//  oturum, sunucunun verdiği güvenli bir çerezle tutulur.
// ─────────────────────────────────────────────────────────────────────────────

import { PANEL } from '../admin-config.js';

const ANAHTAR = PANEL.oturumAnahtari;

const oku = (depo) => {
  try {
    const v = window[depo].getItem(ANAHTAR);
    return v ? JSON.parse(v) : null;
  } catch {
    return null;
  }
};

/** Açık oturum varsa { kullanici, ad, zaman } döner. */
export const oturum = () => oku('sessionStorage') || oku('localStorage');

/** Demo hesapla eşleşirse oturum açar ve true döner. */
export function girisYap(kullanici, sifre, hatirla) {
  // Karşılaştırma büyük/küçük harfe ve Türkçe karaktere duyarsızdır:
  // "Süleyman", "SÜLEYMAN", "suleyman" aynı sayılır. Türkçe küçültmede
  // "I" → "ı" olduğu için ı da i'ye çevrilir ("ADMIN" → "admın" tuzağı).
  const kucuk = (s) => String(s || '').trim().toLocaleLowerCase('tr')
    .replace(/[çğıöşü]/g, (c) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' })[c]);
  const k = kucuk(kullanici);
  if (k !== kucuk(PANEL.demoHesap.kullanici) || sifre !== PANEL.demoHesap.sifre) {
    return false;
  }
  const kayit = JSON.stringify({ kullanici: k, ad: PANEL.kullanici.ad, zaman: new Date().toISOString() });
  try {
    (hatirla ? window.localStorage : window.sessionStorage).setItem(ANAHTAR, kayit);
  } catch {
    /* gizli sekme vb. — oturum tutulamazsa yine de bu sefer panele geçilir */
  }
  return true;
}

export function cikisYap() {
  try { window.sessionStorage.removeItem(ANAHTAR); } catch { /* yok say */ }
  try { window.localStorage.removeItem(ANAHTAR); } catch { /* yok say */ }
}

/**
 * Girişten sonra dönülecek sayfa. Yalnızca panel klasöründeki bir sayfa adı
 * kabul edilir (ör. "urun-form.html?id=…"); başka bir siteye yönlendirme
 * yapılamaz.
 */
export function donusAdresi() {
  const d = new URLSearchParams(window.location.search).get('donus') || '';
  return /^[a-z0-9-]+\.html([?#][^/\\]*)?$/i.test(d) && !d.startsWith('giris.html') ? d : 'index.html';
}
