// ─────────────────────────────────────────────────────────────────────────────
//  RAPORLAR MODÜLÜ (admin/raporlar.html)
//
//  Dört rapor (ECharts): en çok satan ürünler, aylık ciro trendi, satış kanalı
//  dağılımı, müşteri kazanımı. Ciro ve kanal istatistikler.json'dan (vitrindeki
//  "Rakamlarla" ile aynı), ürün adetleri / aylık sipariş / yeni müşteri
//  raporlar.json'dan. Her grafiğin verisi "tablo olarak göster" ile açılır.
//  "Yazdır / PDF" → yazdırma görünümü (kenar menü ve üst bar gizlenir).
// ─────────────────────────────────────────────────────────────────────────────

import ist from '../../../data/istatistikler.json';
import rapor from '../../../data/raporlar.json';
import { urunBul, fiyat, esc, statKart } from './veri.js';
import { grafikKur, temel, tlKisa } from './grafik.js';

const bir = (s) => document.querySelector(s);
const toplam = (a) => a.reduce((x, y) => x + y, 0);
const aylar = ist.grafikler.aylikCiro.etiketler;
const ciro = ist.grafikler.aylikCiro.seriler[0].veri;
const kanal = ist.grafikler.kanal;
const siparis = rapor.aylikSiparis;
const yeni = rapor.yeniMusteri;
const tekrar = siparis.map((s, i) => s - yeni[i]);
const urunler = Object.entries(rapor.urunSatis)
  .map(([id, adet]) => ({ id, adet, ad: urunBul(id)?.ad || id }))
  .sort((a, b) => b.adet - a.adet);
const kisaAd = (ad) => ad.split(' — ')[0];

const RAPORLAR = [
  {
    key: 'urun', baslik: 'En çok satan ürünler', alt: '2026 satış adedi',
    ozet: () => `Yatay sütun grafiği: ${urunler.map((u) => `${kisaAd(u.ad)} ${u.adet}`).join(', ')} adet.`,
    tablo: () => ({ basliklar: ['Ürün', 'Adet', 'Pay'], satirlar: urunler.map((u) => [u.ad, u.adet, `%${Math.round((u.adet / toplam(urunler.map((x) => x.adet))) * 100)}`]) })
  },
  {
    key: 'ciro', baslik: 'Aylık ciro trendi', alt: 'Ocak–Kasım · sipariş başına ortalama ile',
    ozet: () => `Çizgi grafik: en düşük ${aylar[ciro.indexOf(Math.min(...ciro))]} (${fiyat(Math.min(...ciro))}), en yüksek ${aylar[ciro.indexOf(Math.max(...ciro))]} (${fiyat(Math.max(...ciro))}).`,
    tablo: () => ({ basliklar: ['Ay', 'Ciro', 'Sipariş', 'Ortalama sepet'], satirlar: aylar.map((a, i) => [a, fiyat(ciro[i]), siparis[i], fiyat(ciro[i] / siparis[i])]) })
  },
  {
    key: 'kanal', baslik: 'Satış kanalı dağılımı', alt: '2026 siparişleri (yüzde)',
    ozet: () => `Halka grafik: ${kanal.etiketler.map((e, i) => `${e} %${kanal.seriler[0].veri[i]}`).join(', ')}.`,
    tablo: () => ({ basliklar: ['Kanal', 'Pay', 'Yaklaşık sipariş'], satirlar: kanal.etiketler.map((e, i) => [e, `%${kanal.seriler[0].veri[i]}`, Math.round((toplam(siparis) * kanal.seriler[0].veri[i]) / 100)]) })
  },
  {
    key: 'musteri', baslik: 'Müşteri kazanımı', alt: 'Yeni müşterinin ilk siparişi ve tekrar eden siparişler',
    ozet: () => `Yığılmış sütun grafiği: 2026'da ${toplam(yeni)} yeni müşteri, ${toplam(tekrar)} tekrar sipariş. Yeni müşteri en çok ${aylar[yeni.indexOf(Math.max(...yeni))]} ayında (${Math.max(...yeni)}).`,
    tablo: () => ({ basliklar: ['Ay', 'Yeni müşteri', 'Tekrar sipariş', 'Toplam sipariş'], satirlar: aylar.map((a, i) => [a, yeni[i], tekrar[i], siparis[i]]) })
  }
];

