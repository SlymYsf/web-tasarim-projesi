// ─────────────────────────────────────────────────────────────────────────────
//  İADE & DEĞİŞİM MODÜLÜ (admin/iade.html)
//
//  Veri: src/data/iadeler.json (2026 kayıtları). Açık kayıt İA-0019, Siparişler
//  modülündeki EA-10482 iadesi ve Mesajlar'daki "Kupam kırık geldi" şikayetiyle
//  aynı olaydır (birbirine bağlıdır).
//  Akış: Açık → (Ürün geri geliyor) → Çözüldü  ·  ya da  Reddedildi (14 gün kuralı)
// ─────────────────────────────────────────────────────────────────────────────

import { showToast } from '../../../v4/toast.js';
import ist from '../../../data/istatistikler.json';
import iadelerHam from '../../../data/iadeler.json';
import { fiyat, esc, tarihSaat, urunBul, statKart, siparisler, musteriBul, kisaltma } from './veri.js';
import { cekmeceKur, simdi } from './ortak.js';

const DURUM = {
  acik: { ad: 'Açık', sinif: 'status-yellow' },
  'urun-yolda': { ad: 'Ürün geri geliyor', sinif: 'status-purple' },
  cozuldu: { ad: 'Çözüldü', sinif: 'status-green' },
  reddedildi: { ad: 'Reddedildi', sinif: 'status-red' }
};
const AKIS = ['acik', 'urun-yolda', 'cozuldu'];
const IADE_GUN = 14;

const liste = iadelerHam.map((x) => ({ ...x }));
const bul = (no) => liste.find((x) => x.no === no);
let filtre = '';
let acikNo = '';
let cekmece = null;

const bir = (s) => document.querySelector(s);
const rozet = (d) => `<span class="status ${DURUM[d].sinif}">${DURUM[d].ad}</span>`;
const gunFarki = (a, b) => Math.round((new Date(b.slice(0, 10)) - new Date(a.slice(0, 10))) / 86400000);

function ozetCiz() {
  const acik = liste.filter((x) => x.durum === 'acik' || x.durum === 'urun-yolda');
  const siparis2026 = ist.grafikler.yillikSiparis.seriler[0].veri[ist.grafikler.yillikSiparis.etiketler.indexOf('2026')];
  const kabul = liste.filter((x) => x.durum !== 'reddedildi');
  const tutar = liste.filter((x) => x.durum === 'cozuldu').reduce((t, x) => t + x.tutar, 0);
  const cozulen = liste.filter((x) => x.sonuc && x.durum === 'cozuldu');
  const ortGun = cozulen.reduce((t, x) => t + gunFarki(x.talep, x.sonuc), 0) / (cozulen.length || 1);
  bir('[data-iade-ozet]').innerHTML = [
    statKart({ etiket: 'Açık kayıt', deger: acik.length, alt: `${liste.filter((x) => x.durum === 'urun-yolda').length} ürün geri geliyor`, ikonAd: 'acik', renk: 'yellow' }),
    statKart({ etiket: 'İade oranı (2026)', deger: `%${(kabul.length / siparis2026 * 100).toLocaleString('tr-TR', { maximumFractionDigits: 1 })}`, alt: `${siparis2026} siparişte ${kabul.length} kabul edilen iade`, ikonAd: 'siparis', renk: 'blue' }),
    statKart({ etiket: 'Geri ödenen', deger: fiyat(tutar), alt: `${liste.filter((x) => x.tutar > 0).length} para iadesi · gerisi değişim/yenisi`, ikonAd: 'ciro', renk: 'red' }),
    statKart({ etiket: 'Ort. çözüm süresi', deger: `${ortGun.toLocaleString('tr-TR', { maximumFractionDigits: 1 })} gün`, alt: 'talepten çözüme', ikonAd: 'kargo', renk: 'green' })
  ].join('');
}

