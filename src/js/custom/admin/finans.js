// ─────────────────────────────────────────────────────────────────────────────
//  FİNANS MODÜLÜ (admin/finans.html)
//
//  Gelir: istatistikler.json → aylikCiro (vitrindeki "Rakamlarla" ve gösterge
//  paneliyle AYNI veri). Gider: finans.json (kalem kalem, aylık).
//  Net kâr = ciro − giderler. Ürün marjları urunler.json → fiyat / maliyet.
// ─────────────────────────────────────────────────────────────────────────────

import ist from '../../../data/istatistikler.json';
import finans from '../../../data/finans.json';
import { urunler, fiyat, esc, statKart, BUGUN } from './veri.js';
import { csvIndir, csvPara } from './ortak.js';
import { grafikKur, temel, tlKisa } from './grafik.js';

const aylar = finans.aylar;
const ciro = ist.grafikler.aylikCiro.seriler[0].veri;
const kalemler = Object.entries(finans.giderler);
const gider = aylar.map((_, i) => kalemler.reduce((t, [, k]) => t + k.veri[i], 0));
const net = ciro.map((c, i) => c - gider[i]);
const toplam = (a) => a.reduce((x, y) => x + y, 0);
const yuzde = (x) => `%${(x * 100).toLocaleString('tr-TR', { maximumFractionDigits: 1 })}`;
const bir = (s) => document.querySelector(s);

function ozetCiz() {
  const son = aylar.length - 1;
  const enIyi = net.indexOf(Math.max(...net));
  const zarar = net.filter((n) => n < 0).length;
  bir('[data-finans-ozet]').innerHTML = [
    statKart({ etiket: 'Ciro (Oca–Kas)', deger: fiyat(toplam(ciro)), alt: '"Rakamlarla" sayfasıyla aynı', ikonAd: 'ciro', renk: 'blue' }),
    statKart({ etiket: 'Toplam gider', deger: fiyat(toplam(gider)), alt: `${kalemler.length} kalem · ciroya oranı ${yuzde(toplam(gider) / toplam(ciro))}`, ikonAd: 'sepet', renk: 'red' }),
    statKart({ etiket: 'Net kâr', deger: fiyat(toplam(net)), alt: `kâr marjı ${yuzde(toplam(net) / toplam(ciro))} · ${zarar} ay zarar`, ikonAd: 'kalp', renk: 'green' }),
    statKart({ etiket: `${aylar[son]} ayı net kâr`, deger: fiyat(net[son]), alt: `en iyi ay: ${aylar[enIyi]} · marj ${yuzde(net[son] / ciro[son])}`, ikonAd: 'acik', renk: 'purple' })
  ].join('');
}

function tabloCiz() {
  bir('[data-finans-baslik]').innerHTML = `<tr><th scope="col">Ay</th><th scope="col" class="sag">Ciro</th>${kalemler.map(([, k]) => `<th scope="col" class="sag">${esc(k.ad)}</th>`).join('')}<th scope="col" class="sag">Gider</th><th scope="col" class="sag">Net kâr</th><th scope="col" class="sag">Marj</th></tr>`;
  bir('[data-finans-satirlar]').innerHTML = aylar.map((a, i) => `
    <tr${net[i] < 0 ? ' class="is-zarar"' : ''}><th scope="row">${esc(a)}</th><td class="sag">${fiyat(ciro[i])}</td>${kalemler.map(([, k]) => `<td class="sag">${fiyat(k.veri[i])}</td>`).join('')}
      <td class="sag">${fiyat(gider[i])}</td><td class="sag cell-strong">${fiyat(net[i])}${net[i] < 0 ? '<span class="sr-only"> (zarar)</span>' : ''}</td><td class="sag">${yuzde(net[i] / ciro[i])}</td></tr>`).join('');
  bir('[data-finans-toplam]').innerHTML = `<tr><th scope="row">Toplam</th><td class="sag">${fiyat(toplam(ciro))}</td>${kalemler.map(([, k]) => `<td class="sag">${fiyat(toplam(k.veri))}</td>`).join('')}
    <td class="sag">${fiyat(toplam(gider))}</td><td class="sag">${fiyat(toplam(net))}</td><td class="sag">${yuzde(toplam(net) / toplam(ciro))}</td></tr>`;
}