function iskelet() {
  bir('[data-rapor-grafikler]').innerHTML = RAPORLAR.map((r) => {
    const t = r.tablo();
    return `
    <div class="card">
      <div class="card-header"><div><h2 class="card-title" id="rp-${r.key}">${esc(r.baslik)}</h2><div class="card-subtitle">${esc(r.alt)}</div></div></div>
      <div class="card-body">
        <div class="panel-grafik rapor-grafik" data-rapor-grafik="${r.key}" role="img" aria-label="${esc(`${r.baslik}. ${r.ozet()}`)}"></div>
        <details class="rapor-tablo">
          <summary>Verileri tablo olarak göster</summary>
          <div class="tablo-kutu" tabindex="0" role="region" aria-label="${esc(r.baslik)} tablosu">
            <table class="table"><caption class="sr-only">${esc(r.baslik)}</caption>
              <thead><tr>${t.basliklar.map((b, i) => `<th scope="col"${i ? ' class="sag"' : ''}>${esc(b)}</th>`).join('')}</tr></thead>
              <tbody>${t.satirlar.map((s) => `<tr>${s.map((h, i) => (i ? `<td class="sag">${esc(h)}</td>` : `<th scope="row">${esc(h)}</th>`)).join('')}</tr>`).join('')}</tbody>
            </table>
          </div>
        </details>
      </div>
    </div>`;
  }).join('');
}

function ozetCiz() {
  const kas = aylar.length - 1;
  bir('[data-rapor-ozet]').innerHTML = [
    statKart({ etiket: '2026 sipariş', deger: toplam(siparis).toLocaleString('tr-TR'), alt: `Kasım'da ${siparis[kas]} · "Rakamlarla" ile aynı`, ikonAd: 'siparis', renk: 'blue' }),
    statKart({ etiket: 'Ortalama sepet', deger: fiyat(toplam(ciro) / toplam(siparis)), alt: `Kasım ${fiyat(ciro[kas] / siparis[kas])}`, ikonAd: 'sepet', renk: 'purple' }),
    statKart({ etiket: 'Yeni müşteri', deger: toplam(yeni), alt: `Ekim–Kasım: ${yeni[kas - 1] + yeni[kas]} (site yayında)`, ikonAd: 'kisi', renk: 'green' }),
    statKart({ etiket: 'En çok satan', deger: kisaAd(urunler[0].ad), alt: `${urunler[0].adet} adet · 2026`, ikonAd: 'kalp', renk: 'yellow' })
  ].join('');

  const ilkDokuz = toplam(yeni.slice(0, 9)) / 9;
  const webPay = kanal.seriler[0].veri[kanal.etiketler.indexOf('Web sitesi')];
  bir('[data-rapor-icgoru]').innerHTML = [
    `<strong>${esc(kisaAd(urunler[0].ad))}</strong> yılın en çok satan ürünü (${urunler[0].adet} adet); onu <strong>${esc(kisaAd(urunler[1].ad))}</strong> izliyor.`,
    `Aylık yeni müşteri ortalaması Ocak–Eylül arasında ${Math.round(ilkDokuz)} iken web sitesinin yayına girdiği <strong>Ekim–Kasım</strong> döneminde ${Math.round((yeni[kas - 1] + yeni[kas]) / 2)} oldu; web sitesinin siparişlerdeki payı şimdiden <strong>%${webPay}</strong>.`,
    `<strong>Temmuz–Ağustos</strong> en sakin dönem (yaz tatili); Kasım cirosu (${fiyat(ciro[kas])}) yılın en yükseği — yılbaşı öncesi stok planlaması bu yüzden kritik.`,
    `Instagram'ın siparişlerdeki payı hâlâ <strong>%${kanal.seriler[0].veri[0]}</strong>; pazaryeri komisyonundan kaçınmak için web sitesine özel kuponlar (Kampanya & kupon) öne çıkarılabilir.`
  ].map((m) => `<li>${m}</li>`).join('');
}

