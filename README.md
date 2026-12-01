# Ev Atölyesi — E-ticaret Vitrini ve Satıcı Paneli (CRM)

Evden satış yapan küçük bir işletme için uçtan uca bir web sitesi: müşterinin
gördüğü **mağaza vitrini** ve satıcının işini yönettiği **satıcı paneli (CRM)**.
İkisi aynı veriyi paylaşan tek bir sistemin parçalarıdır.

**Canlı site:** https://slymysf.github.io/web-tasarim-projesi/
**Satıcı paneli:** vitrinin üst menüsündeki **Giriş yap** düğmesi ya da
https://slymysf.github.io/web-tasarim-projesi/admin/giris.html —
kullanıcı adı **`Süleyman`**, şifre **`1234`** (göstermelik giriş, aşağıya bakın).

| | |
|---|---|
| **Ders** | TBL303 Web Tasarımı — 2026–2027 Güz Dönemi |
| **Bölüm** | Kocaeli Üniversitesi, Teknoloji Fakültesi, Bilişim Sistemleri Mühendisliği |
| **Proje** | Yenilikçi Yaklaşımla Responsive Hazır Şablon Tabanlı Web Sitesi Tasarım Projesi |
| **Hazırlayan** | Süleyman Yusuf KILINÇ — 241307029 |
| **Şablon** | [Gentelella v4](https://github.com/ColorlibHQ/gentelella) (Colorlib, MIT lisansı) |

---

## Özellikler

### Mağaza vitrini (`vitrin/`)

- **Ana sayfa:** 3 ürünlü, 5 saniyede bir otomatik ilerleyen ve tıklanınca ürün
  detayına giden slider (durdur düğmesi, ok tuşları, dokunmatik kaydırma);
  en yeni 5 duyuru, ayrıntıları modal pencerede; öne çıkan ürünler.
- **Ürün detayı:** fiyat (indirim oranıyla), stok durumu, açıklama, özellikler
  tablosu, görsel galerisi ve benzer ürünler.
- **Duyurular:** tüm duyurular en yeniden en eskiye sıralı; PDF, Word ve görsel
  ekleri; her duyurunun doğrudan bağlantısı.
- **Menü:** "Ürünlerimiz" ve "Birimlerimiz" altında alt menüler; masaüstünde
  açılır menü, mobilde hamburger menü.
- **İletişim:** konumu işaretli Google Harita ve şikayet/öneri formu. Form,
  müşteri ilişkileri temsilcisine gidecek e-postayı (kime, konu, gövde) talep
  numarasıyla üretir ve `mailto:` ile gönderilebilir — sunucu kodu yoktur.
- **Rakamlarla:** "Sayılarla KOÜ" tarzında 12 sayaç ve 5 ECharts grafiği; her
  grafiğin verisi tablo olarak da açılabilir. Veriler projeye özgüdür.
- **İçerik sayfaları:** Hakkımızda, Misyon-Vizyon, Birimlerimiz ve 3 birim sayfası.
- Tüm sayfalarda aynı header ve footer (adres, telefon, sosyal medya, tasarımcı
  bilgisi, kısa tanıtım).

### Satıcı paneli (`admin/`)

- **Giriş:** şablonun giriş sayfası tasarımıyla Türkçe giriş ekranı; şifreyi
  göster/gizle, "Beni hatırla", hatalı girişte uyarı. Oturum açılmadan panelin
  hiçbir sayfası görüntülenmez; girişten sonra gidilmek istenen sayfaya dönülür.
  Üst barda "Çıkış yap" düğmesi bulunur. **Bu giriş göstermeliktir:** proje
  sunucu kodu içermediği için kullanıcı adı ve şifre frontend'de tutulur ve
  panel gerçekten korunmaz; amaç giriş → kullanım → çıkış akışını göstermektir.
- **Gösterge paneli:** günün siparişleri ve cirosu, kargoya hazırlanacaklar,
  düşük stok uyarısı, aylık ciro ve satış kanalı grafikleri, son siparişler,
  vitrinden gelen talepler. Tüm sayılar veriden hesaplanır.
**Vitrin içeriğinin yönetimi** — vitrindeki her sayfanın içeriği panelden girilir:

- **Duyurular:** vitrinle aynı sırada (yeniden eskiye) liste, ana sayfadaki ilk
  beşin işareti. **Duyuru formu:** başlık, tür, tarih, özet, içerik ve **PDF,
  Word, resim** yükleme alanları (sürükle-bırak, dosya türü ve boyut denetimi);
  mevcut duyuru `?id=` ile düzenlenir, ekleri tek tek çıkarılabilir.
- **Ürün & stok listesi:** kategori, fiyat, maliyet, **kâr marjı**, stok
  (düşük stok uyarısı, +/− düğmeleri), slider / öne çıkan işaretleri, CSV.
  **Ürün formu:** slider ve ürün detay sayfasını besleyen tüm alanlar, birim
  maliyet ve canlı kâr marjı; mevcut ürün `?id=` ile düzenlenir.
- **Sayfa içerikleri:** ana sayfa, Hakkımızda, Misyon-Vizyon, Ürünlerimiz ve üç
  kategori sayfası, Birimlerimiz ve üç birim sayfası (başlık, metin, birim
  künyesi, görsel). Alanlar yayındaki vitrin sayfasından okunur.
- **Site & iletişim ayarları:** marka, kısa tanıtım, adres, telefon, e-posta,
  çalışma saatleri, **Google Harita konumu** (önizlemeli), müşteri ilişkileri
  temsilcisi, sosyal medya ve tasarımcı bilgileri (header, footer, İletişim).
- **Rakamlarla verileri:** 12 sayaç ve 5 grafiğin verisi; kategori/kanal
  paylarının %100 etmesi, yıllık sipariş toplamının sayaçla aynı olması gibi
  **tutarlılık kuralları** yazarken denetlenir.
- Formlar sunucuya istek göndermez; vitrinin veri dosyalarıyla **aynı yapıda**
  bir kayıt üretip gösterir ("bu alan vitrinde şurayı besler").
- **Siparişler:** duruma göre sekmeler (sayılarıyla), Türkçe karaktere duyarsız
  arama, kanal filtresi, sıralama, özet kartları ve Excel uyumlu **CSV
  dışa aktarma**. Sipariş ayrıntısı yan panelde açılır: durum akışı
  (Yeni → Hazırlanıyor → Kargoda → Teslim edildi → İade/değişim), ürünler ve
  tutar dökümü, müşteri notu, kargo firması ve takip numarası, ekip notları.
  "Hazırlamaya başla", "Kargoya ver", "Teslim edildi" ve "İade kaydı aç"
  adımları sayfada canlı uygulanır (sayaçlar ve menü rozeti güncellenir);
  sunucu olmadığı için kaydedilmez. Doğrudan bağlantı: `siparisler.html#EA-10496`.
- **Müşteriler:** müşteri kartları; etiketler veriden otomatik hesaplanır
  (**sadık** = 3+ sipariş, **yeni** = ilk siparişi son 30 günde, **sorunlu** =
  iade ya da açık şikayet). Etikete göre sekmeler, ad / il / e-posta / telefon
  araması, sıralama, CSV dışa aktarma. Müşteri kartında iletişim (e-posta ve
  arama bağlantıları), sipariş geçmişi (Siparişler modülüne bağlı), vitrindeki
  iletişim formundan gelen talepler ve ekip notları bulunur.
- **Mesajlar & talepler:** vitrindeki şikayet/öneri formundan gelen talepler,
  şablonun gelen kutusu düzeninde (klasörler · liste · okuma alanı). Durum
  (Açık / Yanıtlandı / Kapandı) ve tür filtreleri, arama, okunmamış işareti,
  **yanıt hedefi takibi** (1 iş günü; hafta sonu sayılmaz), yazışma geçmişi,
  ilgili sipariş ve müşteri kartı bağlantıları. Hazır yanıt şablonları
  müşteri adı, sipariş no ve kargo takip bilgisiyle dolar; yanıt sayfada
  kaydedilir ya da `mailto:` ile e-posta programında açılır. Temsilciye giden
  e-posta, formun ürettiği biçimin aynısıyla gösterilir (tek kaynak:
  `src/js/custom/talep-eposta.js`).
- **Kargo & gönderi:** kargoya hazırlanacaklar (bölge, teslim süresi, kargo
  ücreti), gönderi takibi (takip numarası kopyalama, bölgeye göre tahmini teslim,
  "bugün bekleniyor" / "gecikti" uyarısı), firmalara göre kargo maliyeti.
- **İade & değişim:** 2026 iade kayıtları, iade oranı, geri ödenen tutar,
  ortalama çözüm süresi, sebep ve çözüm dağılımı, **14 günlük süre kontrolü**,
  iadelerden çıkarılan süreç iyileştirmeleri; sipariş, talep ve müşteri kartıyla
  bağlantılı.
- **Kampanya & kupon:** kodsuz sepet kampanyaları (vitrindeki duyurularıyla
  bağlantılı) ve kupon kodları; tarihten hesaplanan durum (planlı / aktif /
  limit doldu / bitti), kullanım çubuğu, durdurma, yeni kupon formu (kod biçimi,
  benzersizlik, tarih sırası denetimi).
- **Finans:** 2026 aylık ciro, yedi gider kalemi ve **net kâr** (gelir-gider
  grafiği, gider dağılımı, zarar eden ayları işaretleyen tablo, ürünlere göre
  brüt marj, CSV).
- **Raporlar:** en çok satan ürünler, aylık ciro trendi, satış kanalı dağılımı,
  müşteri kazanımı (ECharts); her grafiğin verisi tablo olarak açılır, verilerden
  otomatik "öne çıkanlar" çıkarılır, yazdırma / PDF görünümü vardır.
- Panel sayfaları birbirine bağlıdır: bir sipariş müşteri kartına, talebe, iade
  kaydına ve kargo takibine; bir talep siparişe ve müşteriye götürür.

### Genel

- **Responsive:** masaüstü, tablet ve mobilde test edildi.
- **Erişilebilirlik:** tüm metinlerde WCAG AA kontrastı (≥ 4.5:1, açık ve koyu
  temada ölçüldü), klavye ile gezinme, görünür odak, görsellerde alt metin,
  ekran okuyucu etiketleri.
- **Açık / koyu tema:** işletim sisteminin tercihini izler.
- **Mikro animasyonlar:** "hareketi azalt" tercihine uyar.

---

## Şablonun kullanımı

Proje, [Gentelella v4.2.2](https://github.com/ColorlibHQ/gentelella) yönetim
paneli şablonu üzerine kuruludur. Şablonun dosyaları **değiştirilmeden**
korunmuş, tüm özelleştirmeler ayrı dosyalarda yapılmıştır
(`src/js/custom/`, `src/scss/custom/`, `vite.site.config.js`).

Şablondan kullanılanlar: kenar menü, üst bar ve sayfa düzeni; kart, istatistik
kartı, tablo, durum rozeti, form ve dosya yükleme bileşenleri; modal ve
bildirimler; ECharts grafik kurulumu; ikon seti; açık/koyu tema altyapısı ve
Vite derleme düzeni.

Projeye özgü olanlar: vitrinin tamamı (header, footer, slider, duyurular,
ürünler, iletişim, istatistikler, içerik sayfaları), Türkçe satıcı paneli
menüsü, panel formları, kurumsal renk paleti, ürün illüstrasyonları ve
göstermelik veriler.

---

## Teknolojiler

HTML5 · SCSS · JavaScript (framework kullanılmadan) · [Vite 8](https://vite.dev/) ·
[Apache ECharts 6](https://echarts.apache.org/) · GitHub Actions · GitHub Pages

## Klasör yapısı

```
vitrin/                 Mağaza vitrini (15 sayfa)
admin/                  Satıcı paneli (17 sayfa)
src/js/custom/          Vitrin ve panelin JavaScript kodu
  components/           Slider, duyurular, ürünler, iletişim, istatistikler
  admin/                Panel gösterge paneli ve form motoru
src/scss/custom/        Vitrin ve panelin stilleri
src/data/               Göstermelik veriler (ürünler, duyurular, siparişler…)
public/images/urunler/  Ürün illüstrasyonları (SVG)
vite.site.config.js     Şablonun Vite yapılandırmasını genişleten proje ayarı
production/             Şablonun orijinal demo sayfaları (yayına girmez;
                        gerekirse SABLON_DEMO=1 npm run build)
```

## Yerelde çalıştırma

Gereksinim: [Node.js](https://nodejs.org/) 22 veya üzeri.

```bash
npm install
npm run dev        # http://localhost:9173
```

Üretim derlemesi `dist/` klasörüne yazılır:

```bash
npm run build
npm run preview
```

`main` dalına yapılan her gönderim, GitHub Actions ile derlenip GitHub Pages'te
otomatik olarak yayınlanır (`.github/workflows/deploy-pages.yml`).

---

## Notlar

- Sitedeki işletme, kişiler, adres, siparişler ve istatistikler **kurgusaldır**;
  ders projesi için hazırlanmış göstermelik verilerdir.
- Proje sunucu tarafı kod içermez; formlar yalnızca tarayıcıda çalışır.
- Panel girişi (`Süleyman` / `1234`) yalnızca akışı göstermek içindir; gerçek bir
  sistemde şifre sunucuda doğrulanır ve oturum güvenli bir çerezle tutulur.

## Lisans

Şablon: Gentelella © 2014–2026 Aigars Silkalns & Colorlib —
[MIT lisansı](LICENSE.txt).
