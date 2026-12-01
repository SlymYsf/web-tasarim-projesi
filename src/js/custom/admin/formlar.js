// ─────────────────────────────────────────────────────────────────────────────
//  PANEL FORM MOTORU — duyuru, ürün ve sayfa içeriği formları
//
//  Sunucu kodu YOK (ister). Form gönderildiğinde:
//   1. alanlar doğrulanır (Türkçe mesajlar, şablonun .is-invalid/.form-error
//      sınıfları, ekran okuyucu için hata özeti),
//   2. vitrinin veri dosyalarıyla (src/data/*.json) AYNI YAPIDA bir kayıt
//      üretilip ekranda gösterilir → "bu alan vitrinde şurayı besler",
//   3. dosyalar sunucuya gönderilmez; yalnızca ad / tür / boyut bilgisi kayda
//      eklenir (gerçek sistemde dosya depolamaya yüklenip yolu yazılırdı).
//
//  <form data-panel-form="duyuru|urun|sayfa" data-demo-submit="false" novalidate>
//  Hata özeti: [data-hata-ozeti="<ad>"]   Sonuç: [data-form-sonuc="<ad>"]
// ─────────────────────────────────────────────────────────────────────────────

import { showToast } from '../../../v4/toast.js';
import { esc, urunler, urunBul } from './veri.js';
import { MENU, SITE } from '../site-config.js';
import { duyurular, duyuruBul, turAdi, kisaTarih, esc as vitrinEsc } from '../data.js';
import { SAYFALAR } from './sayfa-alanlari.js';
import { rakamAlanlariniCiz, rakamDurumYaz, rakamKaydi } from './rakam-formu.js';

// ── Dosya türleri ───────────────────────────────────────────────────────────
const TURLER = {
  pdf: { ad: 'PDF', uzantilar: ['pdf'] },
  word: { ad: 'Word', uzantilar: ['doc', 'docx'] },
  resim: { ad: 'Görsel', uzantilar: ['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg'] }
};
const uzanti = (ad) => ad.split('.').pop().toLowerCase();
const boyut = (b) => (b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1).replace('.', ',')} MB`);

/** Türkçe karakterleri sadeleştirip URL'ye uygun kimlik üretir. */
export const slug = (s) =>
  s.toLocaleLowerCase('tr')
    .replace(/[çğıöşü]/g, (c) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' })[c])
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

// ── Hata gösterimi (şablon sınıflarıyla) ────────────────────────────────────
function hataYaz(alan, mesaj) {
  const grup = alan.closest('.form-group') || alan.parentElement;
  const id = `${alan.id || alan.name}-hata`;
  let kutu = grup.querySelector(`#${window.CSS.escape(id)}`);
  if (!kutu) {
    kutu = document.createElement('div');
    kutu.className = 'form-error';
    kutu.id = id;
    grup.appendChild(kutu);
  }
  kutu.textContent = mesaj;
  kutu.hidden = !mesaj;
  const hedef = alan.type === 'file' ? alan.closest('.dropzone') || alan : alan;
  hedef.classList.toggle('is-invalid', !!mesaj);
  if (mesaj) {
    alan.setAttribute('aria-invalid', 'true');
    const d = new Set((alan.getAttribute('aria-describedby') || '').split(' ').filter(Boolean));
    d.add(id);
    alan.setAttribute('aria-describedby', [...d].join(' '));
  } else {
    alan.removeAttribute('aria-invalid');
  }
}

const gorunur = (el) => !el.closest('[hidden]') && !el.disabled;

