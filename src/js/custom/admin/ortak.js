// ─────────────────────────────────────────────────────────────────────────────
//  PANEL MODÜLLERİNİN ORTAK PARÇALARI (siparişler, müşteriler, …)
//
//  • cekmeceKur  — şablonun .drawer bileşenini erişilebilir diyalog yapar:
//                  arka plan inert, Esc / perde / kapat düğmesi, odak iadesi.
//  • hataGoster / hataTemizle — form alanına Türkçe hata (aria-invalid +
//                  aria-describedby), şablonun .is-invalid / .form-error sınıfları.
//  • notlarHtml  — şablonun .activity-list biçiminde ekip notları.
//  • csvIndir    — Excel'in Türkçe açtığı CSV (; ayraç, UTF-8 BOM).
// ─────────────────────────────────────────────────────────────────────────────

import { showToast } from '../../../v4/toast.js';
import { PANEL } from '../admin-config.js';
import { BUGUN, esc, tarihSaat } from './veri.js';

/** Göstermelik "bugün" + gerçek saat → ISO (ör. 2026-11-30T14:05). */
export function simdi() {
  const d = new Date();
  const iki = (n) => String(n).padStart(2, '0');
  return `${BUGUN}T${iki(d.getHours())}:${iki(d.getMinutes())}`;
}

/**
 * @param {{ cekmece: HTMLElement, perde: HTMLElement, kapatSecici: string,
 *           yedekOdak?: () => Element|null, onKapat?: () => void }} ayar
 */
export function cekmeceKur({ cekmece, perde, kapatSecici, yedekOdak, onKapat }) {
  let acik = false;
  let tetikleyen = null;
  const arkaPlan = () => [...document.body.children].filter((el) => el !== cekmece && el !== perde && !el.matches('.toast-host, script'));

  function ac(tetik) {
    if (!acik) {tetikleyen = tetik || document.activeElement;}
    acik = true;
    cekmece.hidden = false;
    cekmece.getBoundingClientRect(); // geçiş animasyonu için
    cekmece.classList.add('open');
    perde.classList.add('open');
    arkaPlan().forEach((el) => { el.inert = true; });
    document.documentElement.classList.add('cekmece-acik');
    cekmece.querySelector(kapatSecici)?.focus();
  }

  function kapat() {
    if (!acik) {return;}
    acik = false;
    cekmece.classList.remove('open');
    perde.classList.remove('open');
    arkaPlan().forEach((el) => { el.inert = false; });
    document.documentElement.classList.remove('cekmece-acik');
    setTimeout(() => { if (!acik) {cekmece.hidden = true;} }, 260);
    const hedef = tetikleyen?.isConnected ? tetikleyen : yedekOdak?.();
    onKapat?.();
    hedef?.focus();
    tetikleyen = null;
  }

  cekmece.querySelectorAll(kapatSecici).forEach((b) => b.addEventListener('click', kapat));
  perde.addEventListener('click', kapat);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && acik) {kapat();}
  });

  return {
    ac,
    kapat,
    get acik() { return acik; },
    /** Kapanınca odağın gideceği öğeyi değiştirir (ör. arama kutusu). */
    odakHedefi(el) { tetikleyen = el; }
  };
}

export function hataGoster(alan, mesaj) {
  alan.setAttribute('aria-invalid', 'true');
  alan.classList.add('is-invalid');
  let h = alan.parentElement.querySelector('.form-error');
  if (!h) {
    h = document.createElement('div');
    h.className = 'form-error';
    h.id = `${alan.id}-hata`;
    alan.parentElement.appendChild(h);
    alan.setAttribute('aria-describedby', `${alan.getAttribute('aria-describedby') || ''} ${h.id}`.trim());
  }
  h.textContent = mesaj;
  alan.focus();
}

export function hataTemizle(alan) {
  alan.removeAttribute('aria-invalid');
  alan.classList.remove('is-invalid');
  alan.parentElement.querySelector('.form-error')?.remove();
}

/** notlar: [{ metin, zaman, kim? }] — kim yoksa panel kullanıcısı. */
export function notlarHtml(notlar) {
  if (!notlar.length) {return '<li class="activity-item tablo-alt">Henüz not yok.</li>';}
  return notlar.map((n) => {
    const kim = n.kim || PANEL.kullanici.ad;
    return `
    <li class="activity-item"><div class="activity-avatar cell-avatar" aria-hidden="true">${esc(kim.charAt(0).toLocaleUpperCase('tr'))}</div>
      <div><div class="activity-body"><strong>${esc(kim)}</strong> ${esc(n.metin)}</div><div class="activity-time">${esc(tarihSaat(n.zaman))}</div></div></li>`;
  }).join('');
}

/** Satır dizisini CSV olarak indirir. satirlar[0] başlık satırıdır. */
export function csvIndir(dosyaAdi, satirlar, bildirim) {
  const hucre = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const metin = String.fromCharCode(0xfeff) + satirlar.map((r) => r.map(hucre).join(';')).join('\r\n');
  const url = URL.createObjectURL(new Blob([metin], { type: 'text/csv;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: dosyaAdi });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  if (bildirim) {showToast(bildirim, { variant: 'success' });}
}

/** Para birimini CSV için ondalık virgülle yazar (Excel tr-TR). */
export const csvPara = (n) => Number(n || 0).toFixed(2).replace('.', ',');