function sekmeCiz() {
  const sec = [['', 'Tümü', liste.length], ...Object.entries(DURUM).map(([k, d]) => [k, d.ad, liste.filter((x) => x.durum === k).length])];
  bir('[data-iade-durumlar]').innerHTML = sec.map(([k, ad, n]) => `
    <label><input type="radio" name="iade-durum" value="${k}"${filtre === k ? ' checked' : ''}><span>${esc(ad)} <span class="siparis-sayac">${n}</span></span></label>`).join('');
}

function tabloCiz() {
  const gorunen = liste.filter((x) => !filtre || x.durum === filtre);
  bir('[data-iade-sayi]').textContent = `${gorunen.length} kayıt`;
  bir('[data-iade-satirlar]').innerHTML = gorunen.map((x) => `
    <tr data-no="${esc(x.no)}"${x.no === acikNo ? ' class="is-acik"' : ''}>
      <td><button type="button" class="siparis-no" data-iade-ac="${esc(x.no)}">${esc(x.no)}</button><div class="tablo-alt">${esc(tarihSaat(x.talep))}</div></td>
      <td><span class="cell-strong">${esc(x.musteri)}</span><div class="tablo-alt">${esc(x.siparis)} · ${esc(x.il)}</div></td>
      <td>${x.adet} × ${esc(urunBul(x.urun)?.ad || x.urun)}</td>
      <td>${esc(x.sebep)}</td>
      <td>${esc(x.cozum)}${x.tutar ? `<div class="tablo-alt">${fiyat(x.tutar)} iade</div>` : ''}</td>
      <td>${rozet(x.durum)}</td>
    </tr>`).join('');
}

function cubuklar(kutu, sayim) {
  const top = Object.values(sayim).reduce((a, b) => a + b, 0);
  const enCok = Math.max(...Object.values(sayim));
  bir(kutu).innerHTML = `<ul class="cubuk-liste">${Object.entries(sayim).sort((a, b) => b[1] - a[1]).map(([ad, n]) => `
    <li><div class="cubuk-liste__ust"><span>${esc(ad)}</span><span class="cell-strong">${n} <span class="tablo-alt">(%${Math.round((n / top) * 100)})</span></span></div>
      <div class="cubuk-liste__iz" aria-hidden="true"><span style="width:${Math.round((n / enCok) * 100)}%"></span></div></li>`).join('')}</ul>`;
}
function yanCiz() {
  const say = (alan) => liste.reduce((t, x) => ({ ...t, [x[alan]]: (t[x[alan]] || 0) + 1 }), {});
  cubuklar('[data-iade-sebepler]', say('sebep'));
  cubuklar('[data-iade-cozumler]', say('cozum'));
  // Kayıt notlarından "süreç iyileştirmesi" içerenler
  const dersler = liste.filter((x) => /eklendi|başlandı|artırıldı|başlanıldı/.test(x.not));
  bir('[data-iade-dersler]').innerHTML = `<ul class="besleme-liste">${dersler.map((x) => `<li><strong>${esc(x.no)}</strong> — ${esc(x.not)}</li>`).join('')}</ul>`;
}

