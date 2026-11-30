// ─────────────────────────────────────────────────────────────────────────────
//  ÜRÜN SLIDER'I (ana sayfa)
//
//  İster: en az 3 ürün, belirli aralıklarla OTOMATİK ilerler, TIKLANABİLİR,
//  tıklanınca ürün detay sayfasına gider.
//
//  Erişilebilirlik (WAI-ARIA "carousel" kalıbı):
//   • Otomatik ilerleme fare üzerindeyken / klavye odağı içerideyken durur.
//   • Görünür Durdur/Oynat düğmesi vardır (WCAG 2.2.2 — hareketli içerik).
//   • Görünmeyen slaytlar `inert` → Tab ile gizli bağlantıya gidilmez.
//   • ←/→ tuşları, önceki/sonraki düğmeleri, noktalar ve dokunmatik kaydırma.
//   • "Hareketi azalt" tercihinde kayma animasyonu kapanır.
//
//  Kullanım: <section data-slider aria-label="…"></section>
// ─────────────────────────────────────────────────────────────────────────────

import { sliderUrunleri, urunUrl, gorselUrl, fiyat, esc, indirimYuzdesi, kategoriAdi } from '../data.js';

const SURE = 5000; // ms — her slaytın ekranda kalma süresi

const ikon = {
  onceki: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>',
  sonraki: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>',
  durdur: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
  oynat: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>'
};

function slaytHtml(u, i, toplam) {
  const ind = indirimYuzdesi(u);
  return `
  <div class="slide" role="group" aria-roledescription="slayt" aria-label="${i + 1} / ${toplam}" data-index="${i}">
  <a class="slide__link" href="${urunUrl(u)}">
    <div class="slide__text">
      <span class="slide__tag">${esc(u.slider.etiket)}</span>
      <h2 class="slide__title">${esc(u.slider.baslik)}</h2>
      <p class="slide__desc">${esc(u.slider.metin)}</p>
      <p class="slide__price">
        <span class="slide__product">${esc(u.ad)}</span>
        <strong>${fiyat(u.fiyat)}</strong>${u.eskiFiyat ? ` <s aria-label="Eski fiyat">${fiyat(u.eskiFiyat)}</s>` : ''}${ind ? ` <span class="badge-discount">%${ind} indirim</span>` : ''}
      </p>
      <span class="slide__cta">Ürünü incele <span aria-hidden="true">→</span></span>
    </div>
    <figure class="slide__media">
      <img src="${gorselUrl(u.gorseller[0].src)}" alt="${esc(u.gorseller[0].alt)}" width="800" height="600" ${i === 0 ? 'fetchpriority="high"' : 'loading="lazy"'}>
      <figcaption class="slide__cat">${esc(kategoriAdi(u.kategori))}</figcaption>
    </figure>
  </a>
  </div>`;
}

