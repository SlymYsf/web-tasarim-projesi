// ─────────────────────────────────────────────────────────────────────────────
//  SATICI PANELİ (CRM) AYARLARI — tek kaynak
//
//  Kenar menü, üst bar ve sayfa yolu (breadcrumb) buradan üretilir.
//  Menü yapısı şablonun NAV biçimiyle birebir aynıdır:
//    düz öğe   → { key, href, text, icon, badge? }
//    alt menülü → { text, icon, children: [{ key, href, text }] }
//  `icon` adları şablonun ikon setinden gelir (src/v4/shell-render.js → ICONS).
//  `key`, sayfanın <body data-page="…"> değeriyle eşleşir.
//  `href` değerleri admin/ klasörüne göredir.
// ─────────────────────────────────────────────────────────────────────────────

export const PANEL = {
  ad: 'Satıcı Paneli',
  kullanici: { ad: 'Süleyman', rol: 'Mağaza sahibi', bas: 'S' },
  vitrinHref: '../vitrin/index.html',

  // GÖSTERMELİK GİRİŞ: Sunucu olmadığı için (ister gereği) gerçek bir kimlik
  // doğrulama yoktur. Bu bilgiler giriş sayfasında AÇIKÇA gösterilir; amaç
  // panelin bir "kapısı" olduğu akışı sunmaktır, güvenlik sağlamak değil.
  // Bilgiler bilerek frontend'de (bu dosyada) tutulur. Kullanıcı adı büyük/
  // küçük harfe ve Türkçe karaktere duyarsızdır ("SÜLEYMAN", "suleyman" da
  // kabul edilir).
  demoHesap: { kullanici: 'Süleyman', sifre: '1234' },
  // Oturum bilgisinin tutulduğu çerezin adı (bkz. admin/oturum.js). Çerez
  // tüm sekmelerde ortaktır; panelden vitrine hangi yoldan geçilirse geçilsin
  // oturum görünür.
  oturumAnahtari: 'ea-panel-oturum'
};

export const ADMIN_NAV = [
  {
    label: 'Genel',
    items: [
      { key: 'panel', href: 'index.html', text: 'Gösterge paneli', icon: 'dashboard' }
    ]
  },
  {
    label: 'Satış',
    items: [
      { key: 'siparisler', href: 'siparisler.html', text: 'Siparişler', icon: 'cart', badge: { text: '7', cls: 'badge-red' } },
      { key: 'musteriler', href: 'musteriler.html', text: 'Müşteriler', icon: 'users' },
      { key: 'kargo', href: 'kargo.html', text: 'Kargo & gönderi', icon: 'map' },
      { key: 'iade', href: 'iade.html', text: 'İade & değişim', icon: 'receipt' },
      { key: 'mesajlar', href: 'mesajlar.html', text: 'Mesajlar & talepler', icon: 'mail', badge: { text: '3', cls: 'badge-red' } }
    ]
  },
  {
    label: 'Katalog',
    items: [
      {
        text: 'Ürünler', icon: 'shop',
        children: [
          { key: 'urunler', href: 'urunler.html', text: 'Ürün & stok listesi' },
          { key: 'urun-form', href: 'urun-form.html', text: 'Ürün ekle / düzenle' }
        ]
      },
      { key: 'kampanyalar', href: 'kampanyalar.html', text: 'Kampanya & kupon', icon: 'tag' }
    ]
  },
  {
    label: 'Vitrin içeriği',
    items: [
      {
        text: 'Duyurular', icon: 'bell',
        children: [
          { key: 'duyurular', href: 'duyurular.html', text: 'Duyuru listesi' },
          { key: 'duyuru-form', href: 'duyuru-form.html', text: 'Duyuru ekle / düzenle' }
        ]
      },
      { key: 'sayfa-icerikleri', href: 'sayfa-icerikleri.html', text: 'Sayfa içerikleri', icon: 'pages' },
      { key: 'rakamlar', href: 'rakamlar.html', text: 'Rakamlarla verileri', icon: 'charts' },
      { key: 'site-ayarlari', href: 'site-ayarlari.html', text: 'Site & iletişim ayarları', icon: 'settings' }
    ]
  },
  {
    label: 'Finans & rapor',
    items: [
      { key: 'finans', href: 'finans.html', text: 'Finans', icon: 'price' },
      { key: 'raporlar', href: 'raporlar.html', text: 'Raporlar', icon: 'charts' }
    ]
  }
];