function ayrintiCiz(x) {
  const u = urunBul(x.urun);
  const sip = siparisler.find((s) => s.no === x.siparis);
  const m = musteriBul(x.musteri);
  const ci = x.durum === 'reddedildi' ? -1 : AKIS.indexOf(x.durum);
  const sure = x.teslimTarihi ? gunFarki(x.teslimTarihi, x.talep) : null;
  bir('#iade-cekmece-baslik').innerHTML = `${esc(x.no)} ${rozet(x.durum)}`;
  bir('[data-iade-ayrinti]').innerHTML = `
    <p class="tablo-alt siparis-tarih">Talep: ${esc(tarihSaat(x.talep))} · ${esc(x.cozum)}</p>
    ${x.durum === 'reddedildi'
    ? '<div class="siparis-uyari" role="note"><strong>Talep reddedildi</strong>İade süresi dışında kalan başvuru.</div>'
    : `<ol class="order-timeline siparis-akis iade-akis" aria-label="İade akışı">${AKIS.map((k, i) => {
      const tamam = i < ci || (k === 'cozuldu' && ci === 2);
      const simdiki = i === ci && !tamam;
      return `<li class="step${tamam ? ' done' : ''}${simdiki ? ' active' : ''}"${simdiki ? ' aria-current="step"' : ''}><div class="dot" aria-hidden="true"></div><div><div class="label">${DURUM[k].ad}</div><div class="meta">${tamam ? 'tamam' : simdiki ? 'şu an' : 'bekliyor'}<span class="sr-only"> (${tamam ? 'tamamlandı' : simdiki ? 'şu anki adım' : 'bekliyor'})</span></div></div></li>`;
    }).join('')}</ol>`}

    ${x.durum === 'acik' || x.durum === 'urun-yolda' ? `
    <section class="siparis-blok siparis-blok--eylem" aria-labelledby="iade-eylem-baslik">
      <h3 class="siparis-blok__baslik" id="iade-eylem-baslik" tabindex="-1">Sıradaki adım</h3>
      ${x.durum === 'acik' && x.cozum !== 'Yenisi gönderilecek'
    ? '<p>Müşteriden ürünün geri gönderilmesi istenir; kargo kodu e-postayla iletilir.</p><div class="siparis-dugmeler"><button type="button" class="btn btn-primary" data-iade-durum="urun-yolda">Ürün geri gönderildi</button></div>'
    : `<p>${x.durum === 'urun-yolda' ? 'Ürün geldiğinde kontrol edilir; çözüm uygulanınca kayıt kapanır.' : 'Hasarlı ürünün geri gönderilmesine gerek yok; yenisi hazırlanıp kargoya verilir.'}</p>
      <div class="siparis-dugmeler"><button type="button" class="btn btn-primary" data-iade-durum="cozuldu">${x.cozum === 'Para iadesi' ? `Para iadesini yap (${fiyat(x.adet * (u?.fiyat || 0))})` : 'Çözüldü olarak kapat'}</button></div>`}
    </section>` : ''}

    <section class="siparis-blok" aria-labelledby="ib-urun">
      <h3 class="siparis-blok__baslik" id="ib-urun">Ürün ve sebep</h3>
      <div class="cell-customer siparis-musteri">
        <img src="${import.meta.env.BASE_URL}images/${esc(u?.gorseller?.[0]?.src || '')}" alt="" width="48" height="36" class="urun-tablo__gorsel">
        <div><div class="cell-strong">${x.adet} × ${esc(u?.ad || x.urun)}</div><div class="tablo-alt">${fiyat(u?.fiyat || 0)} / adet</div></div>
      </div>
      <div class="order-info-row"><span class="label">Sebep</span><span class="value">${esc(x.sebep)}</span></div>
      <div class="order-info-row"><span class="label">Çözüm</span><span class="value">${esc(x.cozum)}</span></div>
      <div class="order-info-row"><span class="label">Kargo ücreti</span><span class="value">${x.kargoBizden ? 'bizden (hata bizde)' : 'müşteriden'}</span></div>
      ${sure !== null ? `<div class="order-info-row"><span class="label">Teslimden başvuruya</span><span class="value">${sure} gün ${sure > IADE_GUN ? `<span class="status status-red">${IADE_GUN} gün aşıldı</span>` : '<span class="status status-green">süre içinde</span>'}</span></div>` : ''}
      ${x.tutar ? `<div class="order-info-row"><span class="label">İade edilen</span><span class="value">${fiyat(x.tutar)}</span></div>` : ''}
      ${x.sonuc ? `<div class="order-info-row"><span class="label">Sonuçlandı</span><span class="value">${esc(tarihSaat(x.sonuc))}</span></div>` : ''}
    </section>

    <section class="siparis-blok" aria-labelledby="ib-musteri">
      <h3 class="siparis-blok__baslik" id="ib-musteri">Müşteri ve sipariş</h3>
      <div class="cell-customer siparis-musteri"><div class="cell-avatar" aria-hidden="true">${esc(kisaltma(x.musteri))}</div><div><div class="cell-strong">${esc(x.musteri)}</div><div class="tablo-alt">${esc(x.il)}</div></div></div>
      <div class="order-info-row"><span class="label">Sipariş</span><span class="value">${sip ? `<a href="siparisler.html#${encodeURIComponent(sip.no)}">${esc(sip.no)}</a>` : `${esc(x.siparis)} <span class="tablo-alt">(arşiv)</span>`}</span></div>
      ${x.talepNo ? `<div class="order-info-row"><span class="label">Müşteri talebi</span><span class="value"><a href="mesajlar.html#${encodeURIComponent(x.talepNo)}">${esc(x.talepNo)}</a></span></div>` : ''}
      ${m ? `<div class="siparis-dugmeler"><a class="btn btn-outline btn-sm" href="musteriler.html#${encodeURIComponent(m.id)}">Müşteri kartı</a></div>` : ''}
    </section>

    <section class="siparis-blok" aria-labelledby="ib-not">
      <h3 class="siparis-blok__baslik" id="ib-not">Not</h3>
      <blockquote class="siparis-not">${esc(x.not)}</blockquote>
    </section>`;
}

