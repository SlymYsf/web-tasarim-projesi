// ─────────────────────────────────────────────────────────────────────────────
//  İLETİŞİM — Google Harita + şikayet/öneri formu
//
//  İsterler:
//   • Firmanın konumu Google Haritalar üzerinde İŞARETLİ gösterilir.
//   • Başlık ve içerik alanları olan bir şikayet/öneri formu bulunur.
//   • Form gönderildiğinde bilgiler bir müşteri ilişkileri temsilcisine
//     E-POSTA ile gider — SUNUCU KODU YAZILMADAN, bu mantığın tasarımı.
//
//  Sunucusuz e-posta mantığı (iki katman):
//   1. Form doğrulanınca temsilciye gidecek e-posta (Kime / Yanıt adresi /
//      Konu / Gövde) talep numarasıyla birlikte üretilir ve ekranda gösterilir.
//      Gerçek bir sistemde bu metin sunucuya POST edilip temsilciye iletilir.
//   2. "E-posta uygulamamla gönder" düğmesi aynı e-postayı `mailto:` ile
//      ziyaretçinin kendi e-posta programında hazır açar → sunucu olmadan
//      gerçekten gönderilebilir. Gönderen adres ziyaretçinin kendisi olduğu
//      için temsilci doğrudan ona yanıt verir.
//
//  <div data-harita></div>   <form data-iletisim-formu …>…</form>
// ─────────────────────────────────────────────────────────────────────────────

import { showToast } from '../../../v4/toast.js';
import { SITE } from '../site-config.js';

const esc = (s) =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ── Harita ──────────────────────────────────────────────────────────────────
export function initHarita(root) {
  if (!root || root.dataset.bound) {return;}
  root.dataset.bound = '1';
  const { sorgu, zoom } = SITE.harita;
  const q = encodeURIComponent(sorgu);
  root.innerHTML = `
    <iframe class="harita__cerceve"
      title="${esc(SITE.brand)} konumu — Google Haritalar"
      src="https://maps.google.com/maps?q=${q}&z=${zoom}&hl=tr&output=embed"
      loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>
    <a class="harita__yol btn btn-primary" href="https://www.google.com/maps/search/?api=1&query=${q}" target="_blank" rel="noopener noreferrer">
      Yol tarifi al <span class="sr-only">(Google Haritalar yeni sekmede açılır)</span>
    </a>`;
}

// ── Form ────────────────────────────────────────────────────────────────────
const KURALLAR = {
  ad: (v) => (v.trim().length >= 3 ? '' : 'Lütfen adınızı ve soyadınızı yazın.'),
  eposta: (v) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Geçerli bir e-posta adresi yazın (ör. ad@ornek.com).',
  telefon: (v) =>
    !v.trim() || v.replace(/\D/g, '').length >= 10 ? '' : 'Telefon numarası en az 10 rakam olmalı (isteğe bağlı alan).',
  tur: (_, form) => (form.querySelector('input[name="tur"]:checked') ? '' : 'Lütfen talep türünü seçin.'),
  baslik: (v) => {
    const n = v.trim().length;
    if (!n) {return 'Lütfen bir başlık yazın.';}
    return n < 5 ? 'Başlık en az 5 karakter olmalı.' : '';
  },
  icerik: (v) => {
    const n = v.trim().length;
    if (!n) {return 'Lütfen mesajınızı yazın.';}
    return n < 20 ? `Mesajınız en az 20 karakter olmalı (şu an ${n}).` : '';
  },
  kvkk: (_, form) => (form.querySelector('#f-kvkk').checked ? '' : 'Devam etmek için aydınlatma metnini onaylamanız gerekiyor.')
};

const ALAN_ETIKET = {
  ad: 'Ad soyad', eposta: 'E-posta', telefon: 'Telefon', tur: 'Talep türü',
  baslik: 'Başlık', icerik: 'Mesaj', kvkk: 'Aydınlatma metni onayı'
};

/** Alanın odaklanacak öğesi (radyo grubunda ilk seçenek). */
const alanOgesi = (form, ad) =>
  ad === 'tur' ? form.querySelector('input[name="tur"]') : form.querySelector(`[name="${ad}"]`);

