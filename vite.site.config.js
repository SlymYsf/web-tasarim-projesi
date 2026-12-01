// ─────────────────────────────────────────────────────────────────────────────
//  Proje Vite yapılandırması
//
//  Şablonun kendi vite.config.js dosyası DEĞİŞTİRİLMEDİ. Bu dosya onu içe
//  aktarıp üzerine yalnızca bizim eklemelerimizi koyar:
//    • vitrin/ ve admin/ sayfalarını (alt klasörler dahil) derlemeye ekler,
//    • vitrin header/footer enjeksiyon eklentisini çalıştırır,
//    • kök adresi admin demosu yerine vitrine yönlendirir,
//    • dev/preview sunucusunu vitrin ana sayfasıyla açar.
//
//  package.json betikleri (dev / build / preview) bu dosyayı kullanır.
// ─────────────────────────────────────────────────────────────────────────────

import { defineConfig } from 'vite';
import templateConfig from './vite.config.js';
import {
  discoverSiteEntries,
  siteShellPlugin,
  adminShellPlugin,
  siteRootRedirectPlugin
} from './src/js/custom/vite-site-plugin.js';

export default defineConfig((env) => {
  const base = templateConfig(env);

  const plugins = base.plugins
    // Şablonun "kök → admin paneli" yönlendirmesini bizimkiyle değiştir.
    .filter((p) => p?.name !== 'gentelella-root-redirect')
    // Sıra önemli: şablonun kabuk eklentisi önce çalışır ve "crm" sayfalarını
    // atlar; ardından adminShellPlugin Türkçe kabuğu yerleştirir.
    .concat([siteShellPlugin(), adminShellPlugin(), siteRootRedirectPlugin()]);

  return {
    ...base,
    // Şablon hatası düzeltmesi: şablon `command === 'serve'` ise base'i '/'
    // yapıyor; ama Vite `vite preview` için de command='serve' gönderir.
    // Bu yüzden önizlemede BASE_PATH yok sayılıyor, alt yoldaki her istek
    // yedek sayfaya (kök yönlendirme) düşüp döngüye giriyordu.
    base: env.isPreview ? (process.env.BASE_PATH ?? '/') : base.base,
    plugins,
    build: {
      ...base.build,
      rollupOptions: {
        ...base.build.rollupOptions,
        // Teslim edilen site yalnızca vitrin/ ve admin/ sayfalarından oluşur.
        // Şablonun 58 İngilizce demo sayfası (production/) depoda dokunulmadan
        // durur ama yayına girmez; gerekirse: SABLON_DEMO=1 npm run build
        input: {
          ...(process.env.SABLON_DEMO === '1' ? base.build.rollupOptions.input : {}),
          ...discoverSiteEntries()
        },
        // Şablonun bundle analiz raporu (dist/stats.html) yayına çıkmasın.
        plugins: (base.build.rollupOptions.plugins || []).filter((p) => p?.name !== 'visualizer')
      }
    },
    server: { ...base.server, open: '/vitrin/index.html' },
    preview: { ...base.preview, open: '/vitrin/index.html' }
  };
});
