// ─────────────────────────────────────────────────────────────────────────────
//  RAKAMLARLA VERİ GİRİŞİ (admin/rakamlar.html)
//
//  Vitrindeki "Rakamlarla" sayfasının sayaçları ve grafikleri istatistikler.json
//  dosyasından gelir; bu form aynı dosyanın yapısını üretir. Alanlar dosyadaki
//  gruplardan / grafiklerden otomatik oluşturulur.
//
//  Tutarlılık denetimi (canlı + gönderimde):
//   • kategori ve kanal payları toplamı %100
//   • yıllık sipariş toplamı = "Toplam sipariş" sayacı
//   • "Ürün" sayacı = katalogdaki ürün sayısı
// ─────────────────────────────────────────────────────────────────────────────

import ist from '../../../data/istatistikler.json';
import { urunler, esc } from './veri.js';

const BICIM = (s) => [s.on && `önek "${s.on}"`, s.son && `sonek "${s.son.trim()}"`, s.ondalik && `${s.ondalik} ondalık`].filter(Boolean).join(' · ');

export function rakamAlanlariniCiz(form) {
  const gruplar = ist.gruplar.map((g, gi) => `
    <fieldset class="panel-fieldset">
      <legend>${esc(g.ikon)} ${esc(g.baslik)} — sayaçlar</legend>
      <div class="rakam-tablo" role="group" aria-label="${esc(g.baslik)} sayaçları">
        <div class="rakam-tablo__baslik" aria-hidden="true"><span>Etiket</span><span>Değer</span><span>Açıklama</span></div>
        ${g.sayaclar.map((s, si) => {
    const id = `r-s-${gi}-${si}`;
    return `<div class="rakam-tablo__satir">
          <div class="form-group"><label class="sr-only" for="${id}-e">${si + 1}. sayaç etiketi</label><input class="form-control" id="${id}-e" name="${id}-e" value="${esc(s.etiket)}" required aria-required="true" minlength="2" maxlength="30" data-etiket="${esc(g.baslik)} ${si + 1}. sayaç etiketi"></div>
          <div class="form-group"><label class="sr-only" for="${id}-d">${esc(s.etiket)} değeri</label><input class="form-control" id="${id}-d" name="${id}-d" type="number" value="${s.deger}" min="0" max="10000000" step="${s.ondalik ? '0.1' : '1'}" required aria-required="true" data-etiket="${esc(s.etiket)} değeri"${BICIM(s) ? ` aria-describedby="${id}-b"` : ''}>${BICIM(s) ? `<div class="form-help" id="${id}-b">${esc(BICIM(s))}</div>` : ''}</div>
          <div class="form-group"><label class="sr-only" for="${id}-a">${esc(s.etiket)} açıklaması</label><input class="form-control" id="${id}-a" name="${id}-a" value="${esc(s.aciklama)}" maxlength="50"></div>
        </div>`;
  }).join('')}
      </div>
    </fieldset>`).join('');

  const grafikler = Object.entries(ist.grafikler).map(([k, g]) => `
    <fieldset class="panel-fieldset">
      <legend>Grafik — ${esc(g.baslik)}</legend>
      <div class="form-group">
        <label class="form-label" for="r-g-${k}-baslik">Grafik başlığı <span class="required" aria-hidden="true">*</span></label>
        <input class="form-control" id="r-g-${k}-baslik" name="r-g-${k}-baslik" value="${esc(g.baslik)}" required aria-required="true" minlength="5" maxlength="60">
      </div>
      <div class="form-group">
        <label class="form-label" for="r-g-${k}-aciklama">Açıklama</label>
        <textarea class="form-control" id="r-g-${k}-aciklama" name="r-g-${k}-aciklama" rows="2" maxlength="260">${esc(g.aciklama)}</textarea>
      </div>
      <div class="rakam-seri" role="group" aria-label="${esc(g.baslik)} verileri (${esc(g.seriler[0].ad)})">
        ${g.etiketler.map((e, i) => `<div class="form-group rakam-seri__hucre">
          <label class="form-label" for="r-g-${k}-${i}">${esc(e)}</label>
          <input class="form-control" id="r-g-${k}-${i}" name="r-g-${k}-${i}" type="number" value="${g.seriler[0].veri[i]}" min="0" max="10000000" step="1" required aria-required="true" data-etiket="${esc(g.baslik)} — ${esc(e)}" data-grafik="${k}">
        </div>`).join('')}
      </div>
      <p class="rakam-durum" data-tutarlilik="${k}" aria-live="polite"></p>
    </fieldset>`).join('');

  form.querySelector('[data-rakam-alanlar]').innerHTML = gruplar + grafikler;
}

