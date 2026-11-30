// ─────────────────────────────────────────────────────────────────────────────
//  SİPARİŞLER MODÜLÜ (admin/siparisler.html)
//
//  • Liste: duruma göre sekmeler (sayılarıyla), arama, kanal filtresi, sıralama,
//    özet kartları ve CSV dışa aktarma — hepsi veriden hesaplanır.
//  • Ayrıntı: şablonun "drawer" bileşeni içinde şablonun sipariş ayrıntısı
//    parçaları (order-timeline, order-info-row, activity-list).
//  • Durum akışı: Yeni → Hazırlanıyor → Kargoda → Teslim edildi (→ İade/değişim).
//    Değişiklikler sayfada canlı uygulanır; sunucu olmadığı için kaydedilmez.
//
//  Doğrudan bağlantı: siparisler.html#EA-10496 · ön filtre: ?durum=yeni
// ─────────────────────────────────────────────────────────────────────────────

import { showToast } from '../../../v4/toast.js';
import { PANEL } from '../admin-config.js';
import {
  siparisler, talepler, DURUMLAR, DURUM_AKISI, ODEME, KARGO_FIRMALARI, IADE_SEBEPLERI,
  BUGUN, UCRETSIZ_KARGO_ESIGI, fiyat, tarihSaat, tarihUzun, esc, urunBul, durumRozeti,
  kisaltma, sadelestir, teslimSuresi, statKart
} from './veri.js';

const IADE_SURESI_GUN = 14;
const COZUMLER = ['Para iadesi', 'Değişim', 'Yenisi gönderilecek'];

// Sayfa içi çalışma kopyası (veri modülündeki diziyi değiştirmeyiz).
const liste = siparisler.map((s) => ({
  ...s,
  gecmis: { ...(s.gecmis || {}) },
  gonderi: s.gonderi ? { ...s.gonderi } : null,
  iade: s.iade ? { ...s.iade } : null,
  notlar: []
}));
const bul = (no) => liste.find((s) => s.no === no);

const durum = { durum: '', ara: '', kanal: '', sira: 'yeni' };
let gorunen = [];
let acikNo = '';
let tetikleyen = null;

const bir = (sec, kok = document) => kok.querySelector(sec);
const simdi = () => {
  const d = new Date();
  const iki = (n) => String(n).padStart(2, '0');
  return `${BUGUN}T${iki(d.getHours())}:${iki(d.getMinutes())}`;
};
const gunEkle = (iso, gun) => {
  const d = new Date(iso.slice(0, 10));
  d.setDate(d.getDate() + gun);
  return d;
};
const tarihKisa = (d) => new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long' }).format(d);
const urunAdlari = (s) => s.kalemler.map((k) => urunBul(k.urun)?.ad || k.urun);

// ── Filtreleme ──────────────────────────────────────────────────────────────
function filtrele() {
  const q = sadelestir(durum.ara.trim());
  const sonuc = liste.filter((s) =>
    (!durum.durum || s.durum === durum.durum) &&
    (!durum.kanal || s.kanal === durum.kanal) &&
    (!q || sadelestir([s.no, s.musteri, s.il, s.ilce, ...urunAdlari(s)].join(' ')).includes(q))
  );
  const sirala = {
    yeni: (a, b) => b.tarih.localeCompare(a.tarih),
    eski: (a, b) => a.tarih.localeCompare(b.tarih),
    tutar: (a, b) => b.toplam - a.toplam
  };
  return sonuc.sort(sirala[durum.sira] || sirala.yeni);
}