function yanCiz() {
  bir('[data-finans-kalemler]').innerHTML = `<ul class="cubuk-liste">${kalemler.map(([, k]) => ({ ...k, t: toplam(k.veri) })).sort((a, b) => b.t - a.t).map((k) => `
    <li><div class="cubuk-liste__ust"><span>${esc(k.ad)}</span><span class="cell-strong">${fiyat(k.t)} <span class="tablo-alt">(${yuzde(k.t / toplam(gider))})</span></span></div>
      <div class="cubuk-liste__iz" aria-hidden="true"><span style="width:${Math.min(100, Math.round((k.t / toplam(gider)) * 100 / 0.35))}%"></span></div>
      <div class="tablo-alt">${esc(k.aciklama)}</div></li>`).join('')}</ul>`;
  bir('[data-finans-urunler]').innerHTML = `<ul class="panel-liste">${[...urunler].sort((a, b) => (b.fiyat - b.maliyet) / b.fiyat - (a.fiyat - a.maliyet) / a.fiyat).map((u) => `
    <li><img src="${import.meta.env.BASE_URL}images/${esc(u.gorseller[0].src)}" alt="" width="40" height="30">
      <div><div class="cell-strong">${esc(u.ad)}</div><div class="tablo-alt">${fiyat(u.fiyat)} − ${fiyat(u.maliyet)} = ${fiyat(u.fiyat - u.maliyet)}</div></div>
      <span class="status status-green">${yuzde((u.fiyat - u.maliyet) / u.fiyat)}</span></li>`).join('')}</ul>
    <p class="tablo-alt" style="margin:10px 0 0">Brüt marj yalnız ürün maliyetini içerir; ambalaj, kargo, komisyon ve ekip giderleri yukarıdaki kalemlerdedir. <a href="urunler.html">Ürün listesi</a></p>`;
}

function grafikleriCiz() {
  const aylikEl = bir('[data-finans-grafik="aylik"]');
  const dagEl = bir('[data-finans-grafik="dagilim"]');
  const enIyi = net.indexOf(Math.max(...net));
  aylikEl.setAttribute('aria-label', `2026 aylık ciro ve gider sütun grafiği, net kâr çizgisi. Yıllık ciro ${fiyat(toplam(ciro))}, gider ${fiyat(toplam(gider))}, net kâr ${fiyat(toplam(net))}. En kârlı ay ${aylar[enIyi]} (${fiyat(net[enIyi])}); ${net.filter((n) => n < 0).length} ay zarar. Veriler aşağıdaki tabloda.`);
  const dagilim = kalemler.map(([, k]) => ({ name: k.ad, value: toplam(k.veri) }));
  dagEl.setAttribute('aria-label', `Gider dağılımı halka grafiği: ${dagilim.map((d) => `${d.name} ${yuzde(d.value / toplam(gider))}`).join(', ')}.`);

  grafikKur((echarts, r) => {
    const t = temel(r);
    const a = echarts.init(aylikEl);
    a.setOption({
      textStyle: t.textStyle,
      color: [r.mavi, r.kirmizi, r.yesil],
      legend: { top: 0, textStyle: { color: r.metin } },
      grid: { left: 56, right: 16, top: 36, bottom: 28 },
      tooltip: { ...t.tooltip, trigger: 'axis', valueFormatter: t.para },
      xAxis: { type: 'category', data: aylar, ...t.eksenX },
      yAxis: { type: 'value', ...t.eksenY, axisLabel: { ...t.eksenY.axisLabel, formatter: tlKisa } },
      series: [
        { name: 'Ciro', type: 'bar', data: ciro, barGap: '10%', itemStyle: { borderRadius: [4, 4, 0, 0] } },
        { name: 'Gider', type: 'bar', data: gider, itemStyle: { borderRadius: [4, 4, 0, 0], opacity: 0.8 } },
        { name: 'Net kâr', type: 'line', data: net, smooth: true, symbolSize: 7, lineStyle: { width: 3 } }
      ]
    });
    const d = echarts.init(dagEl);
    d.setOption({
      textStyle: t.textStyle,
      color: [r.birincil, r.vurgu, r.mavi, r.sari, r.yesil, r.gri, '#0891b2'],
      tooltip: { ...t.tooltip, trigger: 'item', formatter: ({ name, value, percent }) => `${esc(name)}: ${fiyat(value)} (%${percent})` },
      legend: { bottom: 0, type: 'scroll', textStyle: { color: r.metin } },
      series: [{ type: 'pie', radius: ['48%', '72%'], center: ['50%', '42%'], label: { show: false }, itemStyle: { borderColor: r.zemin, borderWidth: 2, borderRadius: 4 }, data: dagilim }]
    });
    return [a, d];
  });
}

export function initFinans() {
  ozetCiz();
  tabloCiz();
  yanCiz();
  grafikleriCiz();
  bir('[data-finans-csv]').addEventListener('click', () => csvIndir(`finans-${BUGUN}.csv`, [
    ['Ay', 'Ciro', ...kalemler.map(([, k]) => k.ad), 'Toplam gider', 'Net kâr'],
    ...aylar.map((a, i) => [`${a} 2026`, csvPara(ciro[i]), ...kalemler.map(([, k]) => csvPara(k.veri[i])), csvPara(gider[i]), csvPara(net[i])])
  ], 'Finans tablosu CSV olarak indirildi'));
}
