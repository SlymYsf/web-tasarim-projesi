// ─────────────────────────────────────────────────────────────────────────────
//  ÜRÜN KARTLARI ve ÜRÜN DETAY SAYFASI
//
//  <div data-urunler>                          → tüm ürünler
//  <div data-urunler data-one-cikan>           → öne çıkanlar (ana sayfa)
//  <div data-urunler data-kategori="el-yapimi">→ bir kategori
//  <div data-urun-detay>                       → urun-detay.html?id=<ürün id>
//
//  İster (detay): ürün özellikleri, açıklaması, ÜCRETİ ve GÖRSELLERİ.
// ─────────────────────────────────────────────────────────────────────────────

import { showToast } from '../../../v4/toast.js';
import {
  urunler, urunBul, urunUrl, oneCikanlar, kategoriUrunleri, kategoriAdi, kategoriUrl,
  gorselUrl, fiyat, esc, indirimYuzdesi, sayfaUrl
} from '../data.js';
import { SITE } from '../site-config.js';

const yildiz = (puan) =>
  `<span class="puan" aria-label="5 üzerinden ${String(puan).replace('.', ',')} puan">${'★'.repeat(Math.round(puan))}<span class="puan__bos">${'★'.repeat(5 - Math.round(puan))}</span></span>`;

function stokDurumu(u) {
  if (u.stok <= 0) {return '<span class="stok stok--yok">Tükendi · siparişle üretilir</span>';}
  if (u.stok <= 5) {return `<span class="stok stok--az">Son ${u.stok} adet</span>`;}
  return '<span class="stok stok--var">Stokta</span>';
}

export function kartHtml(u) {
  const ind = indirimYuzdesi(u);
  return `
  <li>
    <a class="urun-kart" href="${urunUrl(u)}">
      <span class="urun-kart__gorsel">
        <img src="${gorselUrl(u.gorseller[0].src)}" alt="${esc(u.gorseller[0].alt)}" width="800" height="600" loading="lazy">
        ${ind ? `<span class="badge-discount urun-kart__rozet">%${ind}</span>` : ''}
      </span>
      <span class="urun-kart__govde">
        <span class="urun-kart__kat">${esc(kategoriAdi(u.kategori))}</span>
        <span class="urun-kart__ad">${esc(u.ad)}</span>
        <span class="urun-kart__alt">
          <span class="urun-kart__fiyat"><strong>${fiyat(u.fiyat)}</strong>${u.eskiFiyat ? ` <s>${fiyat(u.eskiFiyat)}</s>` : ''}</span>
          ${yildiz(u.puan)}
        </span>
      </span>
    </a>
  </li>`;
}

export function initUrunListesi(root) {
  if (!root || root.dataset.bound) {return;}
  root.dataset.bound = '1';
  const liste = 'oneCikan' in root.dataset
    ? oneCikanlar()
    : root.dataset.kategori
      ? kategoriUrunleri(root.dataset.kategori)
      : urunler;
  root.innerHTML = liste.length
    ? `<ul class="urun-grid">${liste.map(kartHtml).join('')}</ul>`
    : '<p class="bos-durum">Bu kategoride henüz ürün yok.</p>';
}

// ── Detay ───────────────────────────────────────────────────────────────────

function bulunamadi(root) {
  const lead = document.querySelector('.page-hero__lead');
  if (lead) {lead.textContent = 'Bu bağlantıya ait bir ürün bulunamadı.';}
  root.innerHTML = `
    <div class="bos-durum">
      <h2>Ürün bulunamadı</h2>
      <p>Aradığınız ürün kaldırılmış ya da bağlantı hatalı olabilir.</p>
      <a class="btn btn-primary btn-lg" href="${sayfaUrl('urunlerimiz/index.html')}">Tüm ürünlere dön</a>
    </div>`;
}