function alanDogrula(alan, dosyaDeposu) {
  if (!gorunur(alan)) {return '';}
  const etiket = alan.dataset.etiket || alan.closest('.form-group')?.querySelector('.form-label')?.textContent.replace('*', '').trim() || 'Bu alan';
  const v = (alan.value || '').trim();

  if (alan.type === 'file') {
    const n = dosyaDeposu.get(alan)?.files.length || 0;
    if (alan.required && n === 0) {return `${etiket}: en az bir dosya seçin.`;}
    return '';
  }
  if (alan.type === 'checkbox') {return alan.required && !alan.checked ? `${etiket}: onaylamanız gerekiyor.` : '';}
  if (alan.required && !v) {return `${etiket} zorunludur.`;}
  if (!v) {return '';}
  if (alan.minLength > 0 && v.length < alan.minLength) {return `${etiket} en az ${alan.minLength} karakter olmalı (şu an ${v.length}).`;}
  if (alan.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) {return `${etiket}: geçerli bir e-posta adresi yazın (ör. ad@alanadi.com).`;}
  if (alan.type === 'url') {
    try {
      if (!/^https?:$/.test(new URL(v).protocol)) {throw new Error('protokol');}
    } catch {
      return `${etiket}: "https://" ile başlayan geçerli bir adres yazın.`;
    }
  }
  if (alan.pattern && !new RegExp(`^(?:${alan.pattern})$`).test(v)) {return alan.dataset.desenMesaj || `${etiket} biçimi geçersiz.`;}
  if (alan.type === 'number') {
    const n = Number(v);
    if (Number.isNaN(n)) {return `${etiket} bir sayı olmalı.`;}
    if (alan.min !== '' && n < Number(alan.min)) {return `${etiket} en az ${alan.min} olmalı.`;}
    if (alan.max !== '' && n > Number(alan.max)) {return `${etiket} en fazla ${alan.max} olabilir.`;}
  }
  if (alan.dataset.kucuktur) {
    const diger = alan.form.querySelector(`[name="${alan.dataset.kucuktur}"]`);
    if (diger?.value && Number(v) >= Number(diger.value)) {
      return alan.dataset.kucukturMesaj || `${etiket}, ${diger.dataset.etiket || 'eski fiyattan'} küçük olmalı.`;
    }
  }
  return '';
}

// ── Dosya alanları: sürükle-bırak, tür/boyut denetimi, liste, silme ────────
function dosyaAlaniKur(input, depo) {
  const tur = TURLER[input.dataset.turler];
  const maxMb = Number(input.dataset.maxMb || 10);
  const liste = input.form.querySelector(`[data-dosya-liste="${input.id}"]`);
  const dz = input.closest('.dropzone');
  const dt = new window.DataTransfer();
  depo.set(input, dt);

  const listeyiCiz = () => {
    input.files = dt.files;
    liste.innerHTML = [...dt.files].map((f, i) => `
      <li class="dosya">
        ${input.dataset.turler === 'resim'
    ? `<img class="dosya__onizleme" src="${URL.createObjectURL(f)}" alt="" width="40" height="40">`
    : `<span class="dosya__tur dosya__tur--${input.dataset.turler}">${tur.ad}</span>`}
        <span class="dosya__ad">${esc(f.name)}</span>
        <span class="dosya__boyut">${boyut(f.size)}</span>
        <button type="button" class="btn btn-ghost btn-sm" data-sil="${i}" aria-label="${esc(f.name)} dosyasını kaldır">Kaldır</button>
      </li>`).join('');
  };

  const ekle = (dosyalar) => {
    const red = [];
    for (const f of dosyalar) {
      if (!tur.uzantilar.includes(uzanti(f.name))) { red.push(`"${f.name}" ${tur.ad} değil (izin verilen: ${tur.uzantilar.map((u) => `.${u}`).join(', ')}).`); continue; }
      if (f.size > maxMb * 1024 * 1024) { red.push(`"${f.name}" çok büyük (en fazla ${maxMb} MB).`); continue; }
      if ([...dt.files].some((x) => x.name === f.name && x.size === f.size)) {continue;}
      if (!input.multiple) {dt.items.clear();}
      dt.items.add(f);
    }
    listeyiCiz();
    hataYaz(input, red.join(' '));
    if (red.length) {showToast(`${red.length} dosya eklenemedi`, { variant: 'error' });}
  };

  input.addEventListener('change', () => {
    // Tarayıcı seçimi input.files'ı değiştirir; depoya aktar
    const yeni = [...input.files].filter((f) => ![...dt.files].includes(f));
    if (yeni.length) {ekle(yeni);}
  });
  liste.addEventListener('click', (e) => {
    const b = e.target.closest('[data-sil]');
    if (!b) {return;}
    dt.items.remove(Number(b.dataset.sil));
    listeyiCiz();
    input.focus();
  });
  if (dz) {
    ['dragenter', 'dragover'].forEach((t) => dz.addEventListener(t, (e) => { e.preventDefault(); dz.classList.add('over'); }));
    ['dragleave', 'drop'].forEach((t) => dz.addEventListener(t, () => dz.classList.remove('over')));
    dz.addEventListener('drop', (e) => { e.preventDefault(); ekle([...e.dataTransfer.files]); });
  }
  return { temizle: () => { dt.items.clear(); listeyiCiz(); } };
}

