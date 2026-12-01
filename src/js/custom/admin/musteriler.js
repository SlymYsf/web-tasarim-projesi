// ─────────────────────────────────────────────────────────────────────────────
//  MÜŞTERİLER MODÜLÜ (admin/musteriler.html)
//
//  • Kartlar: şablonun .contact-card bileşeni; etiket sekmeleri (sayılarıyla),
//    arama, sıralama, özet kartları, CSV dışa aktarma.
//  • Etiketler elle yazılmaz, veriden hesaplanır (veri.js → musteriOzeti):
//    sadık = 3+ sipariş · yeni = ilk siparişi son 30 günde ·
//    sorunlu = iade edilen sipariş ya da açık şikayet.
//  • Ayrıntı (drawer): iletişim, sipariş geçmişi (Siparişler modülüne bağlı),
//    vitrinden gelen talepler, ekip notları.
//
//  Doğrudan bağlantı: musteriler.html#selin-aydin · ön filtre: ?etiket=sadik
// ─────────────────────────────────────────────────────────────────────────────

import { showToast } from '../../../v4/toast.js';
import ist from '../../../data/istatistikler.json';
import { SITE } from '../site-config.js';
import {
  musteriler, ETIKETLER, etiketRozeti, BUGUN, fiyat, tarihSaat, esc, kisaltma,
  sadelestir, durumRozeti, TALEP_TURU, statKart
} from './veri.js';
import { cekmeceKur, hataGoster, hataTemizle, notlarHtml, csvIndir, csvPara, simdi } from './ortak.js';

const liste = musteriler.map((m) => ({ ...m, notlar: [...m.notlar] }));
const bul = (id) => liste.find((m) => m.id === id);

const durum = { etiket: '', ara: '', sira: 'son' };
let gorunen = [];
let acikId = '';
let cekmece = null;

