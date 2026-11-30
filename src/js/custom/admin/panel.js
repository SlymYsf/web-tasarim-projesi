// ─────────────────────────────────────────────────────────────────────────────
//  GÖSTERGE PANELİ (admin/index.html)
//
//  Şablonun bileşenleri kullanılır: .stat kartları, .table, .status rozetleri,
//  .card yapısı. Tüm sayılar veriden hesaplanır (elle yazılmaz).
//  Grafikler vitrindeki "Rakamlarla" sayfasıyla AYNI istatistik dosyasını
//  okur → panel ve vitrin hiçbir zaman farklı rakam göstermez.
// ─────────────────────────────────────────────────────────────────────────────

import ist from '../../../data/istatistikler.json';
import {
  urunler, siparisler, talepler, BUGUN, DUSUK_STOK, fiyat, tarihSaat, esc,
  urunBul, durumRozeti, TALEP_TURU, kisaltma
} from './veri.js';

const ikon = {
  siparis: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 4h2l2.4 11.2a2 2 0 002 1.6h8.2a2 2 0 002-1.5L21 8H6"/><circle cx="10" cy="20" r="1.2"/><circle cx="17" cy="20" r="1.2"/></svg>',
  ciro: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M7 4v16M7 9l10-4M7 14l10-4M5 20h14"/></svg>',
  kargo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/></svg>',
  stok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 3l9 16H3z"/><path d="M12 10v4M12 17h.01"/></svg>'
};

function statKart({ etiket, deger, alt, ikonAd, renk, uyari }) {
  return `
    <div class="card">
      <div class="stat">
        <div class="stat-icon ${renk}">${ikon[ikonAd]}</div>
        <div class="stat-content">
          <div class="stat-label">${esc(etiket)}</div>
          <div class="stat-value-row"><span class="stat-value">${deger}</span>${uyari ? `<span class="status status-red">${esc(uyari)}</span>` : ''}</div>
          <div class="stat-subtext">${alt}</div>
        </div>
      </div>
    </div>`;
}

