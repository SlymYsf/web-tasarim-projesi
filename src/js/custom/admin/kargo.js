// ─────────────────────────────────────────────────────────────────────────────
//  KARGO & GÖNDERİ MODÜLÜ (admin/kargo.html)
//
//  Siparişlerdeki gönderi verisinden (gonderi: firma + takip, gecmis.kargoda /
//  teslim) hesaplanır; ayrı bir kargo dosyası yoktur.
//  • Kargoya hazırlanacaklar: hazırlanan ve yeni siparişler (16:00 kuralı)
//  • Gönderi takibi: takip no (kopyala), tahmini teslim (bölgeye göre iş günü),
//    gecikme uyarısı, gerçek teslim süresi
//  • Firmalar: paket sayısı, anlaşmalı ücret; müşteriden alınan kargo ücretiyle
//    karşılaştırma (ücretsiz kargonun maliyeti → Finans modülü)
// ─────────────────────────────────────────────────────────────────────────────

import { showToast } from '../../../v4/toast.js';
import {
  siparisler, BUGUN, KARGO_MALIYETI, KARGO_FIRMALARI, UCRETSIZ_KARGO_ESIGI, KARGO_UCRETI,
  fiyat, esc, tarihSaat, durumRozeti, teslimSuresi, teslimIsGunu, bolge, isGunuEkle, statKart
} from './veri.js';

const bir = (s) => document.querySelector(s);
const gun = (d) => new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short', weekday: 'short' }).format(d);
const saatFarki = (a, b) => (new Date(b) - new Date(a)) / 3600000;
const sureYaz = (sa) => (sa >= 24 ? `${Math.floor(sa / 24)} gün ${Math.round(sa % 24)} sa` : `${Math.round(sa)} sa`);
const bugun = new Date(BUGUN);

const gonderiler = siparisler.filter((s) => s.gonderi);
const hazirlanacak = siparisler
  .filter((s) => s.durum === 'hazirlaniyor' || s.durum === 'yeni')
  .sort((a, b) => (a.durum === b.durum ? a.tarih.localeCompare(b.tarih) : a.durum === 'hazirlaniyor' ? -1 : 1));
let filtre = 'yolda';

function tahmin(s) {
  const t = isGunuEkle(s.gecmis.kargoda, teslimIsGunu(s.il));
  if (s.gecmis.teslim) {return { tarih: t, durum: 'teslim' };}
  if (t < bugun) {return { tarih: t, durum: 'gecikti' };}
  return { tarih: t, durum: t.getTime() === bugun.getTime() ? 'bugun' : 'yolda' };
}

function ozetCiz() {
  const yolda = gonderiler.filter((s) => !s.gecmis.teslim);
  const teslim = gonderiler.filter((s) => s.gecmis.teslim);
  const ort = teslim.length ? teslim.reduce((t, s) => t + saatFarki(s.gecmis.kargoda, s.gecmis.teslim), 0) / teslim.length : 0;
  const gider = gonderiler.reduce((t, s) => t + (KARGO_MALIYETI[s.gonderi.firma] || 0), 0);
  const tahsil = gonderiler.reduce((t, s) => t + s.kargo, 0);
  bir('[data-kargo-ozet]').innerHTML = [
    statKart({ etiket: 'Kargoya hazırlanacak', deger: hazirlanacak.length, alt: `${hazirlanacak.filter((s) => s.durum === 'hazirlaniyor').length} paket hazırlanıyor · son teslim 16:00`, ikonAd: 'sepet', renk: 'yellow' }),
    statKart({ etiket: 'Yolda', deger: yolda.length, alt: `${yolda.filter((s) => tahmin(s).durum === 'bugun').length} paketin bugün teslimi bekleniyor`, ikonAd: 'kargo', renk: 'purple' }),
    statKart({ etiket: 'Ort. teslim süresi', deger: sureYaz(ort), alt: `kargoya verilişten teslime · ${teslim.length} gönderi`, ikonAd: 'acik', renk: 'green' }),
    statKart({ etiket: 'Kargo gideri', deger: fiyat(gider), alt: `müşteriden alınan ${fiyat(tahsil)} · fark ${fiyat(tahsil - gider)}`, ikonAd: 'ciro', renk: 'red' })
  ].join('');
}

function hazirCiz() {
  const ucretsiz = hazirlanacak.filter((s) => s.kargo === 0).length;
  bir('[data-kargo-hazir-alt]').textContent = `${hazirlanacak.length} sipariş · ${ucretsiz} tanesi ücretsiz kargolu (${fiyat(UCRETSIZ_KARGO_ESIGI)} üzeri)`;
  bir('[data-kargo-hazir]').innerHTML = hazirlanacak.map((s) => `
    <tr>
      <td><a class="siparis-no" href="siparisler.html#${encodeURIComponent(s.no)}">${esc(s.no)}</a><div class="tablo-alt">${esc(tarihSaat(s.tarih))}</div></td>
      <td><span class="cell-strong">${esc(s.musteri)}</span><div class="tablo-alt">${esc(s.ilce)}, ${esc(s.il)}</div></td>
      <td>${esc(bolge(s.il))}<div class="tablo-alt">${esc(teslimSuresi(s.il))}</div></td>
      <td class="sag">${s.kalemler.reduce((t, k) => t + k.adet, 0)} ürün${s.kalemler.some((k) => k.urun.includes('kupa')) ? '<div class="tablo-alt">kırılgan</div>' : ''}</td>
      <td class="sag">${s.kargo === 0 ? '<span class="status status-green">Ücretsiz</span>' : fiyat(KARGO_UCRETI)}</td>
      <td>${durumRozeti(s.durum)}</td>
    </tr>`).join('');
}

