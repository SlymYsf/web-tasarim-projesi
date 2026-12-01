// ─────────────────────────────────────────────────────────────────────────────
//  DUYURU LİSTESİ (admin/duyurular.html)
//
//  Vitrinle AYNI sıralı veri (data.js → duyurular, en yeniden en eskiye).
//  Ana sayfada gösterilen ilk 5 duyuru işaretlenir. "Düzenle" →
//  duyuru-form.html?id=… (başlık, içerik, PDF, Word, resim).
// ─────────────────────────────────────────────────────────────────────────────

import { duyurular, DUYURU_TURLERI, turAdi } from '../data.js';
import { esc, sadelestir, statKart } from './veri.js';

const ANA_SAYFA_LIMIT = 5; // vitrin/index.html → <div data-duyurular data-limit="5">
const durum = { tur: '', ara: '' };
const bir = (s) => document.querySelector(s);
const tarih = (iso) => new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso));
const anaSayfada = (d) => duyurular.indexOf(d) < ANA_SAYFA_LIMIT;
const EK_AD = { pdf: 'PDF', word: 'Word', resim: 'Görsel' };

function ozetCiz() {
  const ekler = duyurular.flatMap((d) => d.ekler);
  const say = (t) => ekler.filter((e) => e.tur === t).length;
  const kasim = duyurular.filter((d) => d.tarih.startsWith('2026-11')).length;
  bir('[data-duyuru-ozet]').innerHTML = [
    statKart({ etiket: 'Yayındaki duyuru', deger: duyurular.length, alt: `${Object.keys(DUYURU_TURLERI).length} türde`, ikonAd: 'mesaj', renk: 'blue' }),
    statKart({ etiket: 'Ana sayfada', deger: Math.min(ANA_SAYFA_LIMIT, duyurular.length), alt: 'en yeni duyurular', ikonAd: 'sepet', renk: 'purple' }),
    statKart({ etiket: 'Ek dosya', deger: ekler.length, alt: `${say('pdf')} PDF · ${say('word')} Word · ${say('resim')} görsel`, ikonAd: 'kargo', renk: 'yellow' }),
    statKart({ etiket: 'Kasım\'da yayınlanan', deger: kasim, alt: `${duyurular.filter((d) => d.gorsel).length} duyuruda kapak görseli var`, ikonAd: 'acik', renk: 'green' })
  ].join('');
}

function sekmeCiz() {
  const sec = [['', 'Tümü', duyurular.length], ...Object.entries(DUYURU_TURLERI).map(([k, ad]) => [k, ad, duyurular.filter((d) => d.tur === k).length])];
  bir('[data-duyuru-turler]').innerHTML = sec.map(([k, ad, n]) => `
    <label><input type="radio" name="duyuru-tur" value="${k}"${durum.tur === k ? ' checked' : ''}><span>${esc(ad)} <span class="siparis-sayac">${n}</span></span></label>`).join('');
}

function tabloCiz() {
  const q = sadelestir(durum.ara.trim());
  const gorunen = duyurular.filter((d) => (!durum.tur || d.tur === durum.tur) && (!q || sadelestir(`${d.baslik} ${d.ozet} ${d.icerik.join(' ')}`).includes(q)));
  bir('[data-duyuru-satirlar]').innerHTML = gorunen.map((d) => {
    const ekSay = Object.entries(d.ekler.reduce((t, e) => ({ ...t, [e.tur]: (t[e.tur] || 0) + 1 }), {}));
    return `
    <tr>
      <td class="duyuru-tablo__tarih"><time datetime="${esc(d.tarih)}">${esc(tarih(d.tarih))}</time></td>
      <td><div class="cell-customer">${d.gorsel ? `<img class="urun-tablo__gorsel" src="${import.meta.env.BASE_URL}images/${esc(d.gorsel.src)}" alt="" width="56" height="42">` : '<span class="duyuru-tablo__bos" aria-hidden="true"></span>'}
        <div><a class="cell-strong urun-tablo__ad" href="duyuru-form.html?id=${encodeURIComponent(d.id)}">${esc(d.baslik)}</a><div class="tablo-alt">${esc(d.ozet)}</div></div></div></td>
      <td><span class="status status-blue">${esc(turAdi(d.tur))}</span></td>
      <td>${ekSay.length ? `<div class="urun-yer">${ekSay.map(([t, n]) => `<span class="dosya__tur dosya__tur--${esc(t)}">${n} ${EK_AD[t] || t}</span>`).join('')}</div>` : '<span class="tablo-alt">—</span>'}</td>
      <td>${anaSayfada(d) ? '<span class="status status-green">Ana sayfa + liste</span>' : '<span class="tablo-alt">Duyurular sayfası</span>'}</td>
      <td class="sag"><div class="urun-islem">
        <a class="btn btn-outline btn-sm" href="duyuru-form.html?id=${encodeURIComponent(d.id)}">Düzenle<span class="sr-only">: ${esc(d.baslik)}</span></a>
        <a class="btn btn-ghost btn-sm" href="../vitrin/duyurular.html#d-${encodeURIComponent(d.id)}" target="_blank" rel="noopener">Vitrinde gör<span class="sr-only">: ${esc(d.baslik)} (yeni sekmede)</span></a>
      </div></td>
    </tr>`;
  }).join('');
  bir('[data-duyuru-bos]').hidden = gorunen.length > 0;
  bir('.duyuru-tablo').closest('.table-responsive').hidden = gorunen.length === 0;
  bir('[data-duyuru-sayi]').textContent = gorunen.length === duyurular.length ? `${duyurular.length} duyuru` : `Gösterilen: ${gorunen.length} / ${duyurular.length} duyuru`;
}

export function initDuyuruListesi() {
  ozetCiz();
  sekmeCiz();
  tabloCiz();
  bir('[data-duyuru-turler]').addEventListener('change', (e) => {
    durum.tur = e.target.value;
    tabloCiz();
  });
  const ara = bir('[data-duyuru-ara]');
  ara.addEventListener('input', () => {
    durum.ara = ara.value;
    tabloCiz();
  });
}