// ── Çizim: özet, sekmeler, tablo ────────────────────────────────────────────
function ozetCiz() {
  const say = (d) => liste.filter((s) => s.durum === d).length;
  const acik = say('yeni') + say('hazirlaniyor') + say('kargoda');
  const kasim = liste.filter((s) => s.tarih.startsWith('2026-11') && s.durum !== 'iade');
  const ciro = kasim.reduce((t, s) => t + s.toplam, 0);
  const ucretsiz = liste.filter((s) => s.kargo === 0).length;
  bir('[data-siparis-ozet]').innerHTML = [
    statKart({ etiket: 'Açık siparişler', deger: acik, alt: `${say('yeni')} yeni · ${say('hazirlaniyor')} hazırlanıyor · ${say('kargoda')} kargoda`, ikonAd: 'acik', renk: 'blue' }),
    statKart({ etiket: 'Kasım cirosu', deger: fiyat(ciro), alt: `${kasim.length} sipariş · iadeler hariç`, ikonAd: 'ciro', renk: 'green' }),
    statKart({ etiket: 'Ortalama sepet', deger: fiyat(kasim.length ? ciro / kasim.length : 0), alt: `ücretsiz kargo eşiği ${fiyat(UCRETSIZ_KARGO_ESIGI)}`, ikonAd: 'sepet', renk: 'purple' }),
    statKart({ etiket: 'Ücretsiz kargolu', deger: `%${Math.round((ucretsiz / liste.length) * 100)}`, alt: `${liste.length} siparişin ${ucretsiz} tanesi`, ikonAd: 'kargo', renk: 'yellow' })
  ].join('');

  // Kenar menüdeki "Siparişler" rozeti = yeni sipariş sayısı
  const rozet = document.querySelector('.sidebar a[href="siparisler.html"] .badge');
  if (rozet) {
    rozet.textContent = String(say('yeni'));
    rozet.hidden = say('yeni') === 0;
  }
}

function sekmeCiz() {
  const kutu = bir('[data-siparis-durumlar]');
  const secenek = [['', 'Tümü', liste.length], ...Object.entries(DURUMLAR).map(([k, d]) => [k, d.ad, liste.filter((s) => s.durum === k).length])];
  kutu.innerHTML = secenek.map(([k, ad, n]) => `
    <label><input type="radio" name="siparis-durum" value="${k}"${durum.durum === k ? ' checked' : ''}><span>${esc(ad)} <span class="siparis-sayac">${n}</span></span></label>`).join('');
}

function tabloCiz() {
  gorunen = filtrele();
  const govde = bir('[data-siparis-satirlar]');
  govde.innerHTML = gorunen.map((s) => `
    <tr data-no="${esc(s.no)}"${s.no === acikNo ? ' class="is-acik"' : ''}>
      <td><button type="button" class="siparis-no" data-siparis-ac="${esc(s.no)}">${esc(s.no)}</button><div class="tablo-alt">${esc(tarihSaat(s.tarih))}</div></td>
      <td><div class="cell-customer"><div class="cell-avatar" aria-hidden="true">${esc(kisaltma(s.musteri))}</div><div><span class="cell-strong">${esc(s.musteri)}</span><div class="tablo-alt">${esc(s.ilce)}, ${esc(s.il)}</div></div></div></td>
      <td>${s.kalemler.map((k) => `${k.adet} × ${esc(urunBul(k.urun)?.ad || k.urun)}`).join('<br>')}${s.not ? '<div class="tablo-alt">💬 Müşteri notu var</div>' : ''}</td>
      <td>${esc(s.kanal)}</td>
      <td class="sag cell-strong">${fiyat(s.toplam)}</td>
      <td>${durumRozeti(s.durum)}</td>
      <td class="sag"><button type="button" class="btn btn-outline btn-sm" data-siparis-ac="${esc(s.no)}">Ayrıntı<span class="sr-only">: ${esc(s.no)}</span></button></td>
    </tr>`).join('');

  const bos = gorunen.length === 0;
  bir('[data-siparis-bos]').hidden = !bos;
  govde.closest('.table-responsive').hidden = bos;
  bir('[data-siparis-sayi]').textContent = gorunen.length === liste.length
    ? `${liste.length} sipariş`
    : `Gösterilen: ${gorunen.length} / ${liste.length} sipariş`;
}

function hepsiniCiz() {
  ozetCiz();
  sekmeCiz();
  tabloCiz();
}

