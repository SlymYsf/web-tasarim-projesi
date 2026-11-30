// ─────────────────────────────────────────────────────────────────────────────
//  RAKAMLARLA — sayaç kartları + ECharts grafikleri
//
//  İster: "Sayılarla KOÜ" tarzında, şablonun chart özelliği (ECharts) ile,
//  KOÜ verisi KOPYALANMADAN, projeye uyarlanmış istatistik sayfası.
//  Veri: src/data/istatistikler.json (CRM kayıtlarından türetilmiş gibi kurgu;
//  tutarlılığı hikâyedeki sabit gerçeklerle kontrol edildi).
//
//  <div data-sayaclar></div>
//  <figure data-grafik="yillikSiparis|kategori|kanal|aylikCiro|iller"></figure>
//
//  Not: Şablonun kendi grafik sistemi [data-chart] niteliğini dinler; çakışma
//  olmasın diye burada [data-grafik] kullanılır. ECharts, şablondaki gibi
//  yalnızca gereken modüller içe aktarılarak yüklenir.
// ─────────────────────────────────────────────────────────────────────────────

import veri from '../../../data/istatistikler.json';

const AZ_HAREKET = window.matchMedia('(prefers-reduced-motion: reduce)');
const sayiFmt = (n, ondalik = 0) =>
  new Intl.NumberFormat('tr-TR', { minimumFractionDigits: ondalik, maximumFractionDigits: ondalik }).format(n);
const tlFmt = (n) => new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 }).format(n);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ── Sayaçlar ────────────────────────────────────────────────────────────────
// Türkçede yüzde işareti sayıdan ÖNCE yazılır (%38) → "on" ön eki; birimler "son" eki.
const sayacMetni = (s, n) => `${s.on || ''}${sayiFmt(n, s.ondalik || 0)}${s.son || ''}`;

export function initSayaclar(root) {
  if (!root || root.dataset.bound) {return;}
  root.dataset.bound = '1';

  root.innerHTML = veri.gruplar
    .map((g, gi) => `
    <section class="sayac-grup" aria-labelledby="sg-${gi}">
      <h2 class="sayac-grup__baslik" id="sg-${gi}"><span aria-hidden="true">${g.ikon}</span> ${esc(g.baslik)}</h2>
      <ul class="sayac-izgara">
        ${g.sayaclar
    .map((s) => `
          <li class="sayac">
            <span class="sayac__deger" data-hedef="${s.deger}" data-ondalik="${s.ondalik || 0}" data-on="${esc(s.on || '')}" data-son="${esc(s.son || '')}">${sayacMetni(s, s.deger)}</span>
            <span class="sayac__etiket">${esc(s.etiket)}</span>
            <span class="sayac__aciklama">${esc(s.aciklama)}</span>
          </li>`)
    .join('')}
      </ul>
    </section>`)
    .join('');

  // Değerler HTML'de baştan doğru yazılıdır. Animasyon yalnızca sayaç ekrana
  // girince, "hareketi azalt" kapalıysa ve tarayıcı destekliyorsa oynar;
  // böylece hiçbir koşulda yanlış (0) değer ekranda kalmaz.
  if (AZ_HAREKET.matches || !('IntersectionObserver' in window)) {return;}

  const say = (el) => {
    const hedef = Number(el.dataset.hedef);
    const ondalik = Number(el.dataset.ondalik);
    const on = el.dataset.on;
    const son = el.dataset.son;
    const sure = 1400;
    const bas = performance.now();
    el.setAttribute('aria-hidden', 'true'); // sayarken ekran okuyucu ara değerleri okumasın
    let bitti = false;
    const bitir = () => {
      if (bitti) {return;}
      bitti = true;
      el.textContent = `${on}${sayiFmt(hedef, ondalik)}${son}`;
      el.removeAttribute('aria-hidden');
    };
    const kare = (t) => {
      if (bitti) {return;}
      const p = Math.min(1, (t - bas) / sure);
      const yumusak = 1 - (1 - p) ** 3;
      el.textContent = `${on}${sayiFmt(hedef * yumusak, ondalik)}${son}`;
      if (p < 1) {requestAnimationFrame(kare);}
      else {bitir();}
    };
    requestAnimationFrame(kare);
    // Yedek: sekme arka plana alınırsa tarayıcı kareleri durdurur ve sayaç
    // ara bir değerde kalabilir. Süre dolunca son değer mutlaka yazılır.
    setTimeout(bitir, sure + 150);
  };

  const io = new IntersectionObserver((girdiler) => {
    girdiler.forEach((g) => {
      if (!g.isIntersecting) {return;}
      io.unobserve(g.target);
      say(g.target);
    });
  }, { threshold: 0.6 });
  root.querySelectorAll('.sayac__deger').forEach((el) => io.observe(el));
}