function grafikleriCiz() {
  grafikKur((echarts, r) => {
    const t = temel(r);
    const g = (k) => echarts.init(bir(`[data-rapor-grafik="${k}"]`));
    const urun = g('urun');
    urun.setOption({
      textStyle: t.textStyle, grid: { left: 8, right: 36, top: 8, bottom: 8, containLabel: true },
      tooltip: { ...t.tooltip, trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: (n) => `${n} adet` },
      xAxis: { type: 'value', ...t.eksenY },
      yAxis: { type: 'category', inverse: true, data: urunler.map((u) => kisaAd(u.ad)), ...t.eksenX, axisLabel: { color: r.metin, width: 150, overflow: 'truncate' } },
      series: [{ type: 'bar', data: urunler.map((u) => u.adet), itemStyle: { color: r.birincil, borderRadius: [0, 4, 4, 0] }, label: { show: true, position: 'right', color: r.metin } }]
    });
    const c = g('ciro');
    c.setOption({
      textStyle: t.textStyle, grid: { left: 56, right: 56, top: 32, bottom: 28 },
      legend: { top: 0, textStyle: { color: r.metin } },
      tooltip: { ...t.tooltip, trigger: 'axis' },
      xAxis: { type: 'category', data: aylar, boundaryGap: false, ...t.eksenX },
      yAxis: [
        { type: 'value', ...t.eksenY, axisLabel: { ...t.eksenY.axisLabel, formatter: tlKisa } },
        { type: 'value', splitLine: { show: false }, axisLabel: { color: r.soluk, formatter: (n) => `${n} ₺` } }
      ],
      series: [
        { name: 'Ciro', type: 'line', data: ciro, smooth: true, symbolSize: 6, lineStyle: { color: r.birincil, width: 3 }, itemStyle: { color: r.birincil }, areaStyle: { color: `${r.marka}22` }, tooltip: { valueFormatter: t.para } },
        { name: 'Ortalama sepet', type: 'line', yAxisIndex: 1, data: ciro.map((x, i) => Math.round(x / siparis[i])), smooth: true, symbol: 'diamond', symbolSize: 7, lineStyle: { color: r.vurgu, type: 'dashed' }, itemStyle: { color: r.vurgu }, tooltip: { valueFormatter: t.para } }
      ]
    });
    const k = g('kanal');
    k.setOption({
      textStyle: t.textStyle, color: [r.vurgu, r.marka, r.mavi],
      tooltip: { ...t.tooltip, trigger: 'item', formatter: ({ name, value }) => `${esc(name)}: %${value}` },
      legend: { bottom: 0, textStyle: { color: r.metin }, formatter: (ad) => `${ad} %${kanal.seriler[0].veri[kanal.etiketler.indexOf(ad)]}` },
      series: [{ type: 'pie', radius: ['48%', '72%'], center: ['50%', '44%'], label: { show: false }, itemStyle: { borderColor: r.zemin, borderWidth: 3, borderRadius: 5 }, data: kanal.etiketler.map((e, i) => ({ name: e, value: kanal.seriler[0].veri[i] })) }]
    });
    const m = g('musteri');
    m.setOption({
      textStyle: t.textStyle, color: [r.yesil, r.mavi], grid: { left: 40, right: 16, top: 32, bottom: 28 },
      legend: { top: 0, textStyle: { color: r.metin } },
      tooltip: { ...t.tooltip, trigger: 'axis', axisPointer: { type: 'shadow' } },
      xAxis: { type: 'category', data: aylar, ...t.eksenX },
      yAxis: { type: 'value', ...t.eksenY },
      series: [
        { name: 'Yeni müşteri', type: 'bar', stack: 's', data: yeni },
        { name: 'Tekrar sipariş', type: 'bar', stack: 's', data: tekrar, itemStyle: { borderRadius: [4, 4, 0, 0] } }
      ]
    });
    return [urun, c, k, m];
  });
}

export function initRaporlar() {
  iskelet();
  ozetCiz();
  grafikleriCiz();
  bir('[data-rapor-yazdir]').addEventListener('click', () => window.print());
}