// ── Kayıt üreticileri (vitrin veri dosyalarıyla aynı yapı) ─────────────────
const dosyaMeta = (depo, input, tur) => [...(depo.get(input)?.files || [])].map((f) => ({ tur, ad: f.name, boyut: boyut(f.size) }));
const paragraflar = (s) => s.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

const KAYIT = {
  duyuru(form, depo) {
    const v = (n) => form.elements[n]?.value.trim() || '';
    const kapak = depo.get(form.elements.kapak)?.files[0];
    const mevcut = duyuruBul(form.dataset.duzenlenen || '');
    const kalanEkler = mevcut ? mevcut.ekler.filter((_, i) => form.querySelector(`[data-mevcut-ek="${i}"]`)?.checked) : [];
    return {
      dosya: 'src/data/duyurular.json',
      kayit: {
        id: mevcut?.id || slug(v('baslik')),
        tarih: v('tarih'),
        tur: v('tur'),
        baslik: v('baslik'),
        ozet: v('ozet'),
        icerik: paragraflar(v('icerik')),
        gorsel: kapak ? { src: `duyurular/${kapak.name}`, alt: v('kapakAlt') } : mevcut?.gorsel ? { ...mevcut.gorsel, alt: v('kapakAlt') || mevcut.gorsel.alt } : null,
        ekler: [
          ...kalanEkler,
          ...dosyaMeta(depo, form.elements.pdf, 'pdf'),
          ...dosyaMeta(depo, form.elements.word, 'word'),
          ...dosyaMeta(depo, form.elements.resim, 'resim')
        ]
      }
    };
  },

  urun(form, depo) {
    const v = (n) => form.elements[n]?.value.trim() || '';
    const mevcut = urunBul(form.dataset.duzenlenen || '');
    const yeniGorseller = [...(depo.get(form.elements.gorseller)?.files || [])].map((f, i) => ({ src: `urunler/${f.name}`, alt: i === 0 ? v('gorselAlt') : `${v('ad')} — ek görsel ${i + 1}` }));
    const ozellikler = [...form.querySelectorAll('[data-ozellik-satir]')]
      .map((s) => [s.querySelector('[name="ozAd"]').value.trim(), s.querySelector('[name="ozDeger"]').value.trim()])
      .filter(([a, b]) => a && b);
    const sliderda = form.elements.slider.checked;
    return {
      dosya: 'src/data/urunler.json',
      kayit: {
        id: mevcut?.id || slug(v('ad')),
        ad: v('ad'),
        kategori: v('kategori'),
        fiyat: Number(v('fiyat')),
        eskiFiyat: v('eskiFiyat') ? Number(v('eskiFiyat')) : null,
        maliyet: Number(v('maliyet')),
        stok: Number(v('stok')),
        puan: mevcut?.puan ?? 0,
        yorumSayisi: mevcut?.yorumSayisi ?? 0,
        kisa: v('kisa'),
        aciklama: paragraflar(v('aciklama')),
        ozellikler,
        gorseller: yeniGorseller.length ? yeniGorseller : mevcut?.gorseller || [],
        slider: sliderda ? { etiket: v('slEtiket'), baslik: v('slBaslik'), metin: v('slMetin') } : null,
        oneCikan: form.elements.oneCikan.checked
      }
    };
  },

  rakam: (form) => rakamKaydi(form),

  site(form) {
    const v = (n) => form.elements[n]?.value.trim() || '';
    const rakam = v('phone').replace(/[^0-9+]/g, '');
    return {
      dosya: 'src/js/custom/site-config.js → SITE',
      kayit: {
        brand: v('brand'),
        brandShort: v('brandShort'),
        tagline: v('tagline'),
        intro: v('intro'),
        contact: { address: v('address'), phone: v('phone'), phoneHref: `tel:${rakam}`, email: v('email'), hours: v('hours') },
        harita: { sorgu: v('haritaSorgu'), zoom: Number(v('haritaZoom')) },
        musteriIliskileri: { unvan: v('miUnvan'), eposta: v('miEposta'), yanitSuresi: v('miYanitSuresi') },
        social: SITE.social.map((x) => ({ key: x.key, label: x.label, handle: v(`sosyal-${x.key}-handle`), href: v(`sosyal-${x.key}-href`) })),
        designer: { name: v('tAd'), studentNo: v('tNo'), school: v('tOkul'), course: v('tDers') }
      }
    };
  },

  sayfa(form, depo) {
    const key = form.elements.sayfa.value;
    const tanim = SAYFALAR.find((x) => x.key === key);
    const bolumler = {};
    form.querySelectorAll(`[data-sayfa-bolum="${key}"] [name]`).forEach((el) => {
      const tur = el.dataset.alanTuru;
      if (el.type === 'file') {
        const f = depo.get(el)?.files[0];
        if (f) {bolumler[el.name] = `icerik/${f.name}`;}
      } else if (tur === 'metin') {
        bolumler[el.name] = paragraflar(el.value);
      } else if (tur === 'kunye') {
        bolumler[el.name] = el.value.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
          const i = l.indexOf(':');
          return i > 0 ? [l.slice(0, i).trim(), l.slice(i + 1).trim()] : [l, ''];
        });
      } else {
        bolumler[el.name] = el.value.trim();
      }
    });
    const dosyalar = [...new Set(tanim.bolumler.flatMap((b) => b.alanlar.map((a) => `vitrin/${a.kaynak || tanim.kaynak}`)))];
    return { dosya: dosyalar.join(', '), kayit: { sayfa: key, guncelleme: new Date().toISOString().slice(0, 10), bolumler } };
  }
};