export function initUrunDetay(root) {
  if (!root || root.dataset.bound) {return;}
  root.dataset.bound = '1';

  const id = new URLSearchParams(location.search).get('id');
  const u = urunBul(id);
  if (!u) { bulunamadi(root); return; }

  // Sayfa başlığı, breadcrumb ve sekme adı ürüne göre
  document.title = `${u.ad} | ${SITE.brand}`;
  const h1 = document.querySelector('.page-hero__title');
  if (h1) {h1.textContent = u.ad;}
  const lead = document.querySelector('.page-hero__lead');
  if (lead) {lead.textContent = u.kisa;}
  const sonCrumb = document.querySelector('.breadcrumb [aria-current="page"]');
  if (sonCrumb) {
    // Ana Sayfa › Ürünlerimiz › <Kategori> › <Ürün>
    const li = document.createElement('li');
    li.innerHTML = `<a href="${kategoriUrl(u.kategori)}">${esc(kategoriAdi(u.kategori))}</a>`;
    sonCrumb.closest('li').before(li);
    sonCrumb.textContent = u.ad;
  }

  const ind = indirimYuzdesi(u);
  const benzerler = urunler.filter((x) => x.id !== u.id && x.kategori === u.kategori)
    .concat(urunler.filter((x) => x.id !== u.id && x.kategori !== u.kategori))
    .slice(0, 3);

  root.innerHTML = `
  <div class="urun-detay">
    <div class="galeri">
      <div class="galeri__ana">
        <img src="${gorselUrl(u.gorseller[0].src)}" alt="${esc(u.gorseller[0].alt)}" width="800" height="600" data-galeri-ana>
        ${ind ? `<span class="badge-discount galeri__rozet">%${ind} indirim</span>` : ''}
      </div>
      <div class="galeri__kucukler" role="group" aria-label="Ürün görselleri">
        ${u.gorseller.map((g, i) => `
          <button type="button" class="galeri__kucuk${i === 0 ? ' is-active' : ''}" data-gorsel="${i}" aria-label="${i + 1}. görseli göster" aria-pressed="${i === 0}">
            <img src="${gorselUrl(g.src)}" alt="" width="800" height="600" loading="lazy">
          </button>`).join('')}
      </div>
    </div>

    <div class="urun-bilgi">
      <a class="urun-bilgi__kat" href="${kategoriUrl(u.kategori)}">${esc(kategoriAdi(u.kategori))}</a>
      <p class="urun-bilgi__puan">${yildiz(u.puan)} <span>${String(u.puan).replace('.', ',')} · ${u.yorumSayisi} değerlendirme</span></p>

      <p class="urun-bilgi__fiyat">
        <strong>${fiyat(u.fiyat)}</strong>
        ${u.eskiFiyat ? `<s><span class="sr-only">Eski fiyat: </span>${fiyat(u.eskiFiyat)}</s>` : ''}
        ${ind ? `<span class="badge-discount">%${ind} indirim</span>` : ''}
      </p>
      <p class="urun-bilgi__kdv">KDV dahil · 750 TL üzeri kargo ücretsiz</p>
      <p>${stokDurumu(u)}</p>

      <p class="urun-bilgi__kisa">${esc(u.kisa)}</p>

      <form class="sepet-form" data-sepet data-demo-submit="false" novalidate>
        <label for="adet">Adet</label>
        <div class="adet">
          <button type="button" data-adet="-1" aria-label="Adedi azalt">−</button>
          <input id="adet" name="adet" type="number" inputmode="numeric" min="1" max="${Math.max(1, u.stok)}" value="1">
          <button type="button" data-adet="1" aria-label="Adedi artır">+</button>
        </div>
        <button type="submit" class="btn btn-primary btn-lg"${u.stok <= 0 ? ' disabled' : ''}>Sepete ekle</button>
        <a class="btn btn-outline btn-lg" href="${sayfaUrl('iletisim.html')}">Soru sor</a>
      </form>

      <ul class="guven">
        <li>🧶 Elde, küçük partilerle üretilir</li>
        <li>📦 Özenli, plastiksiz paketleme</li>
        <li>↩️ 14 gün içinde koşulsuz iade</li>
      </ul>
    </div>
  </div>

  <div class="urun-sekmeler">
    <section aria-labelledby="h-aciklama">
      <h2 class="site-section__title" id="h-aciklama">Ürün açıklaması</h2>
      ${u.aciklama.map((p) => `<p>${esc(p)}</p>`).join('')}
    </section>
    <section aria-labelledby="h-ozellik">
      <h2 class="site-section__title" id="h-ozellik">Özellikler</h2>
      <table class="ozellik-tablo">
        <caption class="sr-only">${esc(u.ad)} özellikleri</caption>
        <tbody>${u.ozellikler.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody>
      </table>
    </section>
  </div>

  <section class="benzer" aria-labelledby="h-benzer">
    <h2 class="site-section__title" id="h-benzer">Bunlar da ilginizi çekebilir</h2>
    <ul class="urun-grid">${benzerler.map(kartHtml).join('')}</ul>
  </section>`;

  // Galeri
  const ana = root.querySelector('[data-galeri-ana]');
  root.querySelector('.galeri__kucukler').addEventListener('click', (e) => {
    const b = e.target.closest('[data-gorsel]');
    if (!b) {return;}
    const g = u.gorseller[Number(b.dataset.gorsel)];
    ana.classList.add('is-changing');
    setTimeout(() => {
      ana.src = gorselUrl(g.src);
      ana.alt = g.alt;
      ana.classList.remove('is-changing');
    }, 150);
    root.querySelectorAll('.galeri__kucuk').forEach((k) => {
      const on = k === b;
      k.classList.toggle('is-active', on);
      k.setAttribute('aria-pressed', String(on));
    });
  });

  // Adet + sepete ekle (göstermelik — sunucuya istek yok)
  const form = root.querySelector('[data-sepet]');
  const adet = form.querySelector('#adet');
  const sinirla = () => {
    const max = Number(adet.max);
    adet.value = Math.min(max, Math.max(1, Math.round(Number(adet.value) || 1)));
  };
  form.addEventListener('click', (e) => {
    const b = e.target.closest('[data-adet]');
    if (!b) {return;}
    adet.value = Number(adet.value) + Number(b.dataset.adet);
    sinirla();
  });
  adet.addEventListener('change', sinirla);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    sinirla();
    showToast(`${adet.value} × ${u.ad} sepete eklendi (göstermelik mağaza)`, { variant: 'success', duration: 3200 });
  });
}