// ── Ayrıntı çekmecesi ───────────────────────────────────────────────────────
function akisCiz(s) {
  const ci = s.durum === 'iade' ? DURUM_AKISI.length : DURUM_AKISI.indexOf(s.durum);
  return `<ol class="order-timeline siparis-akis" aria-label="Durum akışı">${DURUM_AKISI.map((k, i) => {
    const tamam = i < ci || (i === ci && k === 'teslim');
    const simdiki = i === ci && !tamam;
    const zaman = i === 0 ? s.tarih : s.gecmis[k];
    const meta = zaman ? tarihSaat(zaman) : simdiki ? 'şu an' : 'bekliyor';
    const sr = tamam ? 'tamamlandı' : simdiki ? 'şu anki adım' : 'bekliyor';
    return `<li class="step${tamam ? ' done' : ''}${simdiki ? ' active' : ''}"${simdiki ? ' aria-current="step"' : ''}><div class="dot" aria-hidden="true"></div><div><div class="label">${esc(DURUMLAR[k].ad)}</div><div class="meta">${esc(meta)}<span class="sr-only"> (${sr})</span></div></div></li>`;
  }).join('')}</ol>`;
}

function takipNoUret(firma) {
  const rnd = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join('');
  return firma === 'Marmara Kargo' ? `MK${BUGUN.slice(2).replace(/-/g, '')}${rnd(4)}` : `6402${rnd(8)}`;
}

function eylemCiz(s) {
  const baslik = '<h3 class="siparis-blok__baslik" id="siparis-eylem-baslik" tabindex="-1">Sıradaki adım</h3>';
  if (s.durum === 'yeni') {
    return `${baslik}
      <p>Sipariş onay bekliyor. Ürünleri stoktan ayırıp paketlemeye başlayın; müşteri "Hazırlanıyor" bilgisini görür.</p>
      <button type="button" class="btn btn-primary" data-eylem="hazirlaniyor">Hazırlamaya başla</button>`;
  }
  if (s.durum === 'hazirlaniyor') {
    const firma = KARGO_FIRMALARI[0];
    return `${baslik}
      <form class="siparis-form" data-eylem-form="kargoda" novalidate data-demo-submit="false">
        <div class="form-row siparis-form__satir">
          <div class="form-group">
            <label class="form-label" for="kargo-firma">Kargo firması</label>
            <select class="form-control" id="kargo-firma" name="firma">${KARGO_FIRMALARI.map((f) => `<option>${esc(f)}</option>`).join('')}</select>
          </div>
          <div class="form-group">
            <label class="form-label" for="kargo-takip">Takip numarası</label>
            <input class="form-control cell-mono" id="kargo-takip" name="takip" value="${takipNoUret(firma)}" required minlength="8" maxlength="20" aria-describedby="kargo-takip-yardim">
            <div class="form-help" id="kargo-takip-yardim">Kargo fişindeki numara (göstermelik olarak üretildi).</div>
          </div>
        </div>
        <p class="tablo-alt">16:00'ya kadar kargoya verilen paket aynı gün yola çıkar. ${esc(s.il)} için tahmini teslim: ${teslimSuresi(s.il)}.</p>
        <button type="submit" class="btn btn-primary">Kargoya ver</button>
      </form>`;
  }
  if (s.durum === 'kargoda') {
    return `${baslik}
      <p>Paket <strong>${esc(s.gonderi?.firma || '')}</strong> ile yolda. ${esc(s.il)} için tahmini teslim süresi: ${teslimSuresi(s.il)}.</p>
      <button type="button" class="btn btn-primary" data-eylem="teslim">Teslim edildi olarak işaretle</button>`;
  }
  if (s.durum === 'teslim') {
    const sonGun = gunEkle(s.gecmis.teslim || s.tarih, IADE_SURESI_GUN);
    const doldu = sonGun < new Date(BUGUN);
    if (doldu) {
      return `${baslik}<p>Sipariş tamamlandı. ${IADE_SURESI_GUN} günlük iade süresi ${tarihKisa(sonGun)} tarihinde doldu.</p>`;
    }
    return `${baslik}
      <p>Sipariş tamamlandı. İade / değişim hakkı ${IADE_SURESI_GUN} gün: son gün <strong>${tarihKisa(sonGun)}</strong>.</p>
      <details class="siparis-iade">
        <summary>İade / değişim kaydı aç</summary>
        <form class="siparis-form" data-eylem-form="iade" novalidate data-demo-submit="false">
          <div class="form-row siparis-form__satir">
            <div class="form-group">
              <label class="form-label" for="iade-sebep">Sebep</label>
              <select class="form-control" id="iade-sebep" name="sebep">${IADE_SEBEPLERI.map((x) => `<option>${esc(x)}</option>`).join('')}</select>
            </div>
            <div class="form-group">
              <label class="form-label" for="iade-cozum">Çözüm</label>
              <select class="form-control" id="iade-cozum" name="cozum">${COZUMLER.map((x) => `<option>${esc(x)}</option>`).join('')}</select>
            </div>
          </div>
          <button type="submit" class="btn btn-danger">İade kaydını aç</button>
        </form>
      </details>`;
  }
  return '';
}