// ── Özel davranışlar ────────────────────────────────────────────────────────
/** Site ayarları: sosyal medya satırları üretilir, alanlar yayındaki SITE ile dolar. */
function siteAlanlariniCiz(form) {
  form.querySelector('[data-sosyal-alanlar]').innerHTML = SITE.social.map((x) => `
    <div class="form-row">
      <div class="form-group">
        <label class="form-label" for="st-s-${x.key}-h">${esc(x.label)} — kullanıcı adı <span class="required" aria-hidden="true">*</span></label>
        <input class="form-control" id="st-s-${x.key}-h" name="sosyal-${x.key}-handle" required aria-required="true" minlength="2" maxlength="40">
      </div>
      <div class="form-group">
        <label class="form-label" for="st-s-${x.key}-u">${esc(x.label)} — adres <span class="required" aria-hidden="true">*</span></label>
        <input class="form-control" id="st-s-${x.key}-u" name="sosyal-${x.key}-href" type="url" required aria-required="true" maxlength="120">
      </div>
    </div>`).join('');
}
function siteFormuHazirla(form) {
  const doldur = () => {
    const set = (n, val) => { if (form.elements[n]) {form.elements[n].value = val ?? '';} };
    set('brand', SITE.brand); set('brandShort', SITE.brandShort); set('tagline', SITE.tagline); set('intro', SITE.intro);
    set('address', SITE.contact.address); set('phone', SITE.contact.phone); set('email', SITE.contact.email); set('hours', SITE.contact.hours);
    set('haritaSorgu', SITE.harita.sorgu); set('haritaZoom', SITE.harita.zoom);
    set('miUnvan', SITE.musteriIliskileri.unvan); set('miEposta', SITE.musteriIliskileri.eposta); set('miYanitSuresi', SITE.musteriIliskileri.yanitSuresi);
    SITE.social.forEach((x) => { set(`sosyal-${x.key}-handle`, x.handle); set(`sosyal-${x.key}-href`, x.href); });
    set('tAd', SITE.designer.name); set('tNo', SITE.designer.studentNo); set('tOkul', SITE.designer.school); set('tDers', SITE.designer.course);
    form.querySelectorAll('[data-sayac]').forEach((el) => el.dispatchEvent(new Event('input')));
  };
  doldur();
  // "Geri al" (reset) → alanlar boşalmasın, yayındaki ayarlara dönsün
  form.addEventListener('reset', () => setTimeout(doldur));

  // Harita önizlemesi — vitrindeki İletişim sayfasıyla aynı embed adresi
  const kutu = form.querySelector('[data-harita-kutu]');
  form.querySelector('[data-harita-onizle]').addEventListener('click', () => {
    const q = encodeURIComponent(form.elements.haritaSorgu.value.trim() || SITE.harita.sorgu);
    const z = Math.min(20, Math.max(3, Number(form.elements.haritaZoom.value) || SITE.harita.zoom));
    kutu.innerHTML = `<iframe title="Harita önizlemesi" src="https://maps.google.com/maps?q=${q}&z=${z}&hl=tr&output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>`;
  });
}

