// ─────────────────────────────────────────────────────────────────────────────
//  DUYURULAR / FIRSATLAR / KAMPANYALAR
//
//  İsterler:
//   • Ana sayfada en az 5 duyuru listelenir      → <div data-duyurular data-limit="5">
//   • Her duyuru tıklanınca ayrıntı MODAL'da açılır (şablonun showModal'ı)
//   • "Daha Fazla" → tüm duyurular sayfası, en yeniden en eskiye sıralı
//     (sıralama data.js'te yapılır)            → <div data-duyurular>
//   • Duyuruya PDF / Word / resim eklenebilmesi (ekleme admin panelinde;
//     burada ekler modalda listelenir)
//
//  Ek: duyurular.html#d-<id> adresi ilgili duyuruyu açık getirir; modal açıkken
//  adres çubuğu da güncellenir → duyuru bağlantısı paylaşılabilir.
// ─────────────────────────────────────────────────────────────────────────────

import { showModal } from '../../../v4/modal.js';
import { duyurular, duyuruBul, esc, tarih, kisaTarih, turAdi, gorselUrl } from '../data.js';

const EK_IKON = {
  pdf: { etiket: 'PDF', sinif: 'ek--pdf' },
  word: { etiket: 'Word', sinif: 'ek--word' },
  resim: { etiket: 'Görsel', sinif: 'ek--resim' }
};

function kartHtml(d) {
  return `
  <li>
    <button type="button" class="duyuru-kart" data-duyuru="${esc(d.id)}" aria-haspopup="dialog">
      <span class="duyuru-kart__tarih" aria-hidden="true">${esc(kisaTarih(d.tarih))}</span>
      <span class="duyuru-kart__govde">
        <span class="duyuru-kart__ust">
          <span class="tur-rozet tur-rozet--${esc(d.tur)}">${esc(turAdi(d.tur))}</span>
          <time datetime="${esc(d.tarih)}">${esc(tarih(d.tarih))}</time>
          ${d.ekler.length ? `<span class="duyuru-kart__ek" title="${d.ekler.length} ek dosya">📎 ${d.ekler.length}</span>` : ''}
        </span>
        <span class="duyuru-kart__baslik">${esc(d.baslik)}</span>
        <span class="duyuru-kart__ozet">${esc(d.ozet)}</span>
        <span class="duyuru-kart__devam">Ayrıntıları gör <span aria-hidden="true">→</span></span>
      </span>
    </button>
  </li>`;
}

function modalGovdesi(d) {
  const ekler = d.ekler.length
    ? `<section class="duyuru-ekler" aria-label="Ek dosyalar">
        <h3>Ek dosyalar <small>(örnek — göstermelik veri)</small></h3>
        <ul>${d.ekler
          .map((e) => {
            const t = EK_IKON[e.tur] || { etiket: e.tur, sinif: '' };
            return `<li class="ek ${t.sinif}"><span class="ek__tur">${t.etiket}</span><span class="ek__ad">${esc(e.ad)}</span><span class="ek__boyut">${esc(e.boyut)}</span></li>`;
          })
          .join('')}</ul>
      </section>`
    : '';

  return `
    <div class="duyuru-detay">
      <p class="duyuru-detay__meta">
        <span class="tur-rozet tur-rozet--${esc(d.tur)}">${esc(turAdi(d.tur))}</span>
        <time datetime="${esc(d.tarih)}">${esc(tarih(d.tarih))}</time>
      </p>
      ${d.gorsel ? `<img class="duyuru-detay__gorsel" src="${gorselUrl(d.gorsel.src)}" alt="${esc(d.gorsel.alt)}" width="800" height="600">` : ''}
      ${d.icerik.map((p) => `<p>${esc(p)}</p>`).join('')}
      ${ekler}
    </div>`;
}

let tumDuyurularSayfasi = false;

export function duyuruAc(id, { adresiGuncelle = true } = {}) {
  const d = duyuruBul(id);
  if (!d) return;

  const baslik = esc(d.baslik);
  const { dialog } = showModal({
    title: baslik,
    body: modalGovdesi(d),
    size: 'lg',
    actions: tumDuyurularSayfasi
      ? [{ label: 'Kapat', variant: 'primary' }]
      : [
          { label: 'Tüm duyurular', variant: 'outline', action: () => { location.href = tumDuyurularUrl(); } },
          { label: 'Kapat', variant: 'primary' }
        ],
    onClose: () => {
      if (adresiGuncelle && location.hash === `#d-${id}`) {
        history.replaceState(null, '', location.pathname + location.search);
      }
    }
  });

  // Şablonun modalı İngilizce; vitrinde Türkçe etiket ve bizim stilimiz.
  dialog.classList.add('site-modal');
  dialog.querySelector('.modal-close')?.setAttribute('aria-label', 'Kapat');
  // Erişilebilir ad: görünür başlıktan (aria-label'daki HTML kaçışları okunmasın)
  const h = dialog.querySelector('.modal-title');
  if (h) {
    h.id = `duyuru-baslik-${id}`;
    dialog.removeAttribute('aria-label');
    dialog.setAttribute('aria-labelledby', h.id);
  }
  if (adresiGuncelle && tumDuyurularSayfasi) history.replaceState(null, '', `#d-${id}`);
}

let tumDuyurularUrl = () => 'duyurular.html';

export function initDuyurular(root, { tumuUrl } = {}) {
  if (!root || root.dataset.bound) return;
  root.dataset.bound = '1';
  if (tumuUrl) tumDuyurularUrl = () => tumuUrl;

  const limit = Number(root.dataset.limit) || Infinity;
  tumDuyurularSayfasi = !Number.isFinite(limit);
  const liste = duyurular.slice(0, limit);

  root.innerHTML = `<ol class="duyuru-liste">${liste.map(kartHtml).join('')}</ol>`;

  root.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-duyuru]');
    if (btn) duyuruAc(btn.dataset.duyuru);
  });

  // Tüm duyurular sayfasında #d-<id> ile gelinirse o duyuruyu aç.
  if (tumDuyurularSayfasi && location.hash.startsWith('#d-')) {
    duyuruAc(location.hash.slice(3), { adresiGuncelle: false });
  }
}
