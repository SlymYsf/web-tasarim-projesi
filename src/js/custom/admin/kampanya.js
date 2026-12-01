// ─────────────────────────────────────────────────────────────────────────────
//  KAMPANYA & KUPON MODÜLÜ (admin/kampanyalar.html)
//
//  Veri: src/data/kampanyalar.json. Kodsuz sepet kampanyaları vitrindeki
//  duyurularla eşleşir (duyuru alanı → duyurular.html#d-<id>).
//  Durum tarihten hesaplanır: Planlı · Aktif · Bitti; limit dolarsa "Doldu";
//  elle "Durduruldu". Yeni kupon formu: kod biçimi, benzersizlik, tarih sırası.
// ─────────────────────────────────────────────────────────────────────────────

import { showToast } from '../../../v4/toast.js';
import kampanyalarHam from '../../../data/kampanyalar.json';
import { BUGUN, fiyat, esc, statKart } from './veri.js';
import { hataGoster, hataTemizle } from './ortak.js';

const DURUM = {
  aktif: { ad: 'Aktif', sinif: 'status-green' },
  planli: { ad: 'Planlı', sinif: 'status-blue' },
  doldu: { ad: 'Limit doldu', sinif: 'status-yellow' },
  durduruldu: { ad: 'Durduruldu', sinif: 'status-red' },
  bitti: { ad: 'Bitti', sinif: 'status-purple' }
};
const liste = kampanyalarHam.map((k) => ({ ...k, durduruldu: false }));
const filtre = { durum: 'aktif', tur: '' };
const bir = (s) => document.querySelector(s);
const tarih = (iso) => (iso ? new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short' }).format(new Date(iso)) : '');
const gunKaldi = (iso) => Math.round((new Date(iso) - new Date(BUGUN)) / 86400000);

function durumu(k) {
  if (k.baslangic > BUGUN) {return 'planli';}
  if (k.bitis && k.bitis < BUGUN) {return 'bitti';}
  if (k.durduruldu) {return 'durduruldu';}
  if (k.limit && k.kullanim >= k.limit) {return 'doldu';}
  return 'aktif';
}
const indirimYaz = (k) => ({
  yuzde: `%${k.deger}`,
  tutar: `${fiyat(k.deger)} indirim`,
  kargo: 'Ücretsiz kargo',
  hediye: `Hediye (${fiyat(k.deger)} değerinde)`
})[k.indirim];

function ozetCiz() {
  const aktif = liste.filter((k) => durumu(k) === 'aktif');
  const kupon = liste.filter((k) => k.tur === 'kupon');
  const bitecek = aktif.filter((k) => k.bitis && gunKaldi(k.bitis) <= 3);
  bir('[data-kampanya-ozet]').innerHTML = [
    statKart({ etiket: 'Aktif kampanya', deger: aktif.filter((k) => k.tur === 'otomatik').length, alt: 'sepette otomatik (kodsuz)', ikonAd: 'sepet', renk: 'green' }),
    statKart({ etiket: 'Aktif kupon kodu', deger: aktif.filter((k) => k.tur === 'kupon').length, alt: `${liste.filter((k) => durumu(k) === 'planli').length} planlı kupon`, ikonAd: 'mesaj', renk: 'blue' }),
    statKart({ etiket: 'Kupon kullanımı (2026)', deger: kupon.reduce((t, k) => t + k.kullanim, 0).toLocaleString('tr-TR'), alt: `${kupon.length} kupon kodunda toplam`, ikonAd: 'siparis', renk: 'purple' }),
    statKart({ etiket: 'Yakında bitiyor', deger: bitecek.length, alt: bitecek.length ? `${bitecek[0].ad}${bitecek.length > 1 ? ` ve ${bitecek.length - 1} kampanya daha` : ''}` : '3 gün içinde biten yok', ikonAd: 'acik', renk: 'yellow', uyari: bitecek.length ? 'Dikkat' : '' })
  ].join('');
}

function sekmeCiz() {
  const sec = [['', 'Tümü'], ...Object.entries(DURUM).map(([k, d]) => [k, d.ad])];
  bir('[data-kampanya-durumlar]').innerHTML = sec.map(([k, ad]) => `
    <label><input type="radio" name="kampanya-durum" value="${k}"${filtre.durum === k ? ' checked' : ''}><span>${esc(ad)} <span class="siparis-sayac">${k ? liste.filter((x) => durumu(x) === k).length : liste.length}</span></span></label>`).join('');
}

function tabloCiz() {
  const gorunen = liste.filter((k) => (!filtre.durum || durumu(k) === filtre.durum) && (!filtre.tur || k.tur === filtre.tur));
  bir('[data-kampanya-sayi]').textContent = `${gorunen.length} kayıt`;
  bir('[data-kampanya-bos]').hidden = gorunen.length > 0;
  bir('.kampanya-tablo').closest('.table-responsive').hidden = gorunen.length === 0;
  bir('[data-kampanya-satirlar]').innerHTML = gorunen.map((k) => {
    const d = durumu(k);
    const oran = k.limit ? Math.min(100, Math.round((k.kullanim / k.limit) * 100)) : 0;
    const kalan = k.bitis && d === 'aktif' ? gunKaldi(k.bitis) : null;
    return `
    <tr data-id="${esc(k.id)}">
      <td><span class="cell-strong">${esc(k.ad)}</span>
        <div class="tablo-alt">${k.tur === 'kupon' ? `Kod: <span class="cell-mono kampanya-kod">${esc(k.kod)}</span>` : 'Kodsuz · sepette otomatik'}</div>
        ${k.duyuru ? `<a class="tablo-alt kampanya-duyuru" href="../vitrin/duyurular.html#d-${encodeURIComponent(k.duyuru)}" target="_blank" rel="noopener">Vitrindeki duyurusu<span class="sr-only"> (yeni sekmede)</span></a>` : ''}</td>
      <td class="cell-strong">${esc(indirimYaz(k))}</td>
      <td>${esc(k.kapsam)}${k.altLimit ? `<div class="tablo-alt">en az ${fiyat(k.altLimit)} sepet</div>` : ''}</td>
      <td>${esc(tarih(k.baslangic))} – ${k.bitis ? esc(tarih(k.bitis)) : 'süresiz'}${kalan !== null ? `<div class="tablo-alt">${kalan === 0 ? 'bugün son gün' : `${kalan} gün kaldı`}</div>` : ''}</td>
      <td>${k.kullanim.toLocaleString('tr-TR')}${k.limit ? ` / ${k.limit}` : ''}
        ${k.limit ? `<div class="cubuk-liste__iz kampanya-iz" role="img" aria-label="Limitin yüzde ${oran} kullanıldı"><span style="width:${oran}%"></span></div>` : ''}</td>
      <td><span class="status ${DURUM[d].sinif}">${DURUM[d].ad}</span></td>
      <td class="sag">${d === 'aktif' || d === 'doldu'
    ? `<button type="button" class="btn btn-outline btn-sm" data-durdur="${esc(k.id)}">Durdur<span class="sr-only">: ${esc(k.ad)}</span></button>`
    : d === 'durduruldu' ? `<button type="button" class="btn btn-outline btn-sm" data-etkinlestir="${esc(k.id)}">Etkinleştir<span class="sr-only">: ${esc(k.ad)}</span></button>` : ''}</td>
    </tr>`;
  }).join('');
}

function hepsi() {
  ozetCiz();
  sekmeCiz();
  tabloCiz();
}

// ── Yeni kupon ──────────────────────────────────────────────────────────────
function kuponFormu() {
  const f = bir('[data-kupon-form]');
  const e = f.elements;
  e.baslangic.value = BUGUN;
  const degerGuncelle = () => {
    const kargo = e.indirim.value === 'kargo';
    f.querySelector('[data-deger-grup]').hidden = kargo;
    e.deger.max = e.indirim.value === 'yuzde' ? '90' : '5000';
  };
  e.indirim.addEventListener('change', degerGuncelle);
  degerGuncelle();
  f.querySelector('[data-kod-uret]').addEventListener('click', () => {
    const harf = 'ABCDEFGHJKLMNPRSTUVYZ';
    const kok = (e.ad.value || 'KUPON').toLocaleUpperCase('tr').replace(/[ÇĞİÖŞÜ]/g, (c) => ({ Ç: 'C', Ğ: 'G', İ: 'I', Ö: 'O', Ş: 'S', Ü: 'U' })[c]).replace(/[^A-Z]/g, '').slice(0, 8) || 'KUPON';
    e.kod.value = `${kok}${Array.from({ length: 2 }, () => harf[Math.floor(Math.random() * harf.length)]).join('')}${Math.floor(10 + Math.random() * 89)}`;
    hataTemizle(e.kod);
    e.kod.focus();
  });
  e.kod.addEventListener('input', () => { e.kod.value = e.kod.value.toLocaleUpperCase('tr').replace(/\s/g, ''); });

  f.addEventListener('submit', (ev) => {
    ev.preventDefault();
    [e.kod, e.ad, e.deger, e.baslangic, e.bitis, e.altLimit, e.limit].forEach(hataTemizle);
    const kod = e.kod.value.trim();
    const hatalar = [];
    if (!/^[A-Z0-9]{4,16}$/.test(kod)) {hatalar.push([e.kod, 'Kupon kodu 4–16 karakter olmalı; yalnızca büyük harf (Türkçe karaktersiz) ve rakam.']);}
    else if (liste.some((k) => k.kod === kod)) {hatalar.push([e.kod, `${kod} kodu zaten kullanılıyor.`]);}
    if (e.ad.value.trim().length < 3) {hatalar.push([e.ad, 'Açıklama en az 3 karakter olmalı.']);}
    if (e.indirim.value !== 'kargo') {
      const v = Number(e.deger.value);
      if (!e.deger.value || v < 1 || v > Number(e.deger.max)) {hatalar.push([e.deger, e.indirim.value === 'yuzde' ? 'Yüzde 1 ile 90 arasında olmalı.' : 'Tutar 1 ile 5.000 TL arasında olmalı.']);}
    }
    if (!e.baslangic.value) {hatalar.push([e.baslangic, 'Başlangıç tarihi seçin.']);}
    if (!e.bitis.value) {hatalar.push([e.bitis, 'Bitiş tarihi seçin.']);}
    else if (e.baslangic.value && e.bitis.value < e.baslangic.value) {hatalar.push([e.bitis, 'Bitiş, başlangıçtan önce olamaz.']);}
    if (hatalar.length) {
      hatalar.slice().reverse().forEach(([alan, m]) => hataGoster(alan, m)); // ilk hatalı alana odak
      return;
    }
    const yeni = {
      id: `yeni-${kod.toLowerCase()}`, tur: 'kupon', ad: e.ad.value.trim(), kod,
      indirim: e.indirim.value, deger: e.indirim.value === 'kargo' ? 64.9 : Number(e.deger.value),
      kapsam: 'Tüm ürünler', altLimit: Number(e.altLimit.value) || 0, baslangic: e.baslangic.value, bitis: e.bitis.value,
      kullanim: 0, limit: Number(e.limit.value) || 0, duyuru: '', aciklama: '', durduruldu: false
    };
    liste.unshift(yeni);
    filtre.durum = '';
    filtre.tur = '';
    bir('[data-kampanya-tur]').value = '';
    hepsi();
    f.reset();
    e.baslangic.value = BUGUN;
    degerGuncelle();
    showToast(`${kod} kuponu oluşturuldu (${DURUM[durumu(yeni)].ad})`, { variant: 'success' });
    bir(`tr[data-id="${yeni.id}"]`)?.classList.add('is-yeni');
  });
}

export function initKampanya() {
  hepsi();
  kuponFormu();
  bir('[data-kampanya-durumlar]').addEventListener('change', (e) => {
    filtre.durum = e.target.value;
    tabloCiz();
  });
  bir('[data-kampanya-tur]').addEventListener('change', (e) => {
    filtre.tur = e.target.value;
    tabloCiz();
  });
  bir('[data-kampanya-satirlar]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-durdur], [data-etkinlestir]');
    if (!b) {return;}
    const id = b.dataset.durdur || b.dataset.etkinlestir;
    const k = liste.find((x) => x.id === id);
    k.durduruldu = !!b.dataset.durdur;
    hepsi();
    showToast(`${k.ad}: ${k.durduruldu ? 'durduruldu' : 'yeniden etkin'}`, { variant: 'success' });
    // Satır filtreden çıkmış olabilir → bulunamazsa tabloya odak
    (bir(`tr[data-id="${id}"] [data-durdur], tr[data-id="${id}"] [data-etkinlestir]`) || bir('.kampanya-tablo').closest('.table-responsive')).focus();
  });
}