function iadeKutusu(s) {
  if (s.durum !== 'iade' || !s.iade) {return '';}
  const talep = talepler.find((t) => t.no === s.iade.talep);
  return `
    <div class="siparis-uyari" role="note">
      <strong>İade / değişim süreci açık</strong>
      <div class="order-info-row"><span class="label">Sebep</span><span class="value">${esc(s.iade.sebep)}</span></div>
      <div class="order-info-row"><span class="label">Çözüm</span><span class="value">${esc(s.iade.cozum)}</span></div>
      ${talep ? `<div class="order-info-row"><span class="label">Müşteri talebi</span><a class="value" href="mesajlar.html">${esc(talep.no)} — ${esc(talep.baslik)}</a></div>` : ''}
    </div>`;
}

function ayrintiCiz(s) {
  const musteriSip = liste.filter((x) => x.musteri === s.musteri);
  const harcama = musteriSip.filter((x) => x.durum !== 'iade').reduce((t, x) => t + x.toplam, 0);
  bir('#siparis-cekmece-baslik').innerHTML = `Sipariş ${esc(s.no)} ${durumRozeti(s.durum)}`;

  bir('[data-siparis-ayrinti]').innerHTML = `
    <p class="tablo-alt siparis-tarih">${esc(tarihUzun(s.tarih))} · ${esc(s.kanal)}</p>
    ${iadeKutusu(s)}
    ${akisCiz(s)}

    ${s.durum !== 'iade' ? `<section class="siparis-blok siparis-blok--eylem" aria-labelledby="siparis-eylem-baslik">${eylemCiz(s)}</section>` : ''}

    <section class="siparis-blok" aria-labelledby="sb-urunler">
      <h3 class="siparis-blok__baslik" id="sb-urunler">Ürünler · ${s.kalemler.reduce((t, k) => t + k.adet, 0)} adet</h3>
      <table class="table siparis-kalemler">
        <caption class="sr-only">Sipariş kalemleri ve tutar</caption>
        <thead><tr><th scope="col">Ürün</th><th scope="col" class="sag">Adet</th><th scope="col" class="sag">Tutar</th></tr></thead>
        <tbody>${s.kalemler.map((k) => {
    const u = urunBul(k.urun);
    return `<tr><td><div class="cell-customer"><img src="${import.meta.env.BASE_URL}images/${esc(u?.gorseller?.[0]?.src || '')}" alt="" width="40" height="30"><div><div class="cell-strong">${esc(u?.ad || k.urun)}</div><div class="tablo-alt">${fiyat(u?.fiyat || 0)} / adet</div></div></div></td><td class="sag">${k.adet}</td><td class="sag cell-strong">${fiyat((u?.fiyat || 0) * k.adet)}</td></tr>`;
  }).join('')}</tbody>
        <tfoot>
          <tr><th scope="row" colspan="2">Ara toplam</th><td class="sag">${fiyat(s.ara)}</td></tr>
          <tr><th scope="row" colspan="2">Kargo${s.kargo === 0 ? ` <span class="tablo-alt">(${fiyat(UCRETSIZ_KARGO_ESIGI)} üzeri ücretsiz)</span>` : ''}</th><td class="sag">${s.kargo === 0 ? 'Ücretsiz' : fiyat(s.kargo)}</td></tr>
          <tr class="siparis-toplam"><th scope="row" colspan="2">Toplam</th><td class="sag">${fiyat(s.toplam)}</td></tr>
        </tfoot>
      </table>
    </section>

    ${s.not ? `<section class="siparis-blok" aria-labelledby="sb-not"><h3 class="siparis-blok__baslik" id="sb-not">Müşteri notu</h3><blockquote class="siparis-not">${esc(s.not)}</blockquote></section>` : ''}

    <section class="siparis-blok" aria-labelledby="sb-musteri">
      <h3 class="siparis-blok__baslik" id="sb-musteri">Müşteri</h3>
      <div class="cell-customer siparis-musteri">
        <div class="cell-avatar" aria-hidden="true">${esc(kisaltma(s.musteri))}</div>
        <div><div class="cell-strong">${esc(s.musteri)}</div><div class="tablo-alt">${musteriSip.length} sipariş · toplam ${fiyat(harcama)}</div></div>
      </div>
      <div class="order-info-row"><span class="label">Teslimat</span><span class="value">${esc(s.ilce)}, ${esc(s.il)}</span></div>
      ${musteriSip.length > 1 ? `<button type="button" class="btn btn-outline btn-sm" data-musteri-ara="${esc(s.musteri)}">Bu müşterinin tüm siparişleri</button>` : ''}
    </section>

    <section class="siparis-blok" aria-labelledby="sb-odeme">
      <h3 class="siparis-blok__baslik" id="sb-odeme">Ödeme ve kargo</h3>
      <div class="order-info-row"><span class="label">Satış kanalı</span><span class="value">${esc(s.kanal)}</span></div>
      <div class="order-info-row"><span class="label">Ödeme</span><span class="value">${esc(ODEME[s.kanal] || '—')}</span></div>
      <div class="order-info-row"><span class="label">Kargo firması</span><span class="value">${esc(s.gonderi?.firma || 'henüz verilmedi')}</span></div>
      <div class="order-info-row"><span class="label">Takip no</span><span class="value cell-mono">${esc(s.gonderi?.takip || '—')}</span></div>
    </section>

    <section class="siparis-blok" aria-labelledby="sb-notlar">
      <h3 class="siparis-blok__baslik" id="sb-notlar">Ekip notları</h3>
      <ul class="activity-list siparis-notlar" data-not-liste>${notlarHtml(s)}</ul>
      <form class="siparis-form" data-not-form novalidate data-demo-submit="false">
        <label class="sr-only" for="siparis-not">Ekibe not</label>
        <textarea class="form-control" id="siparis-not" name="not" rows="2" maxlength="300" placeholder="Ekibe not ekle (ör. 'Hediye paketi yapıldı')"></textarea>
        <button type="submit" class="btn btn-outline btn-sm">Not ekle</button>
      </form>
    </section>`;

  // Önceki / sonraki düğmeleri — görünen liste sırasına göre
  const i = gorunen.findIndex((x) => x.no === s.no);
  bir('[data-siparis-onceki]').disabled = i <= 0;
  bir('[data-siparis-sonraki]').disabled = i === -1 || i >= gorunen.length - 1;
}

