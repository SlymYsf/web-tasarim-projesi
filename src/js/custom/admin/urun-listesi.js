// ─────────────────────────────────────────────────────────────────────────────
//  ÜRÜN & STOK LİSTESİ (admin/urunler.html)
//
//  Vitrinin kullandığı urunler.json'u tablo olarak gösterir: fiyat, maliyet,
//  kâr marjı, stok (düşük stok uyarısı), vitrindeki yeri (slider / öne çıkan).
//  "Düzenle" → urun-form.html?id=… (vitrini besleyen form). Stok +/− düğmeleri
//  sayfada canlı çalışır, kaydedilmez.
// ─────────────────────────────────────────────────────────────────────────────

import { MENU } from '../site-config.js';
import { urunler, DUSUK_STOK, fiyat, esc, sadelestir, statKart, siparisler, BUGUN } from './veri.js';
import { csvIndir, csvPara } from './ortak.js';

const KATEGORI = Object.fromEntries((MENU.find((m) => m.key === 'urunlerimiz')?.children || []).map((c) => [c.key, c.text]));
const liste = urunler.map((u) => ({ ...u }));
const durum = { kategori: '', ara: '', dusuk: false, sira: 'ad' };
let gorunen = [];

const bir = (s) => document.querySelector(s);
const marj = (u) => (u.fiyat && u.maliyet ? (u.fiyat - u.maliyet) / u.fiyat : 0);
const yuzde = (x) => `%${Math.round(x * 100)}`;
// Açık siparişlerde ayrılmış (henüz kargolanmamış) adet
const ayrilan = (id) => siparisler.filter((s) => s.durum === 'yeni' || s.durum === 'hazirlaniyor')
  .flatMap((s) => s.kalemler).filter((k) => k.urun === id).reduce((t, k) => t + k.adet, 0);

function filtrele() {
  const q = sadelestir(durum.ara.trim());
  const sirala = {
    ad: (a, b) => a.ad.localeCompare(b.ad, 'tr'),
    stok: (a, b) => a.stok - b.stok,
    fiyat: (a, b) => b.fiyat - a.fiyat,
    marj: (a, b) => marj(b) - marj(a)
  };
  return liste.filter((u) =>
    (!durum.kategori || u.kategori === durum.kategori) &&
    (!durum.dusuk || u.stok <= DUSUK_STOK) &&
    (!q || sadelestir(`${u.ad} ${u.kisa}`).includes(q))
  ).sort(sirala[durum.sira]);
}

function ozetCiz() {
  const toplamStok = liste.reduce((t, u) => t + u.stok, 0);
  const deger = liste.reduce((t, u) => t + u.stok * (u.maliyet || 0), 0);
  const dusuk = liste.filter((u) => u.stok <= DUSUK_STOK).length;
  const ortMarj = liste.reduce((t, u) => t + marj(u), 0) / liste.length;
  bir('[data-urun-ozet]').innerHTML = [
    statKart({ etiket: 'Katalogdaki ürün', deger: liste.length, alt: `${Object.keys(KATEGORI).length} kategori · "Rakamlarla" ile aynı`, ikonAd: 'sepet', renk: 'blue' }),
    statKart({ etiket: 'Stoktaki adet', deger: toplamStok.toLocaleString('tr-TR'), alt: `maliyet değeri ${fiyat(deger)}`, ikonAd: 'kargo', renk: 'purple' }),
    statKart({ etiket: 'Ortalama kâr marjı', deger: yuzde(ortMarj), alt: '(fiyat − maliyet) / fiyat', ikonAd: 'ciro', renk: 'green' }),
    statKart({ etiket: 'Düşük stok', deger: dusuk, alt: `stok ≤ ${DUSUK_STOK} olan ürün`, ikonAd: 'stok', renk: 'red', uyari: dusuk ? 'Dikkat' : '' })
  ].join('');
}

function sekmeCiz() {
  const sec = [['', 'Tümü', liste.length], ...Object.entries(KATEGORI).map(([k, ad]) => [k, ad, liste.filter((u) => u.kategori === k).length])];
  bir('[data-urun-kategoriler]').innerHTML = sec.map(([k, ad, n]) => `
    <label><input type="radio" name="urun-kategori" value="${k}"${durum.kategori === k ? ' checked' : ''}><span>${esc(ad)} <span class="siparis-sayac">${n}</span></span></label>`).join('');
}