function hataGoster(form, ad, mesaj) {
  const kutu = form.querySelector(`#hata-${ad}`);
  const grup = form.querySelector(`[data-alan="${ad}"]`);
  if (kutu) {kutu.textContent = mesaj;}
  grup?.classList.toggle('has-error', !!mesaj);
  const hedefler = ad === 'tur' ? form.querySelectorAll('input[name="tur"]') : [alanOgesi(form, ad)];
  hedefler.forEach((el) => el && (mesaj ? el.setAttribute('aria-invalid', 'true') : el.removeAttribute('aria-invalid')));
}

function alanDogrula(form, ad) {
  const el = alanOgesi(form, ad);
  const mesaj = KURALLAR[ad](el?.value ?? '', form);
  hataGoster(form, ad, mesaj);
  return mesaj;
}

const talepNo = () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `EA-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${Math.floor(1000 + Math.random() * 9000)}`;
};

function epostaOlustur(v) {
  const turAd = { sikayet: 'Şikayet', oneri: 'Öneri', soru: 'Soru' }[v.tur] || v.tur;
  const tarih = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'long', timeStyle: 'short' }).format(new Date());
  const no = talepNo();
  const konu = `[${turAd}] ${v.baslik.trim()} — ${no}`;
  const govde = [
    `Yeni müşteri talebi — ${no}`,
    '',
    `Talep türü : ${turAd}`,
    `Gönderen   : ${v.ad.trim()} <${v.eposta.trim()}>`,
    `Telefon    : ${v.telefon.trim() || '—'}`,
    `Sipariş no : ${v.siparis.trim() || '—'}`,
    `Tarih      : ${tarih}`,
    '',
    `Başlık: ${v.baslik.trim()}`,
    '',
    'Mesaj:',
    v.icerik.trim(),
    '',
    `— Bu e-posta ${SITE.brand} web sitesindeki iletişim formundan oluşturuldu.`
  ].join('\n');
  return { no, turAd, konu, govde, kime: SITE.musteriIliskileri.eposta, yanit: v.eposta.trim() };
}

function sonucHtml(e) {
  const mi = SITE.musteriIliskileri;
  const mailto = `mailto:${e.kime}?subject=${encodeURIComponent(e.konu)}&body=${encodeURIComponent(e.govde)}`;
  return `
  <div class="talep-sonuc">
    <h2 class="talep-sonuc__baslik" tabindex="-1">Talebiniz alındı <span class="talep-no">${esc(e.no)}</span></h2>
    <p class="talep-sonuc__aciklama">${esc(e.turAd)} talebiniz müşteri ilişkileri temsilcimize iletilmek üzere hazırlandı. En geç <strong>${esc(mi.yanitSuresi)}</strong> içinde <strong>${esc(e.yanit)}</strong> adresinize dönüş yapılacak.</p>

    <ol class="akis" aria-label="Talebin işlenme adımları">
      <li class="akis__adim is-done"><span class="akis__ikon" aria-hidden="true">✓</span><span><strong>Form doğrulandı</strong><small>Zorunlu alanlar ve e-posta biçimi kontrol edildi</small></span></li>
      <li class="akis__adim is-done"><span class="akis__ikon" aria-hidden="true">✓</span><span><strong>Talep numarası oluşturuldu</strong><small>${esc(e.no)} — takip ve yazışmalarda kullanılır</small></span></li>
      <li class="akis__adim is-done"><span class="akis__ikon" aria-hidden="true">✓</span><span><strong>Temsilciye e-posta hazırlandı</strong><small>Alıcı: ${esc(mi.unvan)} · aşağıda önizleme</small></span></li>
      <li class="akis__adim"><span class="akis__ikon" aria-hidden="true">4</span><span><strong>Temsilci yanıtlar</strong><small>Yanıt doğrudan ${esc(e.yanit)} adresine gider</small></span></li>
    </ol>

    <figure class="eposta-onizleme">
      <figcaption>Temsilciye gidecek e-posta</figcaption>
      <dl class="eposta-onizleme__ust">
        <div><dt>Kime</dt><dd>${esc(mi.unvan)} &lt;${esc(e.kime)}&gt;</dd></div>
        <div><dt>Yanıt adresi</dt><dd>${esc(e.yanit)}</dd></div>
        <div><dt>Konu</dt><dd>${esc(e.konu)}</dd></div>
      </dl>
      <pre class="eposta-onizleme__govde">${esc(e.govde)}</pre>
    </figure>

    <p class="talep-sonuc__not">
      <strong>Not:</strong> Bu site göstermeliktir ve bir sunucuya bağlı değildir; yukarıdaki e-posta otomatik gönderilmez.
      Gerçek bir sistemde form bu e-postayı sunucu üzerinden temsilciye iletir. İsterseniz aynı e-postayı kendi e-posta uygulamanızla şimdi gönderebilirsiniz.
    </p>
    <p class="talep-sonuc__butonlar">
      <a class="btn btn-primary btn-lg" href="${esc(mailto)}">E-posta uygulamamla gönder</a>
      <button type="button" class="btn btn-outline btn-lg" data-yeni-talep>Yeni talep oluştur</button>
    </p>
  </div>`;
}