function notlarHtml(s) {
  if (!s.notlar.length) {return '<li class="activity-item tablo-alt">Henüz not yok.</li>';}
  return s.notlar.map((n) => `
    <li class="activity-item"><div class="activity-avatar cell-avatar" aria-hidden="true">${esc(PANEL.kullanici.bas)}</div>
      <div><div class="activity-body"><strong>${esc(PANEL.kullanici.ad)}</strong> ${esc(n.metin)}</div><div class="activity-time">${esc(tarihSaat(n.zaman))}</div></div></li>`).join('');
}

// ── Çekmeceyi aç / kapat (odak yönetimi, Esc, arka plan inert) ──────────────
const cekmece = () => bir('[data-siparis-cekmece]');
const perde = () => bir('[data-siparis-perde]');
const arkaPlan = () => [...document.body.children].filter((el) => !el.matches('[data-siparis-cekmece], [data-siparis-perde], .toast-host, script'));

function ac(no, tetik) {
  const s = bul(no);
  if (!s) {return;}
  if (!acikNo) {tetikleyen = tetik || document.activeElement;}
  acikNo = no;
  ayrintiCiz(s);
  const c = cekmece();
  c.hidden = false;
  c.getBoundingClientRect(); // geçiş animasyonu için
  c.classList.add('open');
  perde().classList.add('open');
  arkaPlan().forEach((el) => { el.inert = true; });
  document.documentElement.classList.add('cekmece-acik');
  window.history.replaceState(null, '', `#${no}`);
  document.querySelectorAll('[data-siparis-satirlar] tr').forEach((tr) => tr.classList.toggle('is-acik', tr.dataset.no === no));
  bir('[data-siparis-kapat]', c).focus();
}