function duyuruFormuHazirla(form) {
  // Düzenleme modu: duyuru-form.html?id=<duyuru id> → mevcut duyuruyla doldur
  const d = duyuruBul(new URLSearchParams(window.location.search).get('id') || '');
  if (!d) {return;}
  form.dataset.duzenlenen = d.id;
  form.setAttribute('aria-label', 'Duyuru düzenleme formu');
  const h1 = document.querySelector('.page-title');
  if (h1) {h1.textContent = `Duyuruyu düzenle: ${d.baslik}`;}
  document.title = document.title.replace(/^[^|]*/, 'Duyuruyu düzenle ');
  const set = (n, val) => { if (form.elements[n]) {form.elements[n].value = val ?? '';} };
  set('baslik', d.baslik); set('tur', d.tur); set('tarih', d.tarih); set('ozet', d.ozet);
  set('icerik', d.icerik.join('\n\n')); set('kapakAlt', d.gorsel?.alt || '');
  const kutu = form.querySelector('[data-mevcut-dosyalar]');
  if (kutu && (d.gorsel || d.ekler.length)) {
    kutu.hidden = false;
    kutu.querySelector('[data-mevcut-kapak]').innerHTML = d.gorsel
      ? `<img src="${import.meta.env.BASE_URL}images/${esc(d.gorsel.src)}" alt="${esc(d.gorsel.alt)}" width="96" height="72"><span class="tablo-alt">Mevcut kapak — yeni görsel seçerseniz değişir.</span>`
      : '<span class="tablo-alt">Kapak görseli yok.</span>';
    kutu.querySelector('[data-mevcut-ekler]').innerHTML = d.ekler.length
      ? d.ekler.map((e, i) => `<li><label class="form-check"><input type="checkbox" data-mevcut-ek="${i}" checked> <span class="dosya__tur dosya__tur--${esc(e.tur)}">${esc(TURLER[e.tur]?.ad || e.tur)}</span> <span>${esc(e.ad)}</span> <span class="tablo-alt">${esc(e.boyut || '')}</span></label></li>`).join('')
      : '<li class="tablo-alt">Ek dosya yok.</li>';
  }
  const vitrin = document.querySelector('[data-vitrin-link]');
  if (vitrin) { vitrin.href = `../vitrin/duyurular.html#d-${encodeURIComponent(d.id)}`; vitrin.hidden = false; }
}

