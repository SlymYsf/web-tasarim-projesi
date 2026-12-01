// ─────────────────────────────────────────────────────────────────────────────
//  MESAJLAR & TALEPLER MODÜLÜ (admin/mesajlar.html)
//
//  Vitrindeki şikayet/öneri formundan gelen talepler, şablonun gelen kutusu
//  düzeninde (inbox-layout: klasörler · liste · okuma alanı) gösterilir.
//  • Klasörler: durum (Açık / Yanıtlandı / Kapandı / Tümü) + tür filtresi.
//  • Okuma alanı: mesaj, yazışma geçmişi, ilgili sipariş ve müşteri kartı,
//    yanıt hedefi (site-config → musteriIliskileri.yanitSuresi, iş günü),
//    temsilciye gelen e-postanın formla AYNI biçimdeki hâli (talep-eposta.js).
//  • Yanıt: hazır yanıt şablonları, "talebi kapat" seçeneği, mailto: ile
//    gerçek gönderim. Yanıtlar sayfada canlı uygulanır, kaydedilmez.
//
//  Doğrudan bağlantı: mesajlar.html#EA-20261130-3381 · ön filtre: ?durum=acik
// ─────────────────────────────────────────────────────────────────────────────

import { showToast } from '../../../v4/toast.js';
import ist from '../../../data/istatistikler.json';
import { SITE } from '../site-config.js';
import { PANEL } from '../admin-config.js';
import { talepEpostasi } from '../talep-eposta.js';
import {
  talepler, siparisler, BUGUN, TALEP_TURU, TALEP_TUR_SINIF, TALEP_DURUMLARI, esc, kisaltma,
  sadelestir, tarihSaat, durumRozeti, talepTurRozeti, talepDurumRozeti, statKart, musteriBul
} from './veri.js';
import { hataGoster, hataTemizle, simdi } from './ortak.js';

const YANIT_IS_GUNU = parseInt(SITE.musteriIliskileri.yanitSuresi, 10) || 1;
const TEK_PANEL = window.matchMedia('(max-width: 900px)');

const liste = talepler.map((t) => ({ ...t, yanitlar: [...(t.yanitlar || [])] }));
const bul = (no) => liste.find((t) => t.no === no);
const okunmadi = new Set(liste.filter((t) => t.durum === 'acik').map((t) => t.no));

const durum = { klasor: 'acik', tur: '', ara: '' };
let gorunen = [];
let seciliNo = '';