function kapat() {
  if (!acikNo) {return;}
  const no = acikNo;
  acikNo = '';
  const c = cekmece();
  c.classList.remove('open');
  perde().classList.remove('open');
  arkaPlan().forEach((el) => { el.inert = false; });
  document.documentElement.classList.remove('cekmece-acik');
  setTimeout(() => { if (!acikNo) {c.hidden = true;} }, 260);
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
  document.querySelectorAll('[data-siparis-satirlar] tr.is-acik').forEach((tr) => tr.classList.remove('is-acik'));
  const hedef = tetikleyen?.isConnected ? tetikleyen : document.querySelector(`[data-siparis-ac="${no}"]`);
  hedef?.focus();
  tetikleyen = null;
}

// ── Durum değişikliği ───────────────────────────────────────────────────────
function durumDegistir(s, yeni, ek = {}) {
  s.durum = yeni;
  s.gecmis[yeni] = simdi();
  if (ek.gonderi) {s.gonderi = ek.gonderi;}
  if (ek.iade) {s.iade = ek.iade;}
  hepsiniCiz();
  ayrintiCiz(s);
  showToast(`${s.no}: ${DURUMLAR[yeni].ad}`, { variant: 'success' });
  // Eylem düğmesi kayboldu → odak kaybolmasın
  (bir('#siparis-eylem-baslik') || bir('#siparis-cekmece-baslik')).focus?.();
}

function hataGoster(alan, mesaj) {
  alan.setAttribute('aria-invalid', 'true');
  alan.classList.add('is-invalid');
  let h = alan.parentElement.querySelector('.form-error');
  if (!h) {
    h = document.createElement('div');
    h.className = 'form-error';
    h.id = `${alan.id}-hata`;
    alan.parentElement.appendChild(h);
    alan.setAttribute('aria-describedby', `${alan.getAttribute('aria-describedby') || ''} ${h.id}`.trim());
  }
  h.textContent = mesaj;
  alan.focus();
}