// ── Grafikler ───────────────────────────────────────────────────────────────

/** Renkler: vitrin paleti <body> üzerinde tanımlı (şablon <html>'den okur). */
function renkler() {
  const cs = getComputedStyle(document.body);
  const v = (ad, yedek) => cs.getPropertyValue(ad).trim() || yedek;
  return {
    brand: v('--brand', '#ff6000'),
    primary: v('--primary', '#bd4700'),
    accent: v('--accent', '#7723db'),
    yesil: v('--tur-yeni-urun', '#1f9d55'),
    mavi: v('--tur-etkinlik', '#2563eb'),
    text: v('--text', '#24262a'),
    muted: v('--text-muted', '#63665f'),
    border: v('--site-border', '#e6e6e3'),
    surface: v('--site-surface', '#ffffff')
  };
}

const FONT = "'Inter', system-ui, sans-serif";

function temel(r) {
  return {
    textStyle: { fontFamily: FONT, color: r.muted, fontSize: 12 },
    animationDuration: AZ_HAREKET.matches ? 0 : 900,
    tooltip: {
      backgroundColor: r.surface,
      borderColor: r.border,
      borderWidth: 1,
      textStyle: { color: r.text, fontFamily: FONT, fontSize: 13 },
      extraCssText: 'border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.12);'
    }
  };
}

const eksenX = (r, veri) => ({
  type: 'category',
  data: veri,
  axisLine: { lineStyle: { color: r.border } },
  axisTick: { show: false },
  axisLabel: { color: r.muted, fontSize: 12 }
});
const eksenY = (r, bicim) => ({
  type: 'value',
  splitLine: { lineStyle: { color: r.border, type: [4, 4] } },
  axisLabel: { color: r.muted, fontSize: 12, formatter: bicim },
  axisLine: { show: false },
  axisTick: { show: false }
});