export function initPanel() {
  const bugun = siparisler.filter((s) => s.tarih.startsWith(BUGUN));
  const bugunCiro = bugun.reduce((t, s) => t + s.toplam, 0);
  const hazirlanacak = siparisler.filter((s) => s.durum === 'hazirlaniyor' || s.durum === 'yeni');
  const dusuk = urunler.filter((u) => u.stok <= DUSUK_STOK).sort((a, b) => a.stok - b.stok);
  const acikTalep = talepler.filter((t) => t.durum === 'acik');

  // ── Özet kartları ─────────────────────────────────────────────────────────
  document.querySelector('[data-panel-ozet]').innerHTML = [
    statKart({ etiket: 'Bugünkü siparişler', deger: bugun.length, alt: `${bugun.filter((s) => s.durum === 'yeni').length} tanesi onay bekliyor`, ikonAd: 'siparis', renk: 'blue' }),
    statKart({ etiket: 'Bugünkü ciro', deger: fiyat(bugunCiro), alt: `ort. sepet ${fiyat(bugun.length ? bugunCiro / bugun.length : 0)}`, ikonAd: 'ciro', renk: 'green' }),
    statKart({ etiket: 'Kargoya hazırlanacak', deger: hazirlanacak.length, alt: 'yeni + hazırlanıyor · son teslim 16:00', ikonAd: 'kargo', renk: 'purple' }),
    statKart({ etiket: 'Düşük stok', deger: dusuk.length, alt: `stok ≤ ${DUSUK_STOK} olan ürün`, ikonAd: 'stok', renk: 'red', uyari: dusuk.length ? 'Dikkat' : '' })
  ].join('');

  // ── Son siparişler tablosu ────────────────────────────────────────────────
  document.querySelector('[data-panel-siparisler]').innerHTML = `
    <div class="table-responsive" tabindex="0" role="region" aria-label="Son siparişler tablosu">
      <table class="table">
        <caption class="sr-only">Son 6 sipariş</caption>
        <thead><tr><th scope="col">Sipariş</th><th scope="col">Müşteri</th><th scope="col">Ürünler</th><th scope="col">Kanal</th><th scope="col">Tutar</th><th scope="col">Durum</th></tr></thead>
        <tbody>
          ${siparisler.slice(0, 6).map((s) => `
            <tr>
              <td class="cell-mono">${esc(s.no)}<div class="tablo-alt">${esc(tarihSaat(s.tarih))}</div></td>
              <td><div class="cell-customer"><div class="cell-avatar" aria-hidden="true">${esc(kisaltma(s.musteri))}</div><span class="cell-strong">${esc(s.musteri)}</span></div><div class="tablo-alt">${esc(s.il)}</div></td>
              <td>${s.kalemler.map((k) => `${k.adet} × ${esc(urunBul(k.urun)?.ad || k.urun)}`).join('<br>')}</td>
              <td>${esc(s.kanal)}</td>
              <td class="cell-strong">${fiyat(s.toplam)}</td>
              <td>${durumRozeti(s.durum)}</td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>`;

  // ── Düşük stok ────────────────────────────────────────────────────────────
  document.querySelector('[data-panel-stok]').innerHTML = dusuk.length
    ? `<ul class="panel-liste">${dusuk.map((u) => `
        <li>
          <img src="${import.meta.env.BASE_URL}images/${u.gorseller[0].src}" alt="" width="48" height="36">
          <div><div class="cell-strong">${esc(u.ad)}</div><div class="tablo-alt">Kalan: <strong>${u.stok} adet</strong></div></div>
          <a class="btn btn-outline btn-sm" href="urun-form.html?id=${encodeURIComponent(u.id)}">Stok gir<span class="sr-only">: ${esc(u.ad)}</span></a>
        </li>`).join('')}</ul>`
    : '<p class="tablo-alt">Tüm ürünlerin stoğu yeterli.</p>';

  // ── Açık talepler (vitrindeki şikayet/öneri formundan) ────────────────────
  document.querySelector('[data-panel-talepler]').innerHTML = `<ul class="panel-liste">${acikTalep.map((t) => `
      <li>
        <div class="cell-avatar" aria-hidden="true">${esc(kisaltma(t.ad))}</div>
        <div>
          <div class="cell-strong">${esc(t.baslik)}</div>
          <div class="tablo-alt"><span class="status ${t.tur === 'sikayet' ? 'status-red' : t.tur === 'oneri' ? 'status-green' : 'status-blue'}">${TALEP_TURU[t.tur]}</span> ${esc(t.ad)} · ${esc(tarihSaat(t.tarih))}</div>
        </div>
      </li>`).join('')}</ul>`;

  grafikleriCiz();
}

// ── Grafikler (ECharts — şablonla aynı modüler içe aktarım) ─────────────────
async function grafikleriCiz() {
  const ciroEl = document.querySelector('[data-panel-grafik="ciro"]');
  const kanalEl = document.querySelector('[data-panel-grafik="kanal"]');
  if (!ciroEl && !kanalEl) {return;}

  const [echarts, { LineChart, PieChart }, { GridComponent, TooltipComponent, LegendComponent }, { CanvasRenderer }] = await Promise.all([
    import('echarts/core'), import('echarts/charts'), import('echarts/components'), import('echarts/renderers')
  ]);
  echarts.use([LineChart, PieChart, GridComponent, TooltipComponent, LegendComponent, CanvasRenderer]);

  const kurulu = [];
  const ciz = () => {
    kurulu.forEach((i) => i.dispose());
    kurulu.length = 0;
    const cs = getComputedStyle(document.body);
    const v = (n, y) => cs.getPropertyValue(n).trim() || y;
    const r = { p: v('--primary', '#bd4700'), b: v('--brand', '#ff6000'), a: v('--accent', '#7723db'), t: v('--text', '#1e293b'), m: v('--text-muted', '#64748b'), bd: v('--border-color', '#e2e8f0'), s: v('--bg-surface', '#fff') };
    const tip = { backgroundColor: r.s, borderColor: r.bd, textStyle: { color: r.t } };

    if (ciroEl) {
      const g = ist.grafikler.aylikCiro;
      const c = echarts.init(ciroEl);
      c.setOption({
        textStyle: { fontFamily: 'Inter, sans-serif', color: r.m },
        grid: { left: 56, right: 16, top: 16, bottom: 28 },
        tooltip: { ...tip, trigger: 'axis', valueFormatter: (n) => fiyat(n) },
        xAxis: { type: 'category', data: g.etiketler, boundaryGap: false, axisLine: { lineStyle: { color: r.bd } }, axisTick: { show: false }, axisLabel: { color: r.m } },
        yAxis: { type: 'value', splitLine: { lineStyle: { color: r.bd, type: [4, 4] } }, axisLabel: { color: r.m, formatter: (n) => `${n / 1000} B` } },
        series: [{
          name: 'Ciro', type: 'line', smooth: true, data: g.seriler[0].veri, symbolSize: 6,
          lineStyle: { color: r.p, width: 2.5 }, itemStyle: { color: r.p },
          areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: `${r.b}44` }, { offset: 1, color: `${r.b}00` }]) }
        }]
      });
      kurulu.push(c);
    }
    if (kanalEl) {
      const g = ist.grafikler.kanal;
      const c = echarts.init(kanalEl);
      c.setOption({
        color: [r.a, r.b, '#2563eb'],
        textStyle: { fontFamily: 'Inter, sans-serif' },
        tooltip: { ...tip, trigger: 'item', formatter: ({ name, value }) => `${esc(name)}: %${value}` },
        legend: { bottom: 0, textStyle: { color: r.t }, formatter: (ad) => `${ad} %${g.seriler[0].veri[g.etiketler.indexOf(ad)]}` },
        series: [{
          type: 'pie', radius: ['50%', '75%'], center: ['50%', '44%'], label: { show: false },
          itemStyle: { borderColor: r.s, borderWidth: 3, borderRadius: 5 },
          data: g.etiketler.map((e, i) => ({ name: e, value: g.seriler[0].veri[i] }))
        }]
      });
      kurulu.push(c);
    }
  };
  ciz();
  let zm;
  window.addEventListener('resize', () => { clearTimeout(zm); zm = setTimeout(() => kurulu.forEach((i) => i.resize()), 120); });
  new MutationObserver(ciz).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
}