// ── CSV dışa aktarma (görünen liste; Excel için ; ayraç ve UTF-8 BOM) ───────
function csvIndir() {
  const para = (n) => n.toFixed(2).replace('.', ',');
  const hucre = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const satirlar = [
    ['Sipariş no', 'Tarih', 'Müşteri', 'İlçe', 'İl', 'Kanal', 'Ödeme', 'Ürünler', 'Ara toplam', 'Kargo', 'Toplam', 'Durum', 'Kargo firması', 'Takip no'],
    ...gorunen.map((s) => [
      s.no, s.tarih.replace('T', ' '), s.musteri, s.ilce, s.il, s.kanal, ODEME[s.kanal],
      s.kalemler.map((k) => `${k.adet} x ${urunBul(k.urun)?.ad || k.urun}`).join(', '),
      para(s.ara), para(s.kargo), para(s.toplam), DURUMLAR[s.durum].ad, s.gonderi?.firma, s.gonderi?.takip
    ])
  ];
  const metin = String.fromCharCode(0xfeff) + `${satirlar.map((r) => r.map(hucre).join(';')).join('\r\n')}`;
  const url = URL.createObjectURL(new Blob([metin], { type: 'text/csv;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `siparisler-${BUGUN}.csv` });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast(`${gorunen.length} sipariş CSV olarak indirildi`, { variant: 'success' });
}

// ── Başlat ──────────────────────────────────────────────────────────────────
export function initSiparisler() {
  const p = new URLSearchParams(window.location.search);
  if (p.get('durum') in DURUMLAR) {durum.durum = p.get('durum');}
  if (p.get('ara')) {durum.ara = p.get('ara');}
  const araKutusu = bir('[data-siparis-ara]');
  araKutusu.value = durum.ara;
  hepsiniCiz();

  // Filtreler
  bir('[data-siparis-durumlar]').addEventListener('change', (e) => {
    durum.durum = e.target.value;
    tabloCiz();
  });
  araKutusu.addEventListener('input', () => {
    durum.ara = araKutusu.value;
    tabloCiz();
  });
  bir('[data-siparis-kanal]').addEventListener('change', (e) => {
    durum.kanal = e.target.value;
    tabloCiz();
  });
  bir('[data-siparis-sira]').addEventListener('change', (e) => {
    durum.sira = e.target.value;
    tabloCiz();
  });
  bir('[data-siparis-temizle]').addEventListener('click', () => {
    Object.assign(durum, { durum: '', ara: '', kanal: '' });
    araKutusu.value = '';
    bir('[data-siparis-kanal]').value = '';
    sekmeCiz();
    tabloCiz();
    araKutusu.focus();
  });
  bir('[data-siparis-csv]').addEventListener('click', csvIndir);

  // Tablo: düğmeler + satıra fareyle tıklama
  bir('[data-siparis-satirlar]').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-siparis-ac]');
    if (btn) {
      ac(btn.dataset.siparisAc, btn);
      return;
    }
    const tr = e.target.closest('tr[data-no]');
    if (tr && !window.getSelection()?.toString()) {ac(tr.dataset.no, tr.querySelector('[data-siparis-ac]'));}
  });

  // Çekmece
  const c = cekmece();
  c.querySelectorAll('[data-siparis-kapat]').forEach((b) => b.addEventListener('click', kapat));
  perde().addEventListener('click', kapat);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && acikNo) {kapat();}
  });
  const komsu = (fark) => {
    const i = gorunen.findIndex((x) => x.no === acikNo);
    const hedef = gorunen[i + fark];
    if (hedef) {
      ac(hedef.no);
      c.querySelector('.drawer-body').scrollTop = 0;
      bir(fark < 0 ? '[data-siparis-onceki]' : '[data-siparis-sonraki]', c).focus();
    }
  };
  bir('[data-siparis-onceki]', c).addEventListener('click', () => komsu(-1));
  bir('[data-siparis-sonraki]', c).addEventListener('click', () => komsu(1));

  const govde = bir('[data-siparis-ayrinti]', c);
  govde.addEventListener('click', (e) => {
    const s = bul(acikNo);
    const eylem = e.target.closest('[data-eylem]');
    if (s && eylem) {durumDegistir(s, eylem.dataset.eylem);}
    const musteri = e.target.closest('[data-musteri-ara]');
    if (musteri) {
      durum.ara = musteri.dataset.musteriAra;
      durum.durum = '';
      araKutusu.value = durum.ara;
      sekmeCiz();
      tabloCiz();
      tetikleyen = araKutusu;
      kapat();
    }
  });
  govde.addEventListener('change', (e) => {
    // Firma değişince takip numarası o firmanın biçiminde yeniden üretilir
    if (e.target.name === 'firma') {
      const takip = govde.querySelector('[name="takip"]');
      takip.value = takipNoUret(e.target.value);
    }
  });
  govde.addEventListener('submit', (e) => {
    e.preventDefault();
    const s = bul(acikNo);
    if (!s) {return;}
    const f = e.target;
    if (f.matches('[data-eylem-form="kargoda"]')) {
      const takip = f.elements.takip;
      const deger = takip.value.trim();
      if (deger.length < 8) {
        hataGoster(takip, 'Takip numarası en az 8 karakter olmalı.');
        return;
      }
      durumDegistir(s, 'kargoda', { gonderi: { firma: f.elements.firma.value, takip: deger } });
    } else if (f.matches('[data-eylem-form="iade"]')) {
      durumDegistir(s, 'iade', { iade: { sebep: f.elements.sebep.value, cozum: f.elements.cozum.value, talep: '' } });
    } else if (f.matches('[data-not-form]')) {
      const alan = f.elements.not;
      const metin = alan.value.trim();
      if (!metin) {
        hataGoster(alan, 'Boş not eklenemez.');
        return;
      }
      s.notlar.push({ metin, zaman: simdi() });
      bir('[data-not-liste]', govde).innerHTML = notlarHtml(s);
      alan.value = '';
      alan.removeAttribute('aria-invalid');
      alan.classList.remove('is-invalid');
      f.querySelector('.form-error')?.remove();
      showToast('Not eklendi', { variant: 'success' });
    }
  });

  // Doğrudan bağlantı: #EA-10496
  const hashAc = () => {
    const no = decodeURIComponent(window.location.hash.slice(1));
    if (no && bul(no) && no !== acikNo) {ac(no, bir(`[data-siparis-ac="${no}"]`));}
  };
  window.addEventListener('hashchange', hashAc);
  hashAc();
}