const seri = (form, k) => ist.grafikler[k].etiketler.map((_, i) => Number(form.elements[`r-g-${k}-${i}`].value) || 0);
const sayacAlani = (form, etiket) => {
  for (const [gi, g] of ist.gruplar.entries()) {
    const si = g.sayaclar.findIndex((s) => s.etiket === etiket);
    if (si >= 0) {return form.elements[`r-s-${gi}-${si}-d`];}
  }
  return null;
};

/** Tutarlılık kuralları → [{ grafik, alan, tamam, mesaj }] */
export function rakamTutarlilik(form) {
  const sonuc = [];
  for (const k of ['kategori', 'kanal']) {
    const t = seri(form, k).reduce((a, b) => a + b, 0);
    sonuc.push({ grafik: k, alan: form.elements[`r-g-${k}-0`], tamam: t === 100, mesaj: t === 100 ? 'Payların toplamı %100.' : `Payların toplamı %${t}; %100 olmalı.` });
  }
  const yil = seri(form, 'yillikSiparis').reduce((a, b) => a + b, 0);
  const top = sayacAlani(form, 'Toplam sipariş');
  if (top) {
    const tamam = yil === Number(top.value);
    sonuc.push({ grafik: 'yillikSiparis', alan: top, tamam, mesaj: tamam ? `Yıllık siparişlerin toplamı ${yil.toLocaleString('tr-TR')} — "Toplam sipariş" sayacıyla aynı.` : `Yıllık siparişlerin toplamı ${yil.toLocaleString('tr-TR')}, ama "Toplam sipariş" sayacı ${Number(top.value).toLocaleString('tr-TR')}. İkisi aynı olmalı.` });
  }
  const urun = sayacAlani(form, 'Ürün');
  if (urun && Number(urun.value) !== urunler.length) {
    sonuc.push({ grafik: '', alan: urun, tamam: false, mesaj: `"Ürün" sayacı ${urun.value}, ama katalogda ${urunler.length} ürün var.` });
  }
  return sonuc;
}

export function rakamDurumYaz(form) {
  const kurallar = rakamTutarlilik(form);
  form.querySelectorAll('[data-tutarlilik]').forEach((p) => {
    const ilgili = kurallar.filter((x) => x.grafik === p.dataset.tutarlilik);
    p.hidden = !ilgili.length;
    p.className = `rakam-durum${ilgili.some((x) => !x.tamam) ? ' is-hata' : ' is-tamam'}`;
    p.textContent = ilgili.map((x) => `${x.tamam ? '✓' : '✗'} ${x.mesaj}`).join(' ');
  });
  return kurallar.filter((x) => !x.tamam).map((x) => [x.alan, x.mesaj]);
}

export function rakamKaydi(form) {
  const v = (n) => form.elements[n]?.value.trim() ?? '';
  return {
    dosya: 'src/data/istatistikler.json',
    kayit: {
      ...ist,
      guncelleme: new Date().toISOString().slice(0, 10),
      gruplar: ist.gruplar.map((g, gi) => ({
        ...g,
        sayaclar: g.sayaclar.map((s, si) => ({ ...s, deger: Number(v(`r-s-${gi}-${si}-d`)), etiket: v(`r-s-${gi}-${si}-e`), aciklama: v(`r-s-${gi}-${si}-a`) }))
      })),
      grafikler: Object.fromEntries(Object.entries(ist.grafikler).map(([k, g]) => [k, {
        ...g,
        baslik: v(`r-g-${k}-baslik`),
        aciklama: v(`r-g-${k}-aciklama`),
        seriler: [{ ...g.seriler[0], veri: seri(form, k) }]
      }]))
    }
  };
}