function tabloCiz() {
  gorunen = filtrele();
  bir('[data-urun-satirlar]').innerHTML = gorunen.map((u) => {
    const dusuk = u.stok <= DUSUK_STOK;
    const ayr = ayrilan(u.id);
    return `
    <tr data-id="${esc(u.id)}">
      <td><div class="cell-customer"><img class="urun-tablo__gorsel" src="${import.meta.env.BASE_URL}images/${esc(u.gorseller[0]?.src || '')}" alt="" width="56" height="42"><div><a class="cell-strong urun-tablo__ad" href="urun-form.html?id=${encodeURIComponent(u.id)}">${esc(u.ad)}</a><div class="tablo-alt">${esc(u.kisa)}</div></div></div></td>
      <td>${esc(KATEGORI[u.kategori] || u.kategori)}</td>
      <td class="sag"><span class="cell-strong">${fiyat(u.fiyat)}</span>${u.eskiFiyat ? `<div class="tablo-alt"><s>${fiyat(u.eskiFiyat)}</s> · %${Math.round((1 - u.fiyat / u.eskiFiyat) * 100)} indirim</div>` : ''}</td>
      <td class="sag">${fiyat(u.maliyet || 0)}<div class="tablo-alt">marj ${yuzde(marj(u))}</div></td>
      <td>
        <div class="stok-ayar">
          <button type="button" class="btn btn-outline btn-sm" data-stok="-1" aria-label="${esc(u.ad)}: stoğu 1 azalt"${u.stok <= 0 ? ' disabled' : ''}>−</button>
          <span class="stok-ayar__deger${dusuk ? ' is-dusuk' : ''}" aria-live="polite">${u.stok}<span class="sr-only"> adet${dusuk ? ', düşük stok' : ''}</span></span>
          <button type="button" class="btn btn-outline btn-sm" data-stok="1" aria-label="${esc(u.ad)}: stoğu 1 artır">+</button>
        </div>
        ${dusuk ? '<span class="status status-red">Düşük stok</span>' : ''}
        ${ayr ? `<div class="tablo-alt">${ayr} adet açık siparişlerde</div>` : ''}
      </td>
      <td><div class="urun-yer">${u.slider ? '<span class="status status-purple">Slider</span>' : ''}${u.oneCikan ? '<span class="status status-blue">Öne çıkan</span>' : ''}${!u.slider && !u.oneCikan ? '<span class="tablo-alt">Kategori sayfası</span>' : ''}</div></td>
      <td class="sag"><div class="urun-islem">
        <a class="btn btn-outline btn-sm" href="urun-form.html?id=${encodeURIComponent(u.id)}">Düzenle<span class="sr-only">: ${esc(u.ad)}</span></a>
        <a class="btn btn-ghost btn-sm" href="../vitrin/urun-detay.html?id=${encodeURIComponent(u.id)}" target="_blank" rel="noopener">Vitrinde gör<span class="sr-only">: ${esc(u.ad)} (yeni sekmede)</span></a>
      </div></td>
    </tr>`;
  }).join('');
  const bos = gorunen.length === 0;
  bir('[data-urun-bos]').hidden = !bos;
  bir('.urun-tablo').closest('.table-responsive').hidden = bos;
  bir('[data-urun-sayi]').textContent = gorunen.length === liste.length ? `${liste.length} ürün` : `Gösterilen: ${gorunen.length} / ${liste.length} ürün`;
}

export function initUrunListesi() {
  ozetCiz();
  sekmeCiz();
  tabloCiz();
  const ara = bir('[data-urun-ara]');
  bir('[data-urun-kategoriler]').addEventListener('change', (e) => { durum.kategori = e.target.value; tabloCiz(); });
  ara.addEventListener('input', () => { durum.ara = ara.value; tabloCiz(); });
  bir('[data-urun-dusuk]').addEventListener('change', (e) => { durum.dusuk = e.target.checked; tabloCiz(); });
  bir('[data-urun-sira]').addEventListener('change', (e) => { durum.sira = e.target.value; tabloCiz(); });
  bir('[data-urun-temizle]').addEventListener('click', () => {
    Object.assign(durum, { kategori: '', ara: '', dusuk: false });
    ara.value = '';
    bir('[data-urun-dusuk]').checked = false;
    sekmeCiz();
    tabloCiz();
    ara.focus();
  });
  bir('[data-urun-satirlar]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-stok]');
    if (!b) {return;}
    const id = b.closest('tr').dataset.id;
    const u = liste.find((x) => x.id === id);
    u.stok = Math.max(0, u.stok + Number(b.dataset.stok));
    ozetCiz();
    tabloCiz();
    // Satır yeniden çizildi: odak aynı düğmede kalsın
    const hedef = document.querySelector(`tr[data-id="${id}"] [data-stok="${b.dataset.stok}"]:not(:disabled)`)
      || document.querySelector(`tr[data-id="${id}"] [data-stok]:not(:disabled)`);
    hedef?.focus();
  });
  bir('[data-urun-csv]').addEventListener('click', () => csvIndir(`urunler-${BUGUN}.csv`, [
    ['Ürün', 'Kimlik', 'Kategori', 'Fiyat', 'İndirim öncesi', 'Maliyet', 'Kâr marjı (%)', 'Stok', 'Slider', 'Öne çıkan'],
    ...gorunen.map((u) => [u.ad, u.id, KATEGORI[u.kategori], csvPara(u.fiyat), u.eskiFiyat ? csvPara(u.eskiFiyat) : '', csvPara(u.maliyet), Math.round(marj(u) * 100), u.stok, u.slider ? 'evet' : 'hayır', u.oneCikan ? 'evet' : 'hayır'])
  ], `${gorunen.length} ürün CSV olarak indirildi`));
}