const TAHMIN_ROZET = {
  teslim: ['status-green', 'Teslim edildi'],
  yolda: ['status-purple', 'Yolda'],
  bugun: ['status-yellow', 'Bugün bekleniyor'],
  gecikti: ['status-red', 'Gecikti']
};

function takipCiz() {
  const secenek = [['yolda', 'Yolda'], ['teslim', 'Teslim edildi'], ['tumu', 'Tümü']];
  const say = (k) => (k === 'tumu' ? gonderiler.length : gonderiler.filter((s) => (k === 'teslim') === !!s.gecmis.teslim).length);
  bir('[data-kargo-filtre]').innerHTML = secenek.map(([k, ad]) => `
    <label><input type="radio" name="kargo-filtre" value="${k}"${filtre === k ? ' checked' : ''}><span>${ad} <span class="siparis-sayac">${say(k)}</span></span></label>`).join('');
  const liste = gonderiler
    .filter((s) => filtre === 'tumu' || (filtre === 'teslim') === !!s.gecmis.teslim)
    .sort((a, b) => b.gecmis.kargoda.localeCompare(a.gecmis.kargoda));
  bir('[data-kargo-takip-alt]').textContent = `${liste.length} gönderi`;
  bir('[data-kargo-takip]').innerHTML = liste.map((s) => {
    const t = tahmin(s);
    const [sinif, ad] = TAHMIN_ROZET[t.durum];
    return `
    <tr>
      <td><a class="siparis-no" href="siparisler.html#${encodeURIComponent(s.no)}">${esc(s.no)}</a>${s.durum === 'iade' ? `<div>${durumRozeti('iade')}</div>` : ''}</td>
      <td><span class="cell-strong">${esc(s.musteri)}</span><div class="tablo-alt">${esc(s.il)} · ${esc(teslimSuresi(s.il))}</div></td>
      <td>${esc(s.gonderi.firma)}<div class="kargo-takip"><span class="cell-mono">${esc(s.gonderi.takip)}</span>
        <button type="button" class="btn btn-ghost btn-sm" data-kopyala="${esc(s.gonderi.takip)}" aria-label="${esc(s.no)} takip numarasını kopyala">Kopyala</button></div></td>
      <td>${esc(tarihSaat(s.gecmis.kargoda))}</td>
      <td>${s.gecmis.teslim
    ? `${esc(tarihSaat(s.gecmis.teslim))}<div class="tablo-alt">${sureYaz(saatFarki(s.gecmis.kargoda, s.gecmis.teslim))} sürdü</div>`
    : `tahmini ${esc(gun(t.tarih))}`}</td>
      <td><span class="status ${sinif}">${ad}</span></td>
    </tr>`;
  }).join('');
}

function yanCiz() {
  bir('[data-kargo-firmalar]').innerHTML = `<table class="table kargo-firma"><caption class="sr-only">Kargo firmalarına göre gönderi sayısı ve maliyet</caption>
    <thead><tr><th scope="col">Firma</th><th scope="col" class="sag">Paket</th><th scope="col" class="sag">Birim</th><th scope="col" class="sag">Toplam</th></tr></thead>
    <tbody>${KARGO_FIRMALARI.map((f) => {
    const n = gonderiler.filter((s) => s.gonderi.firma === f).length;
    return `<tr><th scope="row">${esc(f)}</th><td class="sag">${n}</td><td class="sag">${fiyat(KARGO_MALIYETI[f])}</td><td class="sag cell-strong">${fiyat(n * KARGO_MALIYETI[f])}</td></tr>`;
  }).join('')}</tbody></table>
    <p class="tablo-alt" style="margin:10px 0 0">Ücretsiz kargolu siparişlerde (${fiyat(UCRETSIZ_KARGO_ESIGI)} üzeri) kargo bedeli bize kalır; bu fark Finans sayfasında gider olarak görünür.</p>`;
  bir('[data-kargo-kurallar]').innerHTML = `<ul class="besleme-liste">
      <li><strong>Kocaeli içi</strong> → ertesi iş günü</li>
      <li><strong>Marmara</strong> → 1–2 iş günü</li>
      <li><strong>Diğer iller</strong> → 2–3 iş günü</li>
      <li>16:00'ya kadar hazırlanan paket <strong>aynı gün</strong> kargoya verilir; hafta sonu sayılmaz.</li>
      <li>${fiyat(UCRETSIZ_KARGO_ESIGI)} altı siparişte müşteriden ${fiyat(KARGO_UCRETI)} kargo ücreti alınır.</li>
    </ul>`;
}

export function initKargo() {
  ozetCiz();
  hazirCiz();
  takipCiz();
  yanCiz();
  bir('[data-kargo-filtre]').addEventListener('change', (e) => {
    filtre = e.target.value;
    takipCiz();
  });
  bir('[data-kargo-takip]').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-kopyala]');
    if (!b) {return;}
    try {
      await window.navigator.clipboard.writeText(b.dataset.kopyala);
      showToast(`Takip numarası kopyalandı: ${b.dataset.kopyala}`, { variant: 'success' });
    } catch {
      showToast('Kopyalanamadı — numarayı seçip kopyalayabilirsiniz.', { variant: 'error' });
    }
  });
}
