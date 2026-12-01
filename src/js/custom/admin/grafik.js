// ─────────────────────────────────────────────────────────────────────────────
//  PANEL GRAFİKLERİ — ECharts ortak kurulum (Finans, Raporlar)
//
//  Şablonla aynı modüler içe aktarım (yalnız kullanılan grafik türleri).
//  Renkler sayfanın CSS değişkenlerinden okunur; tema değişince ve pencere
//  boyutu değişince yeniden çizilir. Her grafik kutusu role="img" + özet
//  aria-label taşır; verinin tablo hâli sayfada ayrıca bulunur.
// ─────────────────────────────────────────────────────────────────────────────

import { fiyat } from './veri.js';

export const tlKisa = (n) => (Math.abs(n) >= 1000 ? `${(n / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} B` : String(n));

/** Sayfa renkleri (palet + tema) */
export function renkler() {
  const cs = getComputedStyle(document.body);
  const v = (n, y) => cs.getPropertyValue(n).trim() || y;
  return {
    birincil: v('--primary', '#bd4700'), marka: v('--brand', '#ff6000'), vurgu: v('--accent', '#7723db'),
    yesil: '#16a34a', kirmizi: '#dc2626', mavi: '#2563eb', sari: '#d97706', gri: '#64748b',
    metin: v('--text', '#1e293b'), soluk: v('--text-muted', '#64748b'), cizgi: v('--border-color', '#e2e8f0'), zemin: v('--bg-surface', '#fff')
  };
}

/** Ortak eksen/ipucu ayarları */
export function temel(r) {
  return {
    textStyle: { fontFamily: 'Inter, sans-serif', color: r.soluk },
    tooltip: { backgroundColor: r.zemin, borderColor: r.cizgi, textStyle: { color: r.metin } },
    eksenX: { axisLine: { lineStyle: { color: r.cizgi } }, axisTick: { show: false }, axisLabel: { color: r.soluk } },
    eksenY: { splitLine: { lineStyle: { color: r.cizgi, type: [4, 4] } }, axisLabel: { color: r.soluk } },
    para: (n) => fiyat(n)
  };
}

/**
 * @param {(echarts: object, r: object) => object[]} ciz  grafikleri kurup örneklerini döndürür
 */
export async function grafikKur(ciz) {
  const [echarts, grafikler, bilesenler, { CanvasRenderer }] = await Promise.all([
    import('echarts/core'), import('echarts/charts'), import('echarts/components'), import('echarts/renderers')
  ]);
  echarts.use([
    grafikler.BarChart, grafikler.LineChart, grafikler.PieChart,
    bilesenler.GridComponent, bilesenler.TooltipComponent, bilesenler.LegendComponent, CanvasRenderer
  ]);
  let kurulu = [];
  const yenidenCiz = () => {
    kurulu.forEach((i) => i.dispose());
    kurulu = ciz(echarts, renkler());
  };
  yenidenCiz();
  let zm;
  window.addEventListener('resize', () => {
    clearTimeout(zm);
    zm = setTimeout(() => kurulu.forEach((i) => i.resize()), 120);
  });
  new MutationObserver(yenidenCiz).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
}
