// ─────────────────────────────────────────────────────────────────────────────
//  SAYFA İÇERİKLERİ — hangi vitrin sayfasının hangi bölümü panelden yönetilir
//
//  admin/sayfa-icerikleri.html formu bu listeden üretilir. Alanlar açılışta
//  YAYINDAKİ vitrin sayfasından (kaynak + seçici) okunup doldurulur.
//
//  Alan türleri:
//    satir  → tek satır (başlık)            metin → paragraflar (boş satırla ayrılır)
//    lead   → sayfa üst açıklaması (<body data-lead>)
//    kunye  → "Başlık: değer" satırları (birim künyesi <dl>)
//    gorsel → görsel yükleme alanı (dropzone)
//
//  Ürünler, slider, duyurular ve iletişim bilgileri burada DEĞİL; kendi
//  formlarından yönetilir (bkz. her sayfanın `not` alanı).
// ─────────────────────────────────────────────────────────────────────────────

const lead = (kaynak, etiket = 'Sayfa üst açıklaması', ad = 'sayfaAciklamasi') => ({ ad, etiket, tur: 'lead', kaynak, min: 20, max: 260, yardim: 'Sayfa başlığının altındaki kısa tanıtım cümlesi.' });

const birimSayfasi = (key, ad, dosyaAdi) => {
  const k = `birimlerimiz/${dosyaAdi}.html`;
  return {
    key, ad, kaynak: k,
    besler: [`<strong>${ad}</strong> sayfasının üst açıklaması`, '"Birim hakkında" bölümünün başlığı ve metni', 'Sağdaki birim künyesi (sorumlu, saatler, kurallar)'],
    bolumler: [
      { baslik: 'Sayfa başlığı', alanlar: [lead(k)] },
      {
        baslik: '"Birim hakkında" bölümü',
        alanlar: [
          { ad: 'hakkindaBaslik', etiket: 'Bölüm başlığı', tur: 'satir', secici: '.metin:has(.ust-etiket) .site-section__title', min: 5, max: 80 },
          { ad: 'hakkindaMetin', etiket: 'Metin', tur: 'metin', secici: '.metin:has(.ust-etiket) > p', min: 60, max: 2000, satir: 6 }
        ]
      },
      {
        baslik: 'Birim künyesi',
        alanlar: [{ ad: 'kunye', etiket: 'Künye satırları', tur: 'kunye', secici: '.kunye dl > div', min: 10, max: 800, satir: 6, yardim: 'Her satır "Başlık: değer" biçiminde (ör. "Sorumlu: Mert — Kargo & lojistik").' }]
      }
    ]
  };
};