const SECENEKLER = {
  yillikSiparis(r, g, echarts) {
    const yillik = g.seriler[0].veri;
    let t = 0;
    const kumulatif = yillik.map((n) => (t += n));
    return {
      ...temel(r),
      grid: { left: 48, right: 52, top: 40, bottom: 30 },
      tooltip: { ...temel(r).tooltip, trigger: 'axis', valueFormatter: (n) => sayiFmt(n) },
      legend: { top: 0, right: 0, textStyle: { color: r.text }, itemWidth: 14, itemHeight: 10 },
      xAxis: eksenX(r, g.etiketler),
      yAxis: [eksenY(r, (n) => sayiFmt(n)), { ...eksenY(r, (n) => sayiFmt(n)), splitLine: { show: false } }],
      series: [
        {
          name: 'Yıllık sipariş',
          type: 'bar',
          data: yillik,
          barWidth: '46%',
          itemStyle: {
            borderRadius: [8, 8, 0, 0],
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: r.brand },
              { offset: 1, color: r.primary }
            ])
          },
          label: { show: true, position: 'top', color: r.text, fontWeight: 600, formatter: ({ value }) => sayiFmt(value) }
        },
        {
          name: 'Toplam (kümülatif)',
          type: 'line',
          yAxisIndex: 1,
          data: kumulatif,
          smooth: true,
          symbolSize: 8,
          lineStyle: { color: r.accent, width: 3 },
          itemStyle: { color: r.accent, borderColor: r.surface, borderWidth: 2 }
        }
      ]
    };
  },

  kategori(r, g, _e, dar) {
    return halka(r, g, [r.primary, r.accent, r.yesil], dar);
  },

  kanal(r, g, _e, dar) {
    return halka(r, g, [r.accent, r.brand, r.mavi], dar);
  },

  aylikCiro(r, g, echarts) {
    return {
      ...temel(r),
      // Üstte "Zirve" iğnesine yer (aksi hâlde kenarda kesiliyor)
      grid: { left: 64, right: 24, top: 56, bottom: 30 },
      tooltip: { ...temel(r).tooltip, trigger: 'axis', valueFormatter: (n) => tlFmt(n) },
      xAxis: { ...eksenX(r, g.etiketler), boundaryGap: false },
      yAxis: eksenY(r, (n) => `${sayiFmt(n / 1000)} B`),
      series: [{
        name: g.seriler[0].ad,
        type: 'line',
        data: g.seriler[0].veri,
        smooth: true,
        symbolSize: 7,
        lineStyle: { color: r.primary, width: 3 },
        itemStyle: { color: r.primary, borderColor: r.surface, borderWidth: 2 },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: `${r.brand}55` },
            { offset: 1, color: `${r.brand}00` }
          ])
        },
        markPoint: {
          symbol: 'pin',
          symbolSize: 46,
          itemStyle: { color: r.accent },
          label: { color: '#fff', fontSize: 10, formatter: () => 'Zirve' },
          data: [{ type: 'max', name: 'En yüksek' }]
        }
      }]
    };
  },

  iller(r, g) {
    const sirali = g.etiketler.map((e, i) => [e, g.seriler[0].veri[i]]).reverse();
    return {
      ...temel(r),
      grid: { left: 76, right: 48, top: 10, bottom: 20 },
      tooltip: { ...temel(r).tooltip, trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: (n) => `${sayiFmt(n)} sipariş` },
      xAxis: { ...eksenY(r, (n) => sayiFmt(n)) },
      yAxis: { ...eksenX(r, sirali.map((x) => x[0])), axisLabel: { color: r.text, fontSize: 13, fontWeight: 500 } },
      series: [{
        name: g.seriler[0].ad,
        type: 'bar',
        data: sirali.map((x) => x[1]),
        barWidth: '58%',
        itemStyle: { color: r.primary, borderRadius: [0, 8, 8, 0] },
        label: { show: true, position: 'right', color: r.text, fontWeight: 600, formatter: ({ value }) => sayiFmt(value) }
      }]
    };
  }
};

/**
 * Halka grafik. Yüzdeler lejantta da yazar ("Instagram %46"); dar ekranda
 * (< 480px) dıştaki etiketler kenardan taşıp kesildiği için gizlenir —
 * bilgi lejantta kalır.
 */
function halka(r, g, renk, dar = false) {
  const deger = Object.fromEntries(g.etiketler.map((e, i) => [e, g.seriler[0].veri[i]]));
  return {
    ...temel(r),
    color: renk,
    tooltip: { ...temel(r).tooltip, trigger: 'item', formatter: ({ name, value }) => `${esc(name)}: <b>%${value}</b>` },
    legend: {
      bottom: 0,
      textStyle: { color: r.text, fontSize: 13 },
      itemWidth: 12,
      itemHeight: 12,
      formatter: (ad) => `${ad} %${deger[ad]}`
    },
    series: [{
      name: g.baslik,
      type: 'pie',
      radius: dar ? ['44%', '70%'] : ['48%', '74%'],
      center: ['50%', '45%'],
      avoidLabelOverlap: true,
      itemStyle: { borderColor: r.surface, borderWidth: 3, borderRadius: 6 },
      label: { show: !dar, color: r.text, fontWeight: 700, fontSize: 13, formatter: ({ value }) => `%${value}` },
      labelLine: { show: !dar, lineStyle: { color: r.border } },
      emphasis: { scaleSize: 6 },
      data: g.etiketler.map((e, i) => ({ name: e, value: g.seriler[0].veri[i] }))
    }]
  };
}

