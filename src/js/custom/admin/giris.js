// ─────────────────────────────────────────────────────────────────────────────
//  GİRİŞ SAYFASI (admin/giris.html) — GÖSTERMELİK
//  Demo hesapla eşleşirse oturum açılır ve istenen panel sayfasına dönülür.
// ─────────────────────────────────────────────────────────────────────────────

import { PANEL } from '../admin-config.js';
import { oturum, girisYap, donusAdresi } from './oturum.js';

export function initGiris(form) {
  if (!form || form.dataset.bound) {return;}
  form.dataset.bound = '1';

  // Zaten giriş yapılmışsa doğrudan panele
  if (oturum()) {
    window.location.replace(donusAdresi());
    return;
  }

  const hata = document.querySelector('[data-giris-hata]');
  const mesaj = document.querySelector('[data-giris-mesaj]');
  const kullanici = form.elements.kullanici;
  const sifre = form.elements.sifre;
  const params = new URLSearchParams(window.location.search);

  // Demo bilgileri tek kaynaktan
  document.querySelector('[data-demo-kullanici]').textContent = PANEL.demoHesap.kullanici;
  document.querySelector('[data-demo-sifre]').textContent = PANEL.demoHesap.sifre;

  if (params.has('cikis')) {
    mesaj.textContent = 'Çıkış yaptınız. Tekrar görüşmek üzere!';
    mesaj.hidden = false;
  } else if (params.has('donus')) {
    mesaj.textContent = 'Bu sayfayı görmek için önce giriş yapın.';
    mesaj.hidden = false;
  }

  const hataGoster = (metin, odak) => {
    hata.innerHTML = `<strong>${metin}</strong>`;
    hata.hidden = false;
    [kullanici, sifre].forEach((el) => {
      el.setAttribute('aria-describedby', 'giris-hata');
    });
    hata.id = 'giris-hata';
    (odak || hata).focus();
  };

  // Şifreyi göster / gizle
  const goster = form.querySelector('[data-sifre-goster]');
  goster.addEventListener('click', () => {
    const acik = sifre.type === 'password';
    sifre.type = acik ? 'text' : 'password';
    goster.textContent = acik ? 'Gizle' : 'Göster';
    goster.setAttribute('aria-pressed', String(acik));
    goster.setAttribute('aria-label', acik ? 'Şifreyi gizle' : 'Şifreyi göster');
    sifre.focus();
  });

  // Demo bilgilerini doldur
  document.querySelector('[data-demo-doldur]').addEventListener('click', () => {
    kullanici.value = PANEL.demoHesap.kullanici;
    sifre.value = PANEL.demoHesap.sifre;
    hata.hidden = true;
    form.querySelector('[type="submit"]').focus();
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!kullanici.value.trim() || !sifre.value) {
      hataGoster('Kullanıcı adı ve şifre zorunludur.', !kullanici.value.trim() ? kullanici : sifre);
      return;
    }
    if (!girisYap(kullanici.value, sifre.value, form.elements.hatirla.checked)) {
      sifre.value = '';
      hataGoster('Kullanıcı adı veya şifre hatalı. Demo hesap bilgileri aşağıda.', sifre);
      return;
    }
    window.location.href = donusAdresi();
  });

  kullanici.focus();
}