export function initSlider(root) {
  if (!root || root.dataset.bound) {return;}
  root.dataset.bound = '1';

  const items = sliderUrunleri();
  if (!items.length) {return;}

  root.classList.add('slider');
  root.setAttribute('aria-roledescription', 'slayt gösterisi');
  root.innerHTML = `
    <div class="slider__viewport">
      <div class="slider__track" aria-live="off">${items.map((u, i) => slaytHtml(u, i, items.length)).join('')}</div>
    </div>
    <div class="slider__controls site-container">
      <button type="button" class="slider__btn" data-act="pause" aria-label="Otomatik geçişi durdur">${ikon.durdur}</button>
      <button type="button" class="slider__btn" data-act="prev" aria-label="Önceki ürün">${ikon.onceki}</button>
      <div class="slider__dots" role="group" aria-label="Slayt seç">
        ${items.map((u, i) => `<button type="button" class="slider__dot" data-go="${i}" aria-label="${i + 1}. slayt: ${esc(u.ad)}"><span class="slider__dot-fill"></span></button>`).join('')}
      </div>
      <button type="button" class="slider__btn" data-act="next" aria-label="Sonraki ürün">${ikon.sonraki}</button>
    </div>`;

  const track = root.querySelector('.slider__track');
  const slides = [...root.querySelectorAll('.slide')];
  const dots = [...root.querySelectorAll('.slider__dot')];
  const pauseBtn = root.querySelector('[data-act="pause"]');
  root.style.setProperty('--slide-sure', `${SURE}ms`);

  let aktif = 0;
  let zamanlayici = null;
  let kullaniciDurdurdu = false; // Durdur düğmesiyle kalıcı durdurma
  let geciciDurma = false;       // fare üstte / odak içeride

  function goster(i, { odakla = false } = {}) {
    aktif = (i + slides.length) % slides.length;
    slides.forEach((s, n) => {
      const on = n === aktif;
      s.classList.toggle('is-active', on);
      s.inert = !on;
      s.setAttribute('aria-hidden', String(!on));
    });
    dots.forEach((d, n) => {
      d.classList.toggle('is-active', n === aktif);
      d.setAttribute('aria-current', n === aktif ? 'true' : 'false');
    });
    // İlerleme çubuğu animasyonunu baştan başlat
    root.classList.remove('is-ticking');
    root.getBoundingClientRect(); // yeniden akış: animasyonu baştan başlatır
    if (calisiyor()) {root.classList.add('is-ticking');}
    if (odakla) {slides[aktif].querySelector('.slide__link').focus({ preventScroll: true });}
  }

  const calisiyor = () => !kullaniciDurdurdu && !geciciDurma;

  function zamanla() {
    clearInterval(zamanlayici);
    root.classList.toggle('is-ticking', calisiyor());
    root.classList.toggle('is-paused', !calisiyor());
    if (calisiyor()) {zamanlayici = setInterval(() => goster(aktif + 1), SURE);}
  }

  function durdurmaDugmesi() {
    pauseBtn.innerHTML = kullaniciDurdurdu ? ikon.oynat : ikon.durdur;
    pauseBtn.setAttribute('aria-label', kullaniciDurdurdu ? 'Otomatik geçişi başlat' : 'Otomatik geçişi durdur');
    pauseBtn.setAttribute('aria-pressed', String(kullaniciDurdurdu));
    // Otomatik geçiş kapalıyken ekran okuyucu değişimleri duyurur
    track.setAttribute('aria-live', kullaniciDurdurdu ? 'polite' : 'off');
  }

  // ── Kontroller ────────────────────────────────────────────────────────────
  root.querySelector('.slider__controls').addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) {return;}
    if (btn.dataset.act === 'pause') {
      kullaniciDurdurdu = !kullaniciDurdurdu;
      durdurmaDugmesi();
    } else if (btn.dataset.act === 'prev') {
      goster(aktif - 1);
    } else if (btn.dataset.act === 'next') {
      goster(aktif + 1);
    } else if (btn.dataset.go) {
      goster(Number(btn.dataset.go));
    }
    zamanla();
  });

  root.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') {return;}
    e.preventDefault();
    goster(aktif + (e.key === 'ArrowRight' ? 1 : -1), { odakla: !!document.activeElement?.closest('.slide') });
    zamanla();
  });

  // Fare üzerindeyken / odak içerideyken geçici durma
  const viewport = root.querySelector('.slider__viewport');
  const gecici = (v) => { geciciDurma = v; zamanla(); };
  viewport.addEventListener('mouseenter', () => gecici(true));
  viewport.addEventListener('mouseleave', () => gecici(!!document.activeElement?.closest('.slide')));
  root.addEventListener('focusin', (e) => { if (e.target.closest('.slide')) {gecici(true);} });
  root.addEventListener('focusout', (e) => { if (!root.contains(e.relatedTarget)) {gecici(false);} });

  // Sekme arka plandayken boşuna dönmesin
  document.addEventListener('visibilitychange', () => gecici(document.hidden));

  // ── Dokunmatik kaydırma ───────────────────────────────────────────────────
  let basX = null;
  let kaydirildi = false;
  viewport.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') { basX = e.clientX; kaydirildi = false; } });
  viewport.addEventListener('pointerup', (e) => {
    if (basX === null) {return;}
    const dx = e.clientX - basX;
    basX = null;
    if (Math.abs(dx) > 50) {
      kaydirildi = true;
      goster(aktif + (dx < 0 ? 1 : -1));
      zamanla();
    }
  });
  // Kaydırma hareketi bağlantıya tıklama sayılmasın
  viewport.addEventListener('click', (e) => { if (kaydirildi) { e.preventDefault(); kaydirildi = false; } }, true);

  goster(0);
  durdurmaDugmesi();
  zamanla();
}