export function initIletisimFormu(form) {
  if (!form || form.dataset.bound) {return;}
  form.dataset.bound = '1';

  // Hata özeti ve sonuç kutusu formun DIŞINDA (kardeş öğe) durur.
  const kapsayici = form.parentElement;
  const ozet = kapsayici.querySelector('[data-hata-ozeti]');
  const sonuc = kapsayici.querySelector('[data-talep-sonuc]');
  if (!ozet || !sonuc) {
    console.warn('İletişim formu: [data-hata-ozeti] veya [data-talep-sonuc] bulunamadı.');
    return;
  }
  const icerik = form.querySelector('#f-icerik');
  const sayac = form.querySelector('#sayac-icerik');
  let gonderimDenendi = false;

  // Karakter sayacı
  const sayacGuncelle = () => {
    const n = icerik.value.length;
    sayac.textContent = `${n} / ${icerik.maxLength}`;
    sayac.classList.toggle('is-near', n > icerik.maxLength * 0.9);
  };
  icerik.addEventListener('input', sayacGuncelle);
  sayacGuncelle();

  // İlk gönderim denemesinden sonra alanlar yazarken/ayrılırken doğrulanır
  // (kullanıcı daha yazmaya başlamadan kırmızı hata göstermemek için).
  const canli = (e) => {
    const ad = e.target.name;
    if (!gonderimDenendi || !KURALLAR[ad]) {return;}
    alanDogrula(form, ad);
  };
  form.addEventListener('input', canli);
  form.addEventListener('change', canli);
  form.addEventListener('focusout', (e) => { if (e.target.value && KURALLAR[e.target.name]) {alanDogrula(form, e.target.name);} });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    gonderimDenendi = true;
    const hatalar = Object.keys(KURALLAR)
      .map((ad) => [ad, alanDogrula(form, ad)])
      .filter(([, m]) => m);

    if (hatalar.length) {
      ozet.hidden = false;
      ozet.innerHTML = `
        <h2>Formda ${hatalar.length} hata var</h2>
        <ul>${hatalar.map(([ad, m]) => `<li><a href="#${ad === 'tur' ? 'f-tur-sikayet' : `f-${ad}`}" data-odakla="${ad}">${ALAN_ETIKET[ad]}: ${esc(m)}</a></li>`).join('')}</ul>`;
      ozet.focus();
      return;
    }

    ozet.hidden = true;
    const v = Object.fromEntries(new FormData(form));
    const eposta = epostaOlustur({ siparis: '', telefon: '', ...v });
    sonuc.innerHTML = sonucHtml(eposta);
    sonuc.hidden = false;
    form.hidden = true;
    sonuc.querySelector('.talep-sonuc__baslik').focus();
    sonuc.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    showToast(`Talebiniz alındı: ${eposta.no}`, { variant: 'success' });
  });

  // Hata özetindeki bağlantı → ilgili alana odak
  ozet.addEventListener('click', (e) => {
    const a = e.target.closest('[data-odakla]');
    if (!a) {return;}
    e.preventDefault();
    alanOgesi(form, a.dataset.odakla)?.focus();
  });

  // Yeni talep
  sonuc.addEventListener('click', (e) => {
    if (!e.target.closest('[data-yeni-talep]')) {return;}
    form.reset();
    gonderimDenendi = false;
    Object.keys(KURALLAR).forEach((ad) => hataGoster(form, ad, ''));
    sayacGuncelle();
    sonuc.hidden = true;
    sonuc.innerHTML = '';
    form.hidden = false;
    form.querySelector('#f-ad').focus();
  });
}