function urunFormuHazirla(form) {
  // Kategori listesi vitrin menüsünden (tek kaynak)
  const kat = form.elements.kategori;
  (MENU.find((m) => m.key === 'urunlerimiz')?.children || []).forEach((c) => kat.add(new window.Option(c.text, c.key)));

  // Özellik satırları (ekle / kaldır)
  const kutu = form.querySelector('[data-ozellikler]');
  const satirEkle = (ad = '', deger = '') => {
    const n = kutu.children.length + 1;
    const li = document.createElement('li');
    li.className = 'ozellik-satir';
    li.dataset.ozellikSatir = '';
    li.innerHTML = `
      <input class="form-control" name="ozAd" aria-label="${n}. özellik adı" placeholder="ör. Malzeme" value="${esc(ad)}">
      <input class="form-control" name="ozDeger" aria-label="${n}. özellik değeri" placeholder="ör. Stoneware seramik" value="${esc(deger)}">
      <button type="button" class="btn btn-ghost btn-sm" data-ozellik-sil aria-label="${n}. özelliği kaldır">Kaldır</button>`;
    kutu.appendChild(li);
    return li;
  };
  form.querySelector('[data-ozellik-ekle]').addEventListener('click', () => satirEkle().querySelector('input').focus());
  kutu.addEventListener('click', (e) => {
    if (!e.target.closest('[data-ozellik-sil]')) {return;}
    e.target.closest('li').remove();
    form.querySelector('[data-ozellik-ekle]').focus();
  });

  // Kâr marjı: (fiyat − maliyet) / fiyat — yazdıkça güncellenir
  const marj = form.querySelector('[data-marj]');
  const marjYaz = () => {
    const f = Number(form.elements.fiyat.value);
    const m = Number(form.elements.maliyet.value);
    if (!marj) {return;}
    if (!f || form.elements.maliyet.value === '' || m >= f) {
      marj.textContent = '—';
      return;
    }
    const kar = f - m;
    marj.textContent = `%${Math.round((kar / f) * 100)} · adet başı ${new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(kar)} kâr`;
  };
  form.elements.fiyat.addEventListener('input', marjYaz);
  form.elements.maliyet?.addEventListener('input', marjYaz);

  // Slider alanları yalnızca "slider'da göster" işaretliyken görünür ve zorunlu
  const sl = form.elements.slider;
  const slAlan = form.querySelector('[data-slider-alanlari]');
  const slGuncelle = () => { slAlan.hidden = !sl.checked; };
  sl.addEventListener('change', slGuncelle);

  // Düzenleme modu: urun-form.html?id=<ürün id> → mevcut ürünle doldur
  const id = new URLSearchParams(location.search).get('id');
  const u = id && urunBul(id);
  if (u) {
    form.dataset.duzenlenen = u.id;
    const h1 = document.querySelector('.page-title');
    if (h1) {h1.textContent = `Ürünü düzenle: ${u.ad}`;}
    document.querySelector('.breadcrumb .current')?.replaceChildren(document.createTextNode('Ürünü düzenle'));
    const set = (n, val) => { if (form.elements[n] !== undefined && form.elements[n] !== null && val !== undefined && val !== null) {form.elements[n].value = val;} };
    set('ad', u.ad); set('kategori', u.kategori); set('fiyat', u.fiyat); set('eskiFiyat', u.eskiFiyat ?? ''); set('maliyet', u.maliyet ?? '');
    set('stok', u.stok); set('kisa', u.kisa); set('aciklama', u.aciklama.join('\n\n'));
    set('gorselAlt', u.gorseller[0]?.alt);
    u.ozellikler.forEach(([a, b]) => satirEkle(a, b));
    form.elements.oneCikan.checked = !!u.oneCikan;
    sl.checked = !!u.slider;
    if (u.slider) { set('slEtiket', u.slider.etiket); set('slBaslik', u.slider.baslik); set('slMetin', u.slider.metin); }
    // Mevcut görseller zaten var → yeni görsel zorunlu değil
    form.elements.gorseller.required = false;
    const mevcutKutu = form.querySelector('[data-mevcut-gorseller]');
    mevcutKutu.hidden = false;
    mevcutKutu.querySelector('ul').innerHTML = u.gorseller.map((g) => `<li><img src="${import.meta.env.BASE_URL}images/${g.src}" alt="${esc(g.alt)}" width="96" height="72"></li>`).join('');
    const vitrin = document.querySelector('[data-vitrin-link]'); // sayfa başlığında (formun dışında)
    if (vitrin) { vitrin.href = `../vitrin/urun-detay.html?id=${encodeURIComponent(u.id)}`; vitrin.hidden = false; }
  } else {
    satirEkle(); satirEkle();
  }
  slGuncelle();
  marjYaz();
}

/** Sayfa formunun seçeneklerini ve alanlarını sayfa-alanlari.js'ten üretir. */
function sayfaAlanlariniCiz(form) {
  const sec = form.elements.sayfa;
  sec.innerHTML = SAYFALAR.map((x) => `<option value="${x.key}">${esc(x.ad)}</option>`).join('');
  const alanHtml = (sayfa, a) => {
    const id = `s-${sayfa.key}-${a.ad}`;
    if (a.tur === 'gorsel') {
      return `<div class="form-group">
        <span class="form-label" id="${id}-etiket">${esc(a.etiket)}</span>
        <label class="dropzone dropzone--kucuk" for="${id}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 17l-5-5-8 8"/></svg>
          <span class="hint">Görsel seçin ya da sürükleyin</span>
          <span class="sub">JPG, PNG, WEBP, SVG · en fazla 5 MB</span>
          <input class="sr-only" type="file" id="${id}" name="${a.ad}" accept=".jpg,.jpeg,.png,.webp,.gif,.svg,image/*" data-turler="resim" data-max-mb="5" aria-labelledby="${id}-etiket">
        </label>
        <ul class="dosya-liste" data-dosya-liste="${id}" aria-live="polite"></ul>
      </div>`;
    }
    const yardimMetni = a.yardim || (a.tur === 'metin' && (a.satir || 0) > 3 ? 'Paragrafları boş bir satırla ayırın.' : '');
    const yardim = yardimMetni ? `<div class="form-help" id="${id}-yardim">${esc(yardimMetni)}</div>` : '';
    const ortak = `class="form-control" id="${id}" name="${a.ad}" data-alan-turu="${a.tur}" required aria-required="true" minlength="${a.min}" maxlength="${a.max}"${yardimMetni ? ` aria-describedby="${id}-yardim"` : ''}`;
    const giris = a.tur === 'satir'
      ? `<input ${ortak}>`
      : `<textarea ${ortak} rows="${a.satir || (a.tur === 'lead' ? 2 : 4)}"></textarea>`;
    return `<div class="form-group">
      <label class="form-label" for="${id}">${esc(a.etiket)} <span class="required" aria-hidden="true">*</span></label>
      ${giris}${yardim}
    </div>`;
  };
  form.querySelector('[data-sayfa-alanlari]').innerHTML = SAYFALAR.map((x) => `
    ${x.not ? `<p class="form-not" data-sayfa-bolum="${x.key}" hidden>${esc(x.not)}</p>` : ''}
    ${x.bolumler.map((b) => `
      <fieldset class="panel-fieldset" data-sayfa-bolum="${x.key}" hidden>
        <legend>${esc(b.baslik)}</legend>
        ${b.alanlar.map((a) => alanHtml(x, a)).join('')}
      </fieldset>`).join('')}`).join('');
}