function ac(no, tetik) {
  const x = bul(no);
  if (!x) {return;}
  acikNo = no;
  ayrintiCiz(x);
  cekmece.ac(tetik);
  window.history.replaceState(null, '', `#${encodeURIComponent(no)}`);
  document.querySelectorAll('[data-iade-satirlar] tr').forEach((tr) => tr.classList.toggle('is-acik', tr.dataset.no === no));
}

export function initIade() {
  ozetCiz();
  sekmeCiz();
  tabloCiz();
  yanCiz();
  bir('[data-iade-durumlar]').addEventListener('change', (e) => {
    filtre = e.target.value;
    tabloCiz();
  });
  cekmece = cekmeceKur({
    cekmece: bir('[data-iade-cekmece]'),
    perde: bir('[data-iade-perde]'),
    kapatSecici: '[data-iade-kapat]',
    yedekOdak: () => bir(`[data-iade-ac="${acikNo}"]`),
    onKapat: () => {
      acikNo = '';
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      document.querySelectorAll('[data-iade-satirlar] tr.is-acik').forEach((tr) => tr.classList.remove('is-acik'));
    }
  });
  bir('[data-iade-satirlar]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-iade-ac]');
    const tr = e.target.closest('tr[data-no]');
    if (b) {ac(b.dataset.iadeAc, b);}
    else if (tr) {ac(tr.dataset.no, tr.querySelector('[data-iade-ac]'));}
  });
  bir('[data-iade-ayrinti]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-iade-durum]');
    const x = bul(acikNo);
    if (!b || !x) {return;}
    x.durum = b.dataset.iadeDurum;
    if (x.durum === 'cozuldu') {
      x.sonuc = simdi();
      if (x.cozum === 'Para iadesi') {x.tutar = x.adet * (urunBul(x.urun)?.fiyat || 0);}
    }
    ozetCiz();
    sekmeCiz();
    tabloCiz();
    yanCiz();
    ayrintiCiz(x);
    showToast(`${x.no}: ${DURUM[x.durum].ad}`, { variant: 'success' });
    (bir('#iade-eylem-baslik') || bir('#iade-cekmece-baslik')).focus?.();
  });
  const hashAc = () => {
    const no = decodeURIComponent(window.location.hash.slice(1));
    if (no && bul(no) && no !== acikNo) {ac(no, bir(`[data-iade-ac="${no}"]`));}
  };
  window.addEventListener('hashchange', hashAc);
  hashAc();
}