const bir = (sec, kok = document) => kok.querySelector(sec);
const tamSayiTL = (n) => new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 }).format(n);
const tarihUzunGun = (iso) => new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso));
const tarihKisa = (iso) => (iso ? new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short' }).format(new Date(iso)) : '—');
const TALEP_SINIF = { sikayet: 'status-red', oneri: 'status-green', soru: 'status-blue' };

// Rakamlarla sayfasıyla aynı kaynak (tüm müşteri kayıtları)
const sayac = (etiket) => ist.gruplar.flatMap((g) => g.sayaclar).find((s) => s.etiket === etiket);

// ── Filtreleme ──────────────────────────────────────────────────────────────
function filtrele() {
  const q = sadelestir(durum.ara.trim());
  const qRakam = durum.ara.replace(/\D/g, '');
  const sonuc = liste.filter((m) =>
    (!durum.etiket || m.etiketler.includes(durum.etiket)) &&
    (!q || sadelestir([m.ad, m.il, m.ilce, m.eposta].join(' ')).includes(q) ||
      (qRakam.length >= 3 && m.telefon.replace(/\D/g, '').includes(qRakam)))
  );
  const sirala = {
    son: (a, b) => b.sonSiparis.localeCompare(a.sonSiparis),
    harcama: (a, b) => b.harcama - a.harcama,
    siparis: (a, b) => b.siparisSayisi - a.siparisSayisi || b.harcama - a.harcama,
    ad: (a, b) => a.ad.localeCompare(b.ad, 'tr')
  };
  return sonuc.sort(sirala[durum.sira] || sirala.son);
}

// ── Çizim ───────────────────────────────────────────────────────────────────
function ozetCiz() {
  const toplam = sayac('Müşteri');
  const tekrar = sayac('Tekrar sipariş oranı');
  const yeni = liste.filter((m) => m.etiketler.includes('yeni')).length;
  const sadik = liste.filter((m) => m.etiketler.includes('sadik')).length;
  const ortDeger = liste.reduce((t, m) => t + m.harcama, 0) / liste.length;
  bir('[data-musteri-ozet]').innerHTML = [
    statKart({ etiket: 'Toplam müşteri', deger: toplam ? toplam.deger.toLocaleString('tr-TR') : '—', alt: 'tüm kayıtlar · "Rakamlarla" ile aynı', ikonAd: 'kisi', renk: 'blue' }),
    statKart({ etiket: 'Bu ay sipariş veren', deger: liste.length, alt: `${yeni} tanesi yeni müşteri`, ikonAd: 'siparis', renk: 'purple' }),
    statKart({ etiket: 'Sadık müşteri', deger: sadik, alt: `bu listede · tüm kayıtlarda tekrar oranı %${tekrar?.deger ?? '—'}`, ikonAd: 'kalp', renk: 'green' }),
    statKart({ etiket: 'Ort. müşteri değeri', deger: tamSayiTL(ortDeger), alt: 'müşteri başına toplam harcama', ikonAd: 'ciro', renk: 'yellow' })
  ].join('');
}

function sekmeCiz() {
  const secenek = [['', 'Tümü', liste.length], ...Object.entries(ETIKETLER).map(([k, e]) => [k, e.ad, liste.filter((m) => m.etiketler.includes(k)).length])];
  bir('[data-musteri-etiketler]').innerHTML = secenek.map(([k, ad, n]) => `
    <label><input type="radio" name="musteri-etiket" value="${k}"${durum.etiket === k ? ' checked' : ''}><span>${esc(ad)} <span class="siparis-sayac">${n}</span></span></label>`).join('');
}

function kartlariCiz() {
  gorunen = filtrele();
  const kutu = bir('[data-musteri-kartlar]');
  kutu.innerHTML = gorunen.map((m) => `
    <li class="contact-card musteri-kart${m.id === acikId ? ' is-acik' : ''}" data-id="${esc(m.id)}">
      <div class="av cell-avatar" aria-hidden="true">${esc(kisaltma(m.ad))}</div>
      <h3 class="name"><button type="button" class="musteri-ad" data-musteri-ac="${esc(m.id)}">${esc(m.ad)}</button></h3>
      <div class="role">${esc(m.ilce)}, ${esc(m.il)} · son sipariş ${esc(tarihKisa(m.sonSiparis))}</div>
      <div class="musteri-etiketler">${m.etiketler.length ? m.etiketler.map(etiketRozeti).join('') : '<span class="tablo-alt">Etiket yok</span>'}</div>
      <dl class="stats">
        <div><dt>Sipariş</dt><dd>${m.siparisSayisi}</dd></div>
        <div><dt>Harcama</dt><dd>${tamSayiTL(m.harcama)}</dd></div>
        <div><dt>Ort. sepet</dt><dd>${tamSayiTL(m.ortSepet)}</dd></div>
      </dl>
    </li>`).join('');
  const bos = gorunen.length === 0;
  kutu.hidden = bos;
  bir('[data-musteri-bos]').hidden = !bos;
  bir('[data-musteri-sayi]').textContent = gorunen.length === liste.length
    ? `${liste.length} müşteri`
    : `Gösterilen: ${gorunen.length} / ${liste.length} müşteri`;
}

// ── Ayrıntı ─────────────────────────────────────────────────────────────────
function ayrintiCiz(m) {
  bir('#musteri-cekmece-baslik').innerHTML = `${esc(m.ad)} ${m.etiketler.map(etiketRozeti).join(' ')}`;
  const konu = encodeURIComponent(`${SITE.brand} — siparişiniz hakkında`);
  const oncekiSatir = m.onceki.siparis
    ? `<li class="musteri-gecmis__onceki">Bu listeden önce <strong>${m.onceki.siparis} sipariş</strong> · ${fiyat(m.onceki.harcama)} <span class="tablo-alt">(eski kayıtlar)</span></li>`
    : '';

  bir('[data-musteri-ayrinti]').innerHTML = `
    <div class="musteri-ust">
      <div class="cell-avatar musteri-ust__av" aria-hidden="true">${esc(kisaltma(m.ad))}</div>
      <div>
        <p class="musteri-ust__metin">${tarihUzunGun(m.ilkSiparis)} tarihinden beri müşterimiz · ilk siparişi ${esc(m.ilkKanal)} üzerinden</p>
        <div class="siparis-dugmeler">
          <a class="btn btn-primary btn-sm" href="mailto:${esc(m.eposta)}?subject=${konu}">E-posta yaz</a>
          <a class="btn btn-outline btn-sm" href="tel:${esc(m.telefon.replace(/\s/g, ''))}">Ara</a>
        </div>
      </div>
    </div>

    <dl class="stats musteri-stats">
      <div><dt>Sipariş</dt><dd>${m.siparisSayisi}</dd></div>
      <div><dt>Harcama <span class="musteri-stats__not">(iadeler hariç)</span></dt><dd>${fiyat(m.harcama)}</dd></div>
      <div><dt>Ort. sepet</dt><dd>${fiyat(m.ortSepet)}</dd></div>
    </dl>

    <section class="siparis-blok" aria-labelledby="mb-iletisim">
      <h3 class="siparis-blok__baslik" id="mb-iletisim">İletişim</h3>
      <div class="order-info-row"><span class="label">E-posta</span><a class="value" href="mailto:${esc(m.eposta)}">${esc(m.eposta)}</a></div>
      <div class="order-info-row"><span class="label">Telefon</span><span class="value">${esc(m.telefon)}</span></div>
      <div class="order-info-row"><span class="label">Teslimat</span><span class="value">${esc(m.ilce)}, ${esc(m.il)}</span></div>
      <div class="order-info-row"><span class="label">İlk sipariş</span><span class="value">${tarihUzunGun(m.ilkSiparis)} · ${esc(m.ilkKanal)}</span></div>
    </section>

    <section class="siparis-blok" aria-labelledby="mb-siparis">
      <h3 class="siparis-blok__baslik" id="mb-siparis">Sipariş geçmişi</h3>
      <ul class="musteri-gecmis">
        ${m.siparisler.map((s) => `
          <li>
            <div><a class="siparis-no" href="siparisler.html#${encodeURIComponent(s.no)}">${esc(s.no)}</a><div class="tablo-alt">${esc(tarihSaat(s.tarih))} · ${esc(s.kanal)}</div></div>
            <span class="cell-strong">${fiyat(s.toplam)}</span>
            ${durumRozeti(s.durum)}
          </li>`).join('')}
        ${oncekiSatir}
      </ul>
    </section>

    ${m.talepler.length ? `
    <section class="siparis-blok" aria-labelledby="mb-talep">
      <h3 class="siparis-blok__baslik" id="mb-talep">Talepler <span class="tablo-alt">(vitrindeki iletişim formundan)</span></h3>
      <ul class="musteri-gecmis">
        ${m.talepler.map((t) => `
          <li>
            <div><a href="mesajlar.html" class="cell-strong musteri-talep">${esc(t.baslik)}</a><div class="tablo-alt">${esc(t.no)} · ${esc(tarihSaat(t.tarih))}</div></div>
            <span class="status ${TALEP_SINIF[t.tur]}">${TALEP_TURU[t.tur]}</span>
            <span class="tablo-alt">${t.durum === 'acik' ? 'Açık' : 'Kapandı'}</span>
          </li>`).join('')}
      </ul>
    </section>` : ''}

    <section class="siparis-blok" aria-labelledby="mb-notlar">
      <h3 class="siparis-blok__baslik" id="mb-notlar">Notlar</h3>
      <ul class="activity-list siparis-notlar" data-not-liste>${notlarHtml(m.notlar)}</ul>
      <form class="siparis-form" data-not-form novalidate data-demo-submit="false">
        <label class="sr-only" for="musteri-not">Müşteri hakkında not</label>
        <textarea class="form-control" id="musteri-not" name="not" rows="2" maxlength="300" placeholder="Not ekle (ör. 'Hediye paketini çok beğendi')"></textarea>
        <button type="submit" class="btn btn-outline btn-sm">Not ekle</button>
      </form>
    </section>`;

  const i = gorunen.findIndex((x) => x.id === m.id);
  bir('[data-musteri-onceki]').disabled = i <= 0;
  bir('[data-musteri-sonraki]').disabled = i === -1 || i >= gorunen.length - 1;
}

function ac(id, tetik) {
  const m = bul(id);
  if (!m) {return;}
  acikId = id;
  ayrintiCiz(m);
  cekmece.ac(tetik);
  window.history.replaceState(null, '', `#${id}`);
  document.querySelectorAll('[data-musteri-kartlar] .musteri-kart').forEach((k) => k.classList.toggle('is-acik', k.dataset.id === id));
}

function kapandi() {
  acikId = '';
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
  document.querySelectorAll('[data-musteri-kartlar] .is-acik').forEach((k) => k.classList.remove('is-acik'));
}

function csvDisaAktar() {
  csvIndir(`musteriler-${BUGUN}.csv`, [
    ['Ad soyad', 'E-posta', 'Telefon', 'İlçe', 'İl', 'İlk sipariş', 'İlk kanal', 'Sipariş sayısı', 'Toplam harcama', 'Ortalama sepet', 'Son sipariş', 'Etiketler'],
    ...gorunen.map((m) => [
      m.ad, m.eposta, m.telefon, m.ilce, m.il, m.ilkSiparis, m.ilkKanal, m.siparisSayisi,
      csvPara(m.harcama), csvPara(m.ortSepet), m.sonSiparis.replace('T', ' '), m.etiketler.map((e) => ETIKETLER[e].ad).join(', ')
    ])
  ], `${gorunen.length} müşteri CSV olarak indirildi`);
}

// ── Başlat ──────────────────────────────────────────────────────────────────
export function initMusteriler() {
  const p = new URLSearchParams(window.location.search);
  if (p.get('etiket') in ETIKETLER) {durum.etiket = p.get('etiket');}
  const araKutusu = bir('[data-musteri-ara]');

  bir('[data-etiket-aciklama]').textContent = `Etiketler otomatik hesaplanır — ${Object.values(ETIKETLER).map((e) => `${e.ad}: ${e.aciklama}`).join(' · ')}. Notlar kaydedilmez (sunucu yok).`;
  ozetCiz();
  sekmeCiz();
  kartlariCiz();

  bir('[data-musteri-etiketler]').addEventListener('change', (e) => {
    durum.etiket = e.target.value;
    kartlariCiz();
  });
  araKutusu.addEventListener('input', () => {
    durum.ara = araKutusu.value;
    kartlariCiz();
  });
  bir('[data-musteri-sira]').addEventListener('change', (e) => {
    durum.sira = e.target.value;
    kartlariCiz();
  });
  bir('[data-musteri-temizle]').addEventListener('click', () => {
    Object.assign(durum, { etiket: '', ara: '' });
    araKutusu.value = '';
    sekmeCiz();
    kartlariCiz();
    araKutusu.focus();
  });
  bir('[data-musteri-csv]').addEventListener('click', csvDisaAktar);

  // Kart: ad düğmesi (klavye) + kartın tamamına fareyle tıklama
  bir('[data-musteri-kartlar]').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-musteri-ac]');
    const kart = e.target.closest('.musteri-kart');
    if (btn) {ac(btn.dataset.musteriAc, btn);}
    else if (kart && !window.getSelection()?.toString()) {ac(kart.dataset.id, kart.querySelector('[data-musteri-ac]'));}
  });

  const c = bir('[data-musteri-cekmece]');
  cekmece = cekmeceKur({
    cekmece: c,
    perde: bir('[data-musteri-perde]'),
    kapatSecici: '[data-musteri-kapat]',
    yedekOdak: () => bir(`[data-musteri-ac="${acikId}"]`),
    onKapat: kapandi
  });
  const komsu = (fark) => {
    const hedef = gorunen[gorunen.findIndex((x) => x.id === acikId) + fark];
    if (hedef) {
      ac(hedef.id);
      bir('.drawer-body', c).scrollTop = 0;
      bir(fark < 0 ? '[data-musteri-onceki]' : '[data-musteri-sonraki]', c).focus();
    }
  };
  bir('[data-musteri-onceki]', c).addEventListener('click', () => komsu(-1));
  bir('[data-musteri-sonraki]', c).addEventListener('click', () => komsu(1));

  const govde = bir('[data-musteri-ayrinti]', c);
  govde.addEventListener('submit', (e) => {
    e.preventDefault();
    const m = bul(acikId);
    const f = e.target;
    if (!m || !f.matches('[data-not-form]')) {return;}
    const alan = f.elements.not;
    const metin = alan.value.trim();
    if (!metin) {
      hataGoster(alan, 'Boş not eklenemez.');
      return;
    }
    m.notlar.push({ metin, zaman: simdi() });
    bir('[data-not-liste]', govde).innerHTML = notlarHtml(m.notlar);
    alan.value = '';
    hataTemizle(alan);
    showToast('Not eklendi', { variant: 'success' });
  });

  // Doğrudan bağlantı: #selin-aydin
  const hashAc = () => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (id && bul(id) && id !== acikId) {ac(id, bir(`[data-musteri-ac="${id}"]`));}
  };
  window.addEventListener('hashchange', hashAc);
  hashAc();
}

