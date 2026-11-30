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
import { MENU } from '../site-config.js';
import { duyurular, turAdi, kisaTarih, esc as vitrinEsc } from '../data.js';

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
  if (alan.type === 'number') {
    const n = Number(v);
    if (Number.isNaN(n)) {return `${etiket} bir sayı olmalı.`;}
    if (alan.min !== '' && n < Number(alan.min)) {return `${etiket} en az ${alan.min} olmalı.`;}
    if (alan.max !== '' && n > Number(alan.max)) {return `${etiket} en fazla ${alan.max} olabilir.`;}
  }
  if (alan.dataset.kucuktur) {
    const diger = alan.form.querySelector(`[name="${alan.dataset.kucuktur}"]`);
    if (diger?.value && Number(v) >= Number(diger.value)) {
      return `${etiket}, ${diger.dataset.etiket || 'eski fiyattan'} küçük olmalı.`;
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
    return {
      dosya: 'src/data/duyurular.json',
      kayit: {
        id: slug(v('baslik')),
        tarih: v('tarih'),
        tur: v('tur'),
        baslik: v('baslik'),
        ozet: v('ozet'),
        icerik: paragraflar(v('icerik')),
        gorsel: kapak ? { src: `duyurular/${kapak.name}`, alt: v('kapakAlt') } : null,
        ekler: [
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

  sayfa(form, depo) {
    const sayfa = form.elements.sayfa.value;
    const bolumler = {};
    form.querySelectorAll(`[data-sayfa-bolum="${sayfa}"] [name]`).forEach((el) => {
      if (el.type === 'file') {
        const f = depo.get(el)?.files[0];
        if (f) {bolumler[el.name] = `icerik/${f.name}`;}
      } else {
        bolumler[el.name] = el.tagName === 'TEXTAREA' ? paragraflar(el.value) : el.value.trim();
      }
    });
    return { dosya: `vitrin/${sayfa}.html`, kayit: { sayfa, guncelleme: new Date().toISOString().slice(0, 10), bolumler } };
  }
};

// ── Özel davranışlar ────────────────────────────────────────────────────────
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
    set('ad', u.ad); set('kategori', u.kategori); set('fiyat', u.fiyat); set('eskiFiyat', u.eskiFiyat ?? '');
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
}

async function sayfaFormuHazirla(form) {
  // Mevcut metinleri canlı vitrin sayfasından okuyup forma doldurur
  // (panel ve vitrin aynı içeriği gösterir — "şu an yayındaki metin").
  const sec = form.elements.sayfa;
  const onizle = form.querySelector('[data-onizle]');
  const bolumGoster = () => {
    form.querySelectorAll('[data-sayfa-bolum]').forEach((b) => { b.hidden = b.dataset.sayfaBolum !== sec.value; });
    if (onizle) {onizle.href = `../vitrin/${sec.value}.html`;}
  };
  sec.addEventListener('change', bolumGoster);
  bolumGoster();

  const doldur = async (sayfa, eslesme) => {
    try {
      const html = await (await fetch(`../vitrin/${sayfa}.html`)).text();
      const d = new DOMParser().parseFromString(html, 'text/html');
      for (const [ad, secici, tur] of eslesme) {
        const el = form.querySelector(`[data-sayfa-bolum="${sayfa}"] [name="${ad}"]`);
        const kaynak = tur === 'paragraf' ? [...d.querySelectorAll(secici)] : d.querySelector(secici);
        if (!el || !kaynak) {continue;}
        el.value = tur === 'paragraf' ? kaynak.map((p) => p.textContent.trim()).join('\n\n') : kaynak.textContent.trim();
      }
    } catch { /* çevrimdışı vb. — alanlar boş kalır */ }
  };
  await doldur('hakkimizda', [
    ['hikayeBaslik', '#h-hikaye'],
    ['hikayeMetin', '#h-hikaye ~ p', 'paragraf']
  ]);
  await doldur('misyon-vizyon', [
    ['misyonBaslik', '#h-misyon'],
    ['misyonMetin', '#h-misyon ~ p', 'paragraf'],
    ['vizyonBaslik', '#h-vizyon'],
    ['vizyonMetin', '#h-vizyon ~ p', 'paragraf']
  ]);
}

// ── Ana bağlayıcı ───────────────────────────────────────────────────────────
export function initPanelFormu(form) {
  if (!form || form.dataset.bound) {return;}
  form.dataset.bound = '1';
  const ad = form.dataset.panelForm;
  const ozet = document.querySelector(`[data-hata-ozeti="${ad}"]`);
  const sonuc = document.querySelector(`[data-form-sonuc="${ad}"]`);
  const depo = new Map();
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
  if (ad === 'urun') {urunFormuHazirla(form);}
  if (ad === 'sayfa') {sayfaFormuHazirla(form);}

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