async function sayfaFormuHazirla(form) {
  // Mevcut metinleri canlı vitrin sayfasından okuyup forma doldurur
  // (panel ve vitrin aynı içeriği gösterir — "şu an yayındaki metin").
  const sec = form.elements.sayfa;
  const onizle = form.querySelector('[data-onizle]');
  const besler = document.querySelector('[data-sayfa-besler]');
  const bolumGoster = () => {
    const tanim = SAYFALAR.find((x) => x.key === sec.value);
    form.querySelectorAll('[data-sayfa-bolum]').forEach((b) => { b.hidden = b.dataset.sayfaBolum !== sec.value; });
    if (onizle) {onizle.href = `../vitrin/${tanim.kaynak}`;}
    if (besler) {besler.innerHTML = tanim.besler.map((m) => `<li>${m}</li>`).join('') + (tanim.not ? `<li>${esc(tanim.not)}</li>` : '');}
  };
  sec.addEventListener('change', bolumGoster);
  const ilk = new URLSearchParams(window.location.search).get('sayfa');
  if (SAYFALAR.some((x) => x.key === ilk)) {sec.value = ilk;}
  bolumGoster();

  const belgeler = new Map();
  const belge = (yol) => {
    if (!belgeler.has(yol)) {
      belgeler.set(yol, fetch(`../vitrin/${yol}`).then((r) => r.text()).then((h) => new DOMParser().parseFromString(h, 'text/html')).catch(() => null));
    }
    return belgeler.get(yol);
  };
  const ddMetni = (dd) => [...dd.childNodes].map((n) => (n.nodeName === 'BR' ? ', ' : n.textContent)).join('').trim();
  for (const x of SAYFALAR) {
    for (const a of x.bolumler.flatMap((b) => b.alanlar)) {
      if (a.tur === 'gorsel') {continue;}
      const d = await belge(a.kaynak || x.kaynak);
      const el = form.querySelector(`#s-${x.key}-${a.ad}`);
      if (!d || !el) {continue;}
      if (a.tur === 'lead') {
        el.value = d.body.dataset.lead || '';
      } else if (a.tur === 'metin') {
        el.value = [...d.querySelectorAll(a.secici)].map((p) => p.textContent.trim()).join('\n\n');
      } else if (a.tur === 'kunye') {
        el.value = [...d.querySelectorAll(a.secici)].map((k) => `${k.querySelector('dt')?.textContent.trim()}: ${ddMetni(k.querySelector('dd'))}`).join('\n');
      } else {
        el.value = d.querySelector(a.secici)?.textContent.trim() || '';
      }
    }
  }
  form.querySelectorAll('[data-sayac]').forEach((el) => el.dispatchEvent(new Event('input')));
}