export const SAYFALAR = [
  {
    key: 'anasayfa', ad: 'Ana sayfa', kaynak: 'index.html',
    besler: ['Duyurular ve öne çıkan ürünler bölümlerinin başlık ve açıklamaları'],
    not: 'Slider ve öne çıkan ürünler "Ürün ekle / düzenle", duyurular "Duyurular" sayfasından yönetilir.',
    bolumler: [
      {
        baslik: 'Duyurular bölümü',
        alanlar: [
          { ad: 'duyuruBaslik', etiket: 'Bölüm başlığı', tur: 'satir', secici: '#h-duyurular', min: 3, max: 60 },
          { ad: 'duyuruAciklama', etiket: 'Bölüm açıklaması', tur: 'metin', secici: '#h-duyurular ~ .site-section__lead', min: 10, max: 220, satir: 2 }
        ]
      },
      {
        baslik: 'Öne çıkan ürünler bölümü',
        alanlar: [
          { ad: 'oneCikanBaslik', etiket: 'Bölüm başlığı', tur: 'satir', secici: '#h-onecikan', min: 3, max: 60 },
          { ad: 'oneCikanAciklama', etiket: 'Bölüm açıklaması', tur: 'metin', secici: '#h-onecikan ~ .site-section__lead', min: 10, max: 220, satir: 2 }
        ]
      }
    ]
  },
  {
    key: 'hakkimizda', ad: 'Hakkımızda', kaynak: 'hakkimizda.html',
    besler: ['Sayfanın üst açıklaması', '"Hikâyemiz" bölümünün başlığı, metni ve görseli'],
    bolumler: [
      { baslik: 'Sayfa başlığı', alanlar: [lead('hakkimizda.html')] },
      {
        baslik: '"Hikâyemiz" bölümü',
        alanlar: [
          { ad: 'hikayeBaslik', etiket: 'Bölüm başlığı', tur: 'satir', secici: '#h-hikaye', min: 5, max: 80 },
          { ad: 'hikayeMetin', etiket: 'Metin', tur: 'metin', secici: '#h-hikaye ~ p', min: 100, max: 4000, satir: 10 },
          { ad: 'hikayeGorsel', etiket: 'Bölüm görseli (değiştirmek için)', tur: 'gorsel' }
        ]
      }
    ]
  },
  {
    key: 'misyon-vizyon', ad: 'Misyon-Vizyon', kaynak: 'misyon-vizyon.html',
    besler: ['Sayfanın üst açıklaması', 'Misyon ve vizyon bloklarının başlık ve metinleri'],
    bolumler: [
      { baslik: 'Sayfa başlığı', alanlar: [lead('misyon-vizyon.html')] },
      {
        baslik: 'Misyon',
        alanlar: [
          { ad: 'misyonBaslik', etiket: 'Misyon başlığı', tur: 'satir', secici: '#h-misyon', min: 5, max: 80 },
          { ad: 'misyonMetin', etiket: 'Misyon metni', tur: 'metin', secici: '#h-misyon ~ p', min: 40, max: 1500, satir: 5 }
        ]
      },
      {
        baslik: 'Vizyon',
        alanlar: [
          { ad: 'vizyonBaslik', etiket: 'Vizyon başlığı', tur: 'satir', secici: '#h-vizyon', min: 5, max: 80 },
          { ad: 'vizyonMetin', etiket: 'Vizyon metni', tur: 'metin', secici: '#h-vizyon ~ p', min: 40, max: 1500, satir: 5 }
        ]
      }
    ]
  },
  {
    key: 'urunlerimiz', ad: 'Ürünlerimiz (ana sayfa + 3 kategori)', kaynak: 'urunlerimiz/index.html',
    besler: ['Ürünlerimiz ve üç kategori sayfasının üst açıklamaları'],
    not: 'Ürün kartları veriden gelir; ürünler "Ürün & stok listesi" sayfasından yönetilir.',
    bolumler: [
      {
        baslik: 'Sayfa açıklamaları',
        alanlar: [
          lead('urunlerimiz/index.html', 'Ürünlerimiz', 'aciklamaUrunlerimiz'),
          lead('urunlerimiz/el-yapimi.html', 'El Yapımı', 'aciklamaElYapimi'),
          lead('urunlerimiz/hediyelik.html', 'Hediyelik', 'aciklamaHediyelik'),
          lead('urunlerimiz/ev-yasam.html', 'Ev & Yaşam', 'aciklamaEvYasam')
        ]
      }
    ]
  },
  {
    key: 'birimlerimiz', ad: 'Birimlerimiz (ana sayfa)', kaynak: 'birimlerimiz/index.html',
    besler: ['Birimlerimiz sayfasının üst açıklaması', 'Birim kartları ve "Bir siparişin yolculuğu" bölümlerinin başlık ve açıklamaları'],
    bolumler: [
      { baslik: 'Sayfa başlığı', alanlar: [lead('birimlerimiz/index.html')] },
      {
        baslik: 'Birimler bölümü',
        alanlar: [
          { ad: 'birimlerBaslik', etiket: 'Bölüm başlığı', tur: 'satir', secici: '#h-birimler', min: 3, max: 60 },
          { ad: 'birimlerAciklama', etiket: 'Bölüm açıklaması', tur: 'metin', secici: '#h-birimler ~ .site-section__lead', min: 10, max: 300, satir: 2 }
        ]
      },
      {
        baslik: '"Bir siparişin yolculuğu" bölümü',
        alanlar: [
          { ad: 'yolculukBaslik', etiket: 'Bölüm başlığı', tur: 'satir', secici: '#h-yolculuk', min: 3, max: 60 },
          { ad: 'yolculukAciklama', etiket: 'Bölüm açıklaması', tur: 'metin', secici: '#h-yolculuk ~ .site-section__lead', min: 10, max: 400, satir: 3 }
        ]
      }
    ]
  },
  birimSayfasi('satis-musteri-iliskileri', 'Satış & Müşteri İlişkileri', 'satis-musteri-iliskileri'),
  birimSayfasi('kargo-lojistik', 'Kargo & Lojistik', 'kargo-lojistik'),
  birimSayfasi('uretim-atolyesi', 'Üretim Atölyesi', 'uretim-atolyesi')
];
