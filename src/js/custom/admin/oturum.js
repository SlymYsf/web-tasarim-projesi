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

// Oturum işareti bir ÇEREZDE tutulur. sessionStorage sekmeye özel olduğu
// için panelden vitrine (ya da elle açılan yeni bir sekmeye) geçince oturum
// kayboluyor, vitrin yeniden "Giriş yap" diyordu. Çerez aynı tarayıcıdaki
// tüm sekmelerde ortaktır:
//   - "Beni hatırla" işaretsiz → süresiz çerez: tarayıcı kapanınca silinir.
//   - işaretli → 30 gün kalır.
// Yol, sitenin kök klasörüdür (vitrin/ ve admin/ ikisi de görsün);
// GitHub Pages alt yolunda "/web-tasarim-projesi/", yerelde "/".
const HATIRLA_SANIYE = 30 * 24 * 60 * 60;
const kokYol = () => window.location.pathname.replace(/[^/]*\/[^/]*$/, '') || '/';

const cerezYaz = (deger, ekler) => {
  document.cookie = `${ANAHTAR}=${deger}; path=${kokYol()}; SameSite=Lax${ekler}`;
};

/** Açık oturum varsa { kullanici, ad, zaman } döner. */
export function oturum() {
  const satir = document.cookie.split('; ').find((c) => c.startsWith(`${ANAHTAR}=`));
  if (!satir) {return null;}
  try {
    return JSON.parse(decodeURIComponent(satir.slice(ANAHTAR.length + 1)));
  } catch {
    return null;
  }
}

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
  cerezYaz(encodeURIComponent(kayit), hatirla ? `; max-age=${HATIRLA_SANIYE}` : '');
  return true;
}

export function cikisYap() {
  cerezYaz('', '; max-age=0');
  // Eski sürümün (sessionStorage / localStorage) bıraktığı kayıtları da temizle.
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