// ── Ana bağlayıcı ───────────────────────────────────────────────────────────
export function initPanelFormu(form) {
  if (!form || form.dataset.bound) {return;}
  form.dataset.bound = '1';
  const ad = form.dataset.panelForm;
  const ozet = document.querySelector(`[data-hata-ozeti="${ad}"]`);
  const sonuc = document.querySelector(`[data-form-sonuc="${ad}"]`);
  const depo = new Map();
  if (ad === 'sayfa') {sayfaAlanlariniCiz(form);} // alanlar önce üretilir (dosya alanı kurulumu için)
  if (ad === 'site') {siteAlanlariniCiz(form);}
  if (ad === 'rakam') {
    rakamAlanlariniCiz(form);
    rakamDurumYaz(form);
    form.addEventListener('input', () => rakamDurumYaz(form));
    form.addEventListener('reset', () => setTimeout(() => rakamDurumYaz(form)));
  }
  const dosyaAlanlari = [...form.querySelectorAll('input[type="file"][data-turler]')].map((i) => dosyaAlaniKur(i, depo));

  // Karakter sayaçları
  form.querySelectorAll('[data-sayac]').forEach((el) => {
    const s = form.querySelector(`#${el.dataset.sayac}`);
    const g = () => { s.textContent = `${el.value.length} / ${el.maxLength}`; };
    el.addEventListener('input', g);
    g();
  });

  if (ad === 'duyuru') {
    // Yayındaki duyurular — vitrinle aynı sıralı veri (data.js)
    const kutu = document.querySelector('[data-duyuru-listesi-panel]');
    if (kutu) {
      kutu.innerHTML = `<ul class="panel-liste">${duyurular.map((d) => `
        <li>
          <span class="panel-tarih" aria-hidden="true">${esc(kisaTarih(d.tarih))}</span>
          <div>
            <a class="cell-strong" href="../vitrin/duyurular.html#d-${encodeURIComponent(d.id)}" target="_blank" rel="noopener">${vitrinEsc(d.baslik)}<span class="sr-only"> (vitrinde yeni sekmede açılır)</span></a>
            <div class="tablo-alt">${esc(turAdi(d.tur))} · ${d.ekler.length} ek</div>
          </div>
        </li>`).join('')}</ul>`;
    }
  }
  if (ad === 'duyuru') {duyuruFormuHazirla(form);}
  if (ad === 'urun') {urunFormuHazirla(form);}
  if (ad === 'sayfa') {sayfaFormuHazirla(form);}
  if (ad === 'site') {siteFormuHazirla(form);}
  // Düzenleme modunda alanlar sonradan doldu → karakter sayaçlarını güncelle
  form.querySelectorAll('[data-sayac]').forEach((el) => el.dispatchEvent(new Event('input')));

  const alanlar = () => [...form.querySelectorAll('input:not([type="hidden"]):not([type="button"]), select, textarea')]
    .filter((el) => el.name && !el.closest('[data-ozellik-satir]'));

  let denendi = false;
  form.addEventListener('input', (e) => { if (denendi && e.target.name) {hataYaz(e.target, alanDogrula(e.target, depo));} });
  form.addEventListener('change', (e) => { if (denendi && e.target.name && e.target.type !== 'file') {hataYaz(e.target, alanDogrula(e.target, depo));} });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    denendi = true;
    const sonuclar = alanlar().map((el) => [el, alanDogrula(el, depo)]);
    // Her alanın hata durumunu yeniden yaz (dosya alanlarındaki eski "reddedildi"
    // mesajları da gönderimde temizlenir — reddedilen dosya zaten eklenmemişti).
    sonuclar.forEach(([el, m]) => hataYaz(el, m));
    const hatalar = sonuclar.filter(([, m]) => m);
    if (ad === 'rakam' && !hatalar.length) {hatalar.push(...rakamDurumYaz(form));} // tutarlılık kuralları

    if (hatalar.length) {
      ozet.hidden = false;
      ozet.innerHTML = `<strong>Formda ${hatalar.length} hata var:</strong><ul>${hatalar.map(([el, m]) => `<li><a href="#${el.id}" data-odak="${el.id}">${esc(m)}</a></li>`).join('')}</ul>`;
      ozet.focus();
      return;
    }
    ozet.hidden = true;

    const { dosya, kayit } = KAYIT[ad](form, depo);
    sonuc.hidden = false;
    sonuc.querySelector('[data-sonuc-dosya]').textContent = dosya;
    sonuc.querySelector('[data-sonuc-json]').textContent = JSON.stringify(kayit, null, 2);
    sonuc.querySelector('[data-sonuc-baslik]').focus();
    sonuc.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    showToast('Kaydedildi (göstermelik — sunucuya gönderilmedi)', { variant: 'success' });
  });

  ozet?.addEventListener('click', (e) => {
    const a = e.target.closest('[data-odak]');
    if (!a) {return;}
    e.preventDefault();
    document.getElementById(a.dataset.odak)?.focus();
  });

  form.addEventListener('reset', () => {
    setTimeout(() => {
      denendi = false;
      dosyaAlanlari.forEach((d) => d.temizle());
      alanlar().forEach((el) => hataYaz(el, ''));
      ozet.hidden = true;
      sonuc.hidden = true;
      form.querySelectorAll('[data-sayac]').forEach((el) => el.dispatchEvent(new Event('input')));
    });
  });
}

export { urunler };