const bir = (sec, kok = document) => kok.querySelector(sec);
const ilkAd = (ad) => ad.split(' ')[0];
const gunAdi = (d) => new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' }).format(d);
const kisaZaman = (iso) => (iso.startsWith(BUGUN)
  ? iso.slice(11, 16)
  : new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short' }).format(new Date(iso)));

// ── Yanıt hedefi (iş günü; hafta sonu sayılmaz) ─────────────────────────────
const haftaSonu = (d) => d.getDay() === 0 || d.getDay() === 6;
function hedefTarih(t) {
  const d = new Date(t.tarih.slice(0, 10));
  while (haftaSonu(d)) {d.setDate(d.getDate() + 1);} // hafta sonu gelen talep pazartesi başlar
  for (let i = 0; i < YANIT_IS_GUNU; i++) {
    d.setDate(d.getDate() + 1);
    while (haftaSonu(d)) {d.setDate(d.getDate() + 1);}
  }
  return d;
}
function hedefDurumu(t) {
  if (t.durum !== 'acik') {return null;}
  const h = hedefTarih(t);
  const bugun = new Date(BUGUN);
  if (h < bugun) {return { sinif: 'status-red', metin: 'Yanıt süresi aşıldı', uzun: `hedef ${gunAdi(h)} idi` };}
  if (h.getTime() === bugun.getTime()) {return { sinif: 'status-yellow', metin: 'Bugün yanıtlanmalı', uzun: `hedef bugün (${gunAdi(h)})` };}
  return { sinif: 'status-blue', metin: `Son gün ${new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short' }).format(h)}`, uzun: `hedef ${gunAdi(h)}` };
}
function ilkYanitSuresi(t) {
  const ilk = t.yanitlar.find((y) => y.kim !== t.ad);
  if (!ilk) {return '';}
  const dk = Math.round((new Date(ilk.zaman) - new Date(t.tarih)) / 60000);
  const sa = Math.floor(dk / 60);
  return sa >= 24 ? `${Math.floor(sa / 24)} gün ${sa % 24} sa` : `${sa} sa ${dk % 60} dk`;
}

// ── Hazır yanıtlar ({ad}, {siparis}, {kargo} yer tutucularıyla) ─────────────
const HAZIR_YANITLAR = [
  { ad: 'Teşekkür (öneri)', metin: 'Merhaba {ad}, öneriniz için çok teşekkür ederiz! Ekibimizle değerlendirip sonucu size bu adresten bildireceğiz.' },
  { ad: 'Kargo bilgisi', metin: 'Merhaba {ad}, {siparis} numaralı siparişinizin son durumu: {kargo}. Başka bir sorunuz olursa bu e-postayı yanıtlamanız yeterli.' },
  { ad: 'Hasarlı ürün', metin: 'Merhaba {ad}, yaşadığınız sorun için çok özür dileriz. Ürünün yenisini kargo ücreti bizden olacak şekilde hemen hazırlıyoruz; hasarlı ürünü geri göndermenize gerek yok. Kargo bilgisini ayrıca ileteceğiz.' },
  { ad: 'Kişiye özel istek', metin: 'Merhaba {ad}, isteğinizi {siparis} numaralı siparişinizin notuna ekledik; ürününüz bu şekilde hazırlanacak ve fiyatta bir değişiklik olmayacak.' }
];
function hazirYanitDoldur(sablon, t) {
  const s = siparisler.find((x) => x.no === t.siparis);
  const kargo = !s ? 'sipariş bulunamadı'
    : s.gonderi ? `${s.gonderi.firma} ile yolda, takip numarası ${s.gonderi.takip}`
      : s.durum === 'yeni' ? 'siparişiniz alındı, hazırlanmayı bekliyor'
        : 'hazırlanıyor, 16:00\'ya kadar kargoya verilecek';
  return sablon
    .replace(/\{ad\}/g, ilkAd(t.ad))
    .replace(/\{siparis\}/g, t.siparis || '(sipariş no yok)')
    .replace(/\{kargo\}/g, kargo);
}

// ── Filtre ──────────────────────────────────────────────────────────────────
function filtrele() {
  const q = sadelestir(durum.ara.trim());
  return liste
    .filter((t) =>
      (durum.klasor === 'tumu' || t.durum === durum.klasor) &&
      (!durum.tur || t.tur === durum.tur) &&
      (!q || sadelestir([t.no, t.ad, t.eposta, t.baslik, t.icerik, t.siparis].join(' ')).includes(q)))
    .sort((a, b) => b.tarih.localeCompare(a.tarih));
}

// ── Çizim ───────────────────────────────────────────────────────────────────
function ozetCiz() {
  const acik = liste.filter((t) => t.durum === 'acik');
  const bugunHedef = acik.filter((t) => hedefDurumu(t)?.sinif !== 'status-blue').length;
  const kasim = liste.filter((t) => t.tarih.startsWith('2026-11'));
  const say = (tur) => kasim.filter((t) => t.tur === tur).length;
  const ortYanit = ist.gruplar.flatMap((g) => g.sayaclar).find((s) => s.etiket === 'Ort. yanıt süresi');
  bir('[data-talep-ozet]').innerHTML = [
    statKart({ etiket: 'Açık talep', deger: acik.length, alt: `${acik.filter((t) => t.tur === 'sikayet').length} şikayet · ${okunmadi.size} okunmamış`, ikonAd: 'mesaj', renk: 'red' }),
    statKart({ etiket: 'Yanıt hedefi', deger: SITE.musteriIliskileri.yanitSuresi, alt: bugunHedef ? `${bugunHedef} talep bugün yanıtlanmalı` : 'gecikmiş talep yok', ikonAd: 'acik', renk: 'yellow' }),
    statKart({ etiket: 'Ort. yanıt süresi', deger: `${ortYanit ? ortYanit.deger.toLocaleString('tr-TR') : '—'} saat`, alt: 'tüm talepler · "Rakamlarla" ile aynı', ikonAd: 'kargo', renk: 'green' }),
    statKart({ etiket: 'Kasım\'da gelen', deger: kasim.length, alt: `${say('sikayet')} şikayet · ${say('oneri')} öneri · ${say('soru')} soru`, ikonAd: 'siparis', renk: 'purple' })
  ].join('');

  // Kenar menüdeki "Mesajlar & talepler" rozeti = açık talep sayısı
  const rozet = document.querySelector('.sidebar a[href="mesajlar.html"] .badge');
  if (rozet) {
    rozet.textContent = String(acik.length);
    rozet.hidden = acik.length === 0;
  }
}

const IKON = {
  acik: '<path d="M2 4h12v8H2z"/><path d="M2 4l6 5 6-5"/>',
  yanitlandi: '<path d="M6 4L2 8l4 4"/><path d="M2 8h8a4 4 0 014 4"/>',
  kapali: '<path d="M3 8.5l3 3 7-7"/>',
  tumu: '<path d="M2 4h12M2 8h12M2 12h12"/>'
};
function klasorleriCiz() {
  const klasor = [['acik', 'Açık'], ['yanitlandi', 'Yanıtlandı'], ['kapali', 'Kapandı'], ['tumu', 'Tümü']];
  const say = (k) => (k === 'tumu' ? liste.length : liste.filter((t) => t.durum === k).length);
  bir('[data-talep-klasorler]').innerHTML = `
    <div class="inbox-sidebar-label" id="talep-klasor-baslik">Durum</div>
    <ul class="talep-klasorler" aria-labelledby="talep-klasor-baslik">${klasor.map(([k, ad]) => `
      <li><button type="button" class="inbox-folder${durum.klasor === k ? ' active' : ''}" data-klasor="${k}" aria-pressed="${durum.klasor === k}">
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">${IKON[k]}</svg>
        ${ad}<span class="count">${say(k)}</span></button></li>`).join('')}
    </ul>
    <div class="inbox-sidebar-label" id="talep-tur-baslik">Tür</div>
    <ul class="talep-klasorler" aria-labelledby="talep-tur-baslik">${Object.entries(TALEP_TURU).map(([k, ad]) => `
      <li><button type="button" class="inbox-folder${durum.tur === k ? ' active' : ''}" data-tur="${k}" aria-pressed="${durum.tur === k}">
        <span class="inbox-label-dot talep-nokta ${TALEP_TUR_SINIF[k]}" aria-hidden="true"></span>
        ${ad}<span class="count">${liste.filter((t) => t.tur === k).length}</span></button></li>`).join('')}
    </ul>`;
}

function listeCiz() {
  gorunen = filtrele();
  const kutu = bir('[data-talep-liste]');
  kutu.innerHTML = gorunen.length
    ? gorunen.map((t) => {
      const h = hedefDurumu(t);
      const yeni = okunmadi.has(t.no);
      return `
      <li><button type="button" class="inbox-item talep-oge${yeni ? ' unread' : ''}${t.no === seciliNo ? ' selected' : ''}" data-talep-ac="${esc(t.no)}"${t.no === seciliNo ? ' aria-current="true"' : ''}>
        <span class="cell-avatar talep-oge__av" aria-hidden="true">${esc(kisaltma(t.ad))}</span>
        <span class="inbox-item-body">
          <span class="sender">${esc(t.ad)}${yeni ? '<span class="sr-only"> (okunmamış)</span>' : ''}</span>
          <span class="subject">${esc(t.baslik)}</span>
          <span class="preview">${esc(t.icerik.split('\n')[0])}</span>
          <span class="talep-oge__rozetler">${talepTurRozeti(t.tur)}${h ? `<span class="status ${h.sinif}">${esc(h.metin)}</span>` : ''}</span>
        </span>
        <span class="meta">${esc(kisaZaman(t.tarih))}</span>
      </button></li>`;
    }).join('')
    : `<li class="empty-state"><div class="empty-state-title">Bu klasörde talep yok</div>
        <div class="empty-state-text">${durum.ara || durum.tur ? 'Aramayı ya da tür filtresini temizlemeyi deneyin.' : 'Yeni talepler vitrindeki iletişim formundan gelir.'}</div></li>`;
  bir('[data-talep-sayi]').textContent = `${gorunen.length} talep listeleniyor`;
}

function okuyucuCiz() {
  const kutu = bir('[data-talep-okuyucu]');
  const t = bul(seciliNo);
  if (!t) {
    kutu.innerHTML = `
      <div class="empty-state inbox-reader-empty">
        <div class="empty-state-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 6h18v12H3z"/><path d="M3 6l9 7 9-7"/></svg></div>
        <div class="empty-state-title">Bir talep seçin</div>
        <div class="empty-state-text">Listedeki bir talebe tıklayınca mesaj, yazışma ve yanıt alanı burada açılır.</div>
      </div>`;
    return;
  }
  const h = hedefDurumu(t);
  const sip = siparisler.find((s) => s.no === t.siparis);
  const musteri = musteriBul(t.ad);
  const e = talepEpostasi({ ...t, tarih: new Date(t.tarih) });
  const konu = encodeURIComponent(`Re: ${e.konu}`);
  const sure = ilkYanitSuresi(t);

  kutu.innerHTML = `
    <div class="inbox-reader-toolbar">
      <button type="button" class="btn btn-outline btn-sm talep-geri" data-talep-geri>← Listeye dön</button>
      <a class="btn btn-outline btn-sm" href="mailto:${esc(t.eposta)}?subject=${konu}" data-talep-mailto>E-posta ile yanıtla</a>
      <div class="inbox-reader-spacer"></div>
      ${t.durum === 'kapali'
    ? '<button type="button" class="btn btn-outline btn-sm" data-talep-durum="acik">Yeniden aç</button>'
    : '<button type="button" class="btn btn-outline btn-sm" data-talep-durum="kapali">Talebi kapat</button>'}
    </div>
    <div class="inbox-reader-content">
      <h2 class="inbox-reader-subject" id="talep-baslik" tabindex="-1">${esc(t.baslik)}</h2>
      <div class="talep-rozetler">${talepTurRozeti(t.tur)} ${talepDurumRozeti(t.durum)} ${h ? `<span class="status ${h.sinif}" title="${esc(h.uzun)}">${esc(h.metin)}</span>` : ''}</div>
      <div class="inbox-reader-meta">
        <div class="inbox-reader-avatar cell-avatar" aria-hidden="true">${esc(kisaltma(t.ad))}</div>
        <div class="inbox-reader-meta-text">
          <div><strong>${esc(t.ad)}</strong> <span class="inbox-reader-email">&lt;${esc(t.eposta)}&gt;</span></div>
          <div class="inbox-reader-to">Kime: ${esc(SITE.musteriIliskileri.unvan)}</div>
        </div>
        <div class="inbox-reader-time">${esc(tarihSaat(t.tarih))}</div>
      </div>

      <div class="talep-bilgi">
        <div class="order-info-row"><span class="label">Talep no</span><span class="value cell-mono">${esc(t.no)}</span></div>
        <div class="order-info-row"><span class="label">İlgili sipariş</span>${sip
    ? `<span class="value"><a href="siparisler.html#${encodeURIComponent(sip.no)}">${esc(sip.no)}</a> ${durumRozeti(sip.durum)}</span>`
    : '<span class="value">—</span>'}</div>
        <div class="order-info-row"><span class="label">Müşteri</span>${musteri
    ? `<span class="value"><a href="musteriler.html#${encodeURIComponent(musteri.id)}">Müşteri kartı</a></span>`
    : '<span class="value">kayıtlı müşteri değil</span>'}</div>
        <div class="order-info-row"><span class="label">Telefon</span><span class="value">${esc(t.telefon || '—')}</span></div>
        <div class="order-info-row"><span class="label">Yanıt hedefi</span><span class="value">${h ? esc(h.uzun) : sure ? `ilk yanıt ${esc(sure)} içinde verildi` : '—'}</span></div>
      </div>

      <div class="inbox-reader-body talep-mesaj">${esc(t.icerik)}</div>

      ${t.yanitlar.length ? `
      <section class="talep-yazisma" aria-labelledby="talep-yazisma-baslik">
        <h3 class="siparis-blok__baslik" id="talep-yazisma-baslik">Yazışma (${t.yanitlar.length})</h3>
        <ol class="talep-yazisma__liste">${t.yanitlar.map((y) => {
    const musteriden = y.kim === t.ad;
    return `<li class="talep-baloncuk${musteriden ? ' talep-baloncuk--musteri' : ''}">
            <div class="talep-baloncuk__ust"><strong>${esc(y.kim)}</strong>${musteriden ? '' : ' <span class="tablo-alt">· mağaza</span>'}<span class="tablo-alt">${esc(tarihSaat(y.zaman))}</span></div>
            <p>${esc(y.metin)}</p></li>`;
  }).join('')}</ol>
      </section>` : ''}

      ${t.durum !== 'kapali' ? `
      <form class="siparis-form talep-yanit" data-talep-yanit novalidate data-demo-submit="false" aria-labelledby="talep-yanit-baslik">
        <h3 class="siparis-blok__baslik" id="talep-yanit-baslik">Yanıt yaz</h3>
        <div class="form-group">
          <label class="form-label" for="talep-hazir">Hazır yanıt</label>
          <select class="form-control" id="talep-hazir" data-hazir-yanit>
            <option value="">— Şablon seçin (isteğe bağlı) —</option>
            ${HAZIR_YANITLAR.map((y, i) => `<option value="${i}">${esc(y.ad)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label" for="talep-metin">Yanıt</label>
          <textarea class="form-control" id="talep-metin" name="metin" rows="5" maxlength="1500" placeholder="Merhaba ${esc(ilkAd(t.ad))}, …"></textarea>
        </div>
        <label class="form-check"><input type="checkbox" name="kapat"> <span>Yanıttan sonra talebi kapat</span></label>
        <div class="siparis-dugmeler">
          <button type="submit" class="btn btn-primary">Yanıtı kaydet</button>
          <button type="button" class="btn btn-outline" data-mailto-gonder>E-posta programında aç</button>
        </div>
      </form>` : '<p class="tablo-alt talep-kapali-not">Bu talep kapatıldı. Yeni bir yanıt yazmak için "Yeniden aç"ı kullanın.</p>'}

      <details class="talep-eposta">
        <summary>Temsilciye gelen e-posta (iletişim formunun ürettiği)</summary>
        <dl class="talep-eposta__ust">
          <div><dt>Kime</dt><dd>${esc(SITE.musteriIliskileri.unvan)} &lt;${esc(e.kime)}&gt;</dd></div>
          <div><dt>Yanıt adresi</dt><dd>${esc(e.yanit)}</dd></div>
          <div><dt>Konu</dt><dd>${esc(e.konu)}</dd></div>
        </dl>
        <pre class="talep-eposta__govde">${esc(e.govde)}</pre>
      </details>
    </div>`;
}

function hepsiniCiz() {
  ozetCiz();
  klasorleriCiz();
  listeCiz();
  okuyucuCiz();
}

// ── Seçim ───────────────────────────────────────────────────────────────────
const kok = () => bir('[data-talep-kok]');
function sec(no, { odak = true } = {}) {
  const t = bul(no);
  if (!t) {return;}
  seciliNo = no;
  okunmadi.delete(no);
  // Seçilen talep bu klasörde yoksa "Tümü"ne geç
  if (!filtrele().some((x) => x.no === no)) {
    Object.assign(durum, { klasor: 'tumu', tur: '', ara: '' });
    bir('[data-talep-ara]').value = '';
  }
  hepsiniCiz();
  kok().classList.add('reader-open');
  window.history.replaceState(null, '', `#${no}`);
  bir('[data-talep-okuyucu] .inbox-reader-content').scrollTop = 0;
  // Liste yeniden çizildi: odak kaybolmasın (tek panelde okuma alanına, aksi hâlde seçili öğeye)
  if (odak) {(TEK_PANEL.matches ? bir('#talep-baslik') : bir(`[data-talep-ac="${no}"]`))?.focus();}
}
function listeyeDon() {
  const no = seciliNo;
  kok().classList.remove('reader-open');
  bir(`[data-talep-ac="${no}"]`)?.focus();
}

function durumDegistir(t, yeni, bildirim) {
  t.durum = yeni;
  ozetCiz();
  klasorleriCiz();
  listeCiz();
  okuyucuCiz();
  showToast(bildirim, { variant: 'success' });
  bir('#talep-baslik')?.focus();
}

// ── Başlat ──────────────────────────────────────────────────────────────────
export function initMesajlar() {
  const p = new URLSearchParams(window.location.search);
  if (p.get('durum') in TALEP_DURUMLARI || p.get('durum') === 'tumu') {durum.klasor = p.get('durum');}
  hepsiniCiz();

  bir('[data-talep-klasorler]').addEventListener('click', (e) => {
    const k = e.target.closest('[data-klasor]');
    const tr = e.target.closest('[data-tur]');
    if (k) {durum.klasor = k.dataset.klasor;}
    if (tr) {durum.tur = durum.tur === tr.dataset.tur ? '' : tr.dataset.tur;}
    if (!k && !tr) {return;}
    klasorleriCiz();
    listeCiz();
    bir(k ? `[data-klasor="${durum.klasor}"]` : `[data-tur="${tr.dataset.tur}"]`)?.focus();
  });
  const ara = bir('[data-talep-ara]');
  ara.addEventListener('input', () => {
    durum.ara = ara.value;
    listeCiz();
  });
  bir('[data-talep-liste]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-talep-ac]');
    if (b) {sec(b.dataset.talepAc);}
  });

  const okuyucu = bir('[data-talep-okuyucu]');
  okuyucu.addEventListener('click', (e) => {
    const t = bul(seciliNo);
    if (!t) {return;}
    if (e.target.closest('[data-talep-geri]')) {listeyeDon();}
    const d = e.target.closest('[data-talep-durum]');
    if (d) {durumDegistir(t, d.dataset.talepDurum, d.dataset.talepDurum === 'kapali' ? `${t.no} kapatıldı` : `${t.no} yeniden açıldı`);}
    if (e.target.closest('[data-mailto-gonder]')) {
      const metin = bir('#talep-metin').value.trim();
      const eKonu = talepEpostasi({ ...t, tarih: new Date(t.tarih) }).konu;
      window.location.href = `mailto:${t.eposta}?subject=${encodeURIComponent(`Re: ${eKonu}`)}&body=${encodeURIComponent(metin)}`;
    }
  });
  okuyucu.addEventListener('change', (e) => {
    if (!e.target.matches('[data-hazir-yanit]') || e.target.value === '') {return;}
    const alan = bir('#talep-metin');
    alan.value = hazirYanitDoldur(HAZIR_YANITLAR[Number(e.target.value)].metin, bul(seciliNo));
    hataTemizle(alan);
    alan.focus();
  });
  okuyucu.addEventListener('submit', (e) => {
    e.preventDefault();
    const t = bul(seciliNo);
    const f = e.target;
    if (!t || !f.matches('[data-talep-yanit]')) {return;}
    const alan = f.elements.metin;
    const metin = alan.value.trim();
    if (metin.length < 10) {
      hataGoster(alan, 'Yanıt en az 10 karakter olmalı.');
      return;
    }
    t.yanitlar.push({ kim: PANEL.kullanici.ad, zaman: simdi(), metin });
    const kapat = f.elements.kapat.checked;
    durumDegistir(t, kapat ? 'kapali' : 'yanitlandi', kapat ? 'Yanıt kaydedildi, talep kapatıldı' : 'Yanıt kaydedildi');
  });

  // Doğrudan bağlantı: #EA-20261130-3381
  const hashAc = () => {
    const no = decodeURIComponent(window.location.hash.slice(1));
    if (no && bul(no) && no !== seciliNo) {sec(no, { odak: false });}
  };
  window.addEventListener('hashchange', hashAc);
  hashAc();
}