/** Grafiğin altına ekran okuyucu/klavye dostu veri tablosu. */
function tabloHtml(anahtar, g) {
  const birim = anahtar === 'aylikCiro' ? tlFmt : (n) => (g.seriler[0].ad.includes('%') ? `%${n}` : sayiFmt(n));
  return `
    <details class="grafik-tablo">
      <summary>Verileri tablo olarak göster</summary>
      <div class="tablo-kutu" tabindex="0" role="region" aria-label="${esc(g.baslik)} veri tablosu">
        <table class="bilgi-tablo">
          <caption class="sr-only">${esc(g.baslik)}</caption>
          <thead><tr><th scope="col">${anahtar === 'aylikCiro' ? 'Ay' : anahtar === 'yillikSiparis' ? 'Yıl' : 'Kalem'}</th>${g.seriler.map((s) => `<th scope="col">${esc(s.ad)}</th>`).join('')}</tr></thead>
          <tbody>${g.etiketler.map((e, i) => `<tr><th scope="row">${esc(e)}</th>${g.seriler.map((s) => `<td>${birim(s.veri[i])}</td>`).join('')}</tr>`).join('')}</tbody>
        </table>
      </div>
    </details>`;
}

/** Grafiğin kısa metin özeti (aria-label) — en yüksek değeri söyler. */
function ozet(g) {
  const v = g.seriler[0].veri;
  const i = v.indexOf(Math.max(...v));
  return `${g.baslik}. ${g.aciklama} En yüksek: ${g.etiketler[i]}. Ayrıntılar için altındaki veri tablosunu açın.`;
}

export async function initGrafikler(kaplar) {
  const liste = [...kaplar].filter((k) => !k.dataset.bound && veri.grafikler[k.dataset.grafik]);
  if (!liste.length) {return;}

  // Başlık, açıklama, tuval ve tablo iskeleti (ECharts yüklenmeden görünür)
  liste.forEach((kap) => {
    kap.dataset.bound = '1';
    const anahtar = kap.dataset.grafik;
    const g = veri.grafikler[anahtar];
    kap.innerHTML = `
      <figcaption class="grafik__baslik">
        <h3>${esc(g.baslik)}</h3>
        <p>${esc(g.aciklama)}</p>
      </figcaption>
      <div class="grafik__tuval" role="img" aria-label="${esc(ozet(g))}"></div>
      ${tabloHtml(anahtar, g)}`;
  });

  // Şablondaki gibi modüler içe aktarım: tüm ECharts paketi yerine gerekenler.
  const [echarts, { BarChart, LineChart, PieChart }, { GridComponent, TooltipComponent, LegendComponent, MarkPointComponent }, { CanvasRenderer }] =
    await Promise.all([
      import('echarts/core'),
      import('echarts/charts'),
      import('echarts/components'),
      import('echarts/renderers')
    ]);
  echarts.use([BarChart, LineChart, PieChart, GridComponent, TooltipComponent, LegendComponent, MarkPointComponent, CanvasRenderer]);

  const kurulu = [];
  const DAR = 480; // px — altında halka grafik etiketleri gizlenir
  const darMi = (kap) => kap.querySelector('.grafik__tuval').clientWidth < DAR;
  const ciz = () => {
    const r = renkler();
    kurulu.forEach((k) => k.inst.dispose());
    kurulu.length = 0;
    liste.forEach((kap) => {
      const g = veri.grafikler[kap.dataset.grafik];
      const dar = darMi(kap);
      const inst = echarts.init(kap.querySelector('.grafik__tuval'), null, { renderer: 'canvas' });
      inst.setOption(SECENEKLER[kap.dataset.grafik](r, g, echarts, dar));
      kurulu.push({ inst, kap, dar });
    });
  };
  ciz();

  // Ekran boyutu değişince yeniden boyutla; dar/geniş eşiği aşılırsa yeniden çiz
  let zm;
  window.addEventListener('resize', () => {
    clearTimeout(zm);
    zm = setTimeout(() => {
      if (kurulu.some((k) => darMi(k.kap) !== k.dar)) {ciz();}
      else {kurulu.forEach((k) => k.inst.resize());}
    }, 120);
  });
  // Açık/koyu tema değişince yeni renklerle yeniden çiz
  new MutationObserver((m) => {
    if (m.some((x) => x.attributeName === 'data-theme')) {ciz();}
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
}
