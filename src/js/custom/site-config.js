// ─────────────────────────────────────────────────────────────────────────────
//  VİTRİN AYARLARI — tek kaynak
//
//  Header, footer, menü ve iletişim bilgileri buradan okunur. Bir bilgiyi
//  değiştirmek için yalnızca bu dosyayı düzenlemek yeterlidir; tüm sayfalar
//  bir sonraki derlemede (veya dev sunucusunda anında) güncellenir.
//
//  Bu dosya hem derleme sırasında (Vite eklentisi, Node.js) hem de tarayıcıda
//  okunabilir; bu yüzden içinde DOM veya Node'a özgü kod YOKTUR.
// ─────────────────────────────────────────────────────────────────────────────

export const SITE = {
  // GEÇİCİ: Marka adı henüz belirlenmedi (proje notları, açık maddeler). Belirlenince
  // yalnızca bu iki satırı değiştirin.
  brand: 'Ev Atölyesi',
  brandShort: 'EA',

  // Renk paleti + font takımı. Değiştirmek için yalnızca bu satırı düzenleyin:
  //   'kiremit' → sıcak kiremit + krem zemin, başlıklar serif (Fraunces)
  //   'turuncu' → canlı turuncu + antrasit + mor vurgu, tamamen sans-serif
  palette: 'turuncu',

  tagline: 'Evde, elde, özenle üretilen ürünler',
  intro:
    'Ev Atölyesi; el yapımı, hediyelik ve ev-yaşam ürünlerini küçük partiler ' +
    'hâlinde üretip doğrudan kapınıza gönderen bir ev işletmesidir.',

  // GEÇİCİ: Kurgusal iletişim bilgileri. Gerçek/kurgusal kesin adres
  // belirlenince güncellenecek (Google Harita işareti de buna göre).
  contact: {
    address: 'Yenidoğan Mah. Atölye Sok. No: 12/3, 41040 İzmit / Kocaeli',
    phone: '+90 (262) 555 01 23',
    phoneHref: 'tel:+902625550123',
    email: 'merhaba@evatolyesi.example',
    hours: 'Hafta içi 09:00 – 18:00'
  },

  // İletişim sayfasındaki Google Harita. Embed adresi API anahtarı gerektirmez.
  // GEÇİCİ: Yukarıdaki adres kurgusal olduğu için haritada gerçek bir konut
  // işaretlenmesin diye İzmit merkezde herkese açık bir nokta kullanılıyor.
  // Kesin adres belirlenince `sorgu` değiştirilir (adres ya da "enlem,boylam").
  harita: {
    sorgu: 'İzmit Saat Kulesi, Kocaeli',
    zoom: 16
  },

  // İster: şikayet/öneri formu "müşteri ilişkileri temsilcisine e-posta ile"
  // gönderilir. Formun ürettiği e-postanın alıcısı burada tanımlıdır.
  musteriIliskileri: {
    unvan: 'Müşteri İlişkileri Temsilcisi',
    eposta: 'musteri@evatolyesi.example',
    yanitSuresi: '1 iş günü'
  },

  // GEÇİCİ: Gerçek hesap açılana kadar adresler örnek alan adına (example)
  // yönlenir; böylece başkasına ait gerçek bir hesaba bağlantı verilmez.
  social: [
    { key: 'instagram', label: 'Instagram', handle: '@evatolyesi', href: 'https://instagram.example/evatolyesi' },
    { key: 'facebook', label: 'Facebook', handle: '/evatolyesi', href: 'https://facebook.example/evatolyesi' },
    { key: 'x', label: 'X (Twitter)', handle: '@evatolyesi', href: 'https://x.example/evatolyesi' },
    { key: 'youtube', label: 'YouTube', handle: '@evatolyesi', href: 'https://youtube.example/@evatolyesi' }
  ],

  // İsterler: footer'da "web sitesi tasarımcısının bilgileri" bulunmalı.
  designer: {
    name: 'Süleyman Yusuf KILINÇ',
    studentNo: '241307029',
    school: 'Kocaeli Üniversitesi · Bilişim Sistemleri Mühendisliği',
    course: 'TBL303 Web Tasarımı · 2026–2027 Güz'
  }
};

// Her paletin Google Fonts adresi (ücretsiz). Eklenti, seçili paletin
// fontunu her sayfanın <head>'ine kendisi ekler; sayfalarda font satırı yoktur.
export const FONTS = {
  kiremit:
    'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500..700&family=Inter:wght@400;500;600;700&display=swap',
  turuncu:
    'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Inter:wght@400;500;600;700&display=swap'
};

// ─────────────────────────────────────────────────────────────────────────────
//  MENÜ
//
//  `href` değerleri vitrin/ klasörüne göredir. Eklenti her sayfa için doğru
//  göreli yolu (../ vb.) kendisi hesaplar; burada ../ yazılmaz.
//  `key`, sayfanın <body data-page="..."> değeriyle eşleşir ve menüde aktif
//  öğeyi işaretlemek ile breadcrumb üretmek için kullanılır.
// ─────────────────────────────────────────────────────────────────────────────

export const MENU = [
  { key: 'anasayfa', text: 'Ana Sayfa', href: 'index.html' },
  {
    key: 'urunlerimiz',
    text: 'Ürünlerimiz',
    href: 'urunlerimiz/index.html',
    children: [
      { key: 'el-yapimi', text: 'El Yapımı', href: 'urunlerimiz/el-yapimi.html', desc: 'Örgü, seramik, takı' },
      { key: 'hediyelik', text: 'Hediyelik', href: 'urunlerimiz/hediyelik.html', desc: 'Kişiye özel setler' },
      { key: 'ev-yasam', text: 'Ev & Yaşam', href: 'urunlerimiz/ev-yasam.html', desc: 'Mum, tekstil, dekor' }
    ]
  },
  {
    key: 'birimlerimiz',
    text: 'Birimlerimiz',
    href: 'birimlerimiz/index.html',
    children: [
      { key: 'satis-musteri-iliskileri', text: 'Satış & Müşteri İlişkileri', href: 'birimlerimiz/satis-musteri-iliskileri.html', desc: 'Sipariş ve destek' },
      { key: 'kargo-lojistik', text: 'Kargo & Lojistik', href: 'birimlerimiz/kargo-lojistik.html', desc: 'Paketleme ve gönderim' },
      { key: 'uretim-atolyesi', text: 'Üretim Atölyesi', href: 'birimlerimiz/uretim-atolyesi.html', desc: 'Tasarım ve üretim' }
    ]
  },
  { key: 'duyurular', text: 'Duyurular', href: 'duyurular.html' },
  { key: 'rakamlarla', text: 'Rakamlarla', href: 'rakamlarla.html' },
  { key: 'hakkimizda', text: 'Hakkımızda', href: 'hakkimizda.html' },
  { key: 'misyon-vizyon', text: 'Misyon-Vizyon', href: 'misyon-vizyon.html' },
  { key: 'iletisim', text: 'İletişim', href: 'iletisim.html' }
];

// Menüde yer almayan ama breadcrumb'da adı görünmesi gereken sayfalar.
export const EXTRA_PAGES = {
  'urun-detay': { text: 'Ürün Detayı', parent: 'urunlerimiz' }
};
