// ─────────────────────────────────────────────────────────────────────────────
//  TALEP E-POSTASI — tek kaynak
//
//  Vitrindeki şikayet/öneri formu (components/iletisim.js) bu biçimde bir
//  e-posta üretip müşteri ilişkileri temsilcisine gönderir; satıcı panelindeki
//  "Mesajlar & talepler" modülü gelen talebi AYNI biçimde gösterir.
// ─────────────────────────────────────────────────────────────────────────────

import { SITE } from './site-config.js';

export const TALEP_TURLERI = { sikayet: 'Şikayet', oneri: 'Öneri', soru: 'Soru' };

/**
 * @param {{ no: string, tur: string, ad: string, eposta: string, telefon?: string,
 *           siparis?: string, tarih: Date, baslik: string, icerik: string }} t
 */
export function talepEpostasi(t) {
  const turAd = TALEP_TURLERI[t.tur] || t.tur;
  const tarih = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'long', timeStyle: 'short' }).format(t.tarih);
  const konu = `[${turAd}] ${t.baslik.trim()} — ${t.no}`;
  const govde = [
    `Yeni müşteri talebi — ${t.no}`,
    '',
    `Talep türü : ${turAd}`,
    `Gönderen   : ${t.ad.trim()} <${t.eposta.trim()}>`,
    `Telefon    : ${(t.telefon || '').trim() || '—'}`,
    `Sipariş no : ${(t.siparis || '').trim() || '—'}`,
    `Tarih      : ${tarih}`,
    '',
    `Başlık: ${t.baslik.trim()}`,
    '',
    'Mesaj:',
    t.icerik.trim(),
    '',
    `— Bu e-posta ${SITE.brand} web sitesindeki iletişim formundan oluşturuldu.`
  ].join('\n');
  return { no: t.no, turAd, konu, govde, kime: SITE.musteriIliskileri.eposta, yanit: t.eposta.trim() };
}
