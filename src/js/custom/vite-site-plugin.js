// ─────────────────────────────────────────────────────────────────────────────
//  VİTRİN — Vite eklentisi (yalnızca derleme/dev sırasında, Node.js'te çalışır)
//
//  Üç iş yapar:
//   1. vitrin/ (ve ileride admin/) altındaki TÜM .html dosyalarını, alt
//      klasörler dahil, derleme girdisi olarak bulur. Şablonun kendi
//      discoverEntries() fonksiyonu yalnızca production/ klasörünün en üst
//      düzeyine bakıyordu; alt klasörlü site haritamız için bu yetmiyordu.
//   2. <body data-shell="site"> taşıyan sayfalara header, sayfa başlığı ve
//      footer'ı yerleştirir (tek kaynak: site-config.js + site-render.js).
//   3. Sitenin kök adresini (dist/index.html) admin paneli yerine vitrine
//      yönlendirir.
// ─────────────────────────────────────────────────────────────────────────────

import { readdirSync, statSync } from 'node:fs';
import { resolve, join, relative, sep } from 'node:path';
import { renderHeader, renderFooter, renderPageHero } from './site-render.js';
import { SITE, FONTS } from './site-config.js';
import { adminKenarMenu, adminUstBar, adminAltBilgi } from './admin-render.js';
import { PANEL } from './admin-config.js';

const ROOT = resolve(import.meta.dirname, '../../..');

/** Verilen klasörleri özyinelemeli tarar → { 'vitrin-urunlerimiz-el-yapimi': 'vitrin/urunlerimiz/el-yapimi.html', ... } */
export function discoverSiteEntries(dirs = ['vitrin', 'admin']) {
  const out = {};
  const walk = (abs) => {
    for (const name of readdirSync(abs)) {
      const full = join(abs, name);
      if (statSync(full).isDirectory()) {
        walk(full);
      } else if (name.endsWith('.html')) {
        const rel = relative(ROOT, full).split(sep).join('/');
        out[rel.replace(/\.html$/, '').replace(/\//g, '-')] = rel;
      }
    }
  };
  for (const d of dirs) {
    try {
      walk(resolve(ROOT, d));
    } catch {
      /* klasör henüz yoksa atla */
    }
  }
  return out;
}

const htmlEsc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Sayfalarda {{ad}} biçiminde kullanılabilecek değerler (tek kaynak: site-config.js)
const YER_TUTUCULAR = {
  marka: htmlEsc(SITE.brand),
  markaKisa: htmlEsc(SITE.brandShort),
  panelKullanici: htmlEsc(PANEL.kullanici.ad),
  adres: htmlEsc(SITE.contact.address),
  telefon: htmlEsc(SITE.contact.phone),
  telefonHref: htmlEsc(SITE.contact.phoneHref),
  eposta: htmlEsc(SITE.contact.email),
  saatler: htmlEsc(SITE.contact.hours),
  temsilciUnvan: htmlEsc(SITE.musteriIliskileri.unvan),
  temsilciEposta: htmlEsc(SITE.musteriIliskileri.eposta),
  yanitSuresi: htmlEsc(SITE.musteriIliskileri.yanitSuresi)
};

const attr = (attrs, name) => {
  const m = new RegExp(`data-${name}\\s*=\\s*"([^"]*)"`).exec(attrs);
  return m ? m[1] : '';
};

export function siteShellPlugin() {
  return {
    name: 'site-shell-injection',
    // Dev sunucusunda kök adres (/) → vitrin ana sayfası.
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url === '/' || req.url === '/index.html') {
          res.writeHead(302, { Location: '/vitrin/index.html' });
          res.end();
          return;
        }
        next();
      });
    },
    transformIndexHtml: {
      order: 'pre',
      handler(source, ctx) {
        if (!/data-shell\s*=\s*"site"/.test(source)) {return source;}
        // Sayfa içindeki {{…}} yer tutucuları → site-config.js'teki değerler.
        // Bilinmeyen bir ad derlemeyi durdurur (yazım hatası sessizce kalmasın).
        const html = source.replace(/\{\{(\w+)\}\}/g, (tam, ad) => {
          if (!(ad in YER_TUTUCULAR)) {
            throw new Error(`Bilinmeyen yer tutucu ${tam} → ${ctx?.path || ''}. Geçerli olanlar: ${Object.keys(YER_TUTUCULAR).join(', ')}`);
          }
          return YER_TUTUCULAR[ad];
        });
        const bodyTag = /<body\b((?:"[^"]*"|'[^']*'|[^>"'])*)>/i.exec(html);
        if (!bodyTag || attr(bodyTag[1], 'shell') !== 'site') {return source;}

        // Sayfanın vitrin/ köküne uzaklığı → göreli önek ('' / '../').
        // ctx.path dev'de "/vitrin/a/b.html", build'de mutlak dosya yolu olabilir.
        const p = (ctx?.path || ctx?.filename || '').split(sep).join('/');
        const afterRoot = p.split('/vitrin/')[1] || '';
        const depth = afterRoot.split('/').length - 1;
        const rel = '../'.repeat(Math.max(0, depth));

        const activeKey = attr(bodyTag[1], 'page');
        const hero = attr(bodyTag[1], 'hero') === 'none'
          ? ''
          : renderPageHero({
            activeKey,
            rel,
            title: attr(bodyTag[1], 'title'),
            lead: attr(bodyTag[1], 'lead')
          });

        // Palet: <body data-palette="…"> → site.scss'teki renk takımı seçilir.
        const palette = FONTS[SITE.palette] ? SITE.palette : 'kiremit';
        const body = bodyTag[0].replace(/>$/, ` data-palette="${palette}">`);
        const fonts = `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="${FONTS[palette]}" rel="stylesheet">`;

        // Tema, sayfa boyanmadan ÖNCE belirlenir (yanıp sönme olmasın):
        // kullanıcının vitrinde bilerek seçtiği tema varsa o, yoksa işletim
        // sisteminin açık/koyu tercihi. Şablonun ortak 'theme' kaydı vitrinde
        // kullanılmaz; bu betik şablonunkinden sonra çalışıp onu ezer.
        const themeBoot = '<script>(function(){try{var t=localStorage.getItem(\'vitrin-tema\');if(t!==\'light\'&&t!==\'dark\'){t=window.matchMedia(\'(prefers-color-scheme: dark)\').matches?\'dark\':\'light\';}document.documentElement.setAttribute(\'data-theme\',t);}catch(e){}})();</script>';

        let out = html.replace(/<\/head>/i, `${fonts}\n${themeBoot}\n</head>`);
        out = out.replace(bodyTag[0], `${body}\n${renderHeader({ activeKey, rel })}`);
        out = out.replace(/(<main\b[^>]*>)/i, `$1\n${hero}`);
        out = out.replace(/<\/body>/i, `${renderFooter({ rel })}\n</body>`);
        return out;
      }
    }
  };
}

/** Kök adres → vitrin ana sayfası (şablonun panel yönlendirmesinin yerine). */
export function siteRootRedirectPlugin() {
  return {
    name: 'site-root-redirect',
    apply: 'build',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'index.html',
        source: [
          '<!DOCTYPE html>',
          '<html lang="tr">',
          '<meta charset="utf-8">',
          // Döngü koruması: bu sayfa yanlışlıkla bir alt adreste (ör. sunucu
          // yedek sayfası olarak) sunulursa vitrin/vitrin/… diye uzamasın.
          "<script>if(!/\\/vitrin\\//.test(location.pathname)){location.replace('vitrin/index.html');}</script>",
          '<noscript><meta http-equiv="refresh" content="0;url=vitrin/index.html"></noscript>',
          '<link rel="canonical" href="vitrin/index.html">',
          '<title>Yönlendiriliyor…</title>',
          '<a href="vitrin/index.html">Siteye git</a>',
          ''
        ].join('\n')
      });
    }
  };
}

// ─────────────────────────────────────────────────────────────────────────────
//  SATICI PANELİ (CRM) — admin/*.html
//
//  Sayfa sözleşmesi: <body data-shell="crm" data-page="<key>" [data-crumb="…"]>
//                    <main class="main"> … </main>
//  Şablonun eklentisi yalnızca data-shell="admin" sayfalarına kendi (İngilizce,
//  demo) menüsünü ekler. Bizim sayfalarımız "crm" ile başlar → şablon eklentisi
//  atlar; bu eklenti Türkçe kabuğu (şablonla aynı HTML sınıflarıyla) yerleştirir
//  ve niteliği "admin"e çevirir → şablonun çalışma zamanı kodu (mountShell)
//  hazır menüyü bulup yalnızca davranışları bağlar.
// ─────────────────────────────────────────────────────────────────────────────
export function adminShellPlugin() {
  return {
    name: 'admin-shell-injection',
    transformIndexHtml: {
      order: 'pre',
      handler(source, ctx) {
        const girisSayfasi = /data-shell\s*=\s*"crm-giris"/.test(source);
        if (!girisSayfasi && !/data-shell\s*=\s*"crm"/.test(source)) {return source;}
        const html = source.replace(/\{\{(\w+)\}\}/g, (tam, ad) => {
          if (!(ad in YER_TUTUCULAR)) {
            throw new Error(`Bilinmeyen yer tutucu ${tam} → ${ctx?.path || ''}`);
          }
          return YER_TUTUCULAR[ad];
        });
        const bodyTag = /<body\b((?:"[^"]*"|'[^']*'|[^>"'])*)>/i.exec(html);
        if (!bodyTag) {return source;}

        // Giriş sayfası: kenar menü yok; yalnızca yer tutucular ve panel renkleri.
        if (girisSayfasi) {
          return html.replace(bodyTag[0], bodyTag[0].replace(/data-shell\s*=\s*"crm-giris"/, 'data-panel="crm"'));
        }

        // GÖSTERMELİK KAPI: oturum yoksa sayfa çizilmeden giriş sayfasına git
        // (dönüş adresiyle). Güvenlik sağlamaz — bkz. admin/oturum.js.
        const kapi = `<script>(function(){try{var k=${JSON.stringify(PANEL.oturumAnahtari)};if(!document.cookie.split('; ').some(function(c){return c.indexOf(k+'=')===0;})){document.documentElement.style.visibility='hidden';var s=location.pathname.split('/').pop()||'index.html';location.replace('giris.html?donus='+encodeURIComponent(s+location.search+location.hash));}}catch(e){}})();</script>`;
        const htmlKapili = html.replace(/<head>/i, `<head>\n${kapi}`);
        const bodyTag2 = /<body\b((?:"[^"]*"|'[^']*'|[^>"'])*)>/i.exec(htmlKapili);
        const aktif = attr(bodyTag[1], 'page');
        const sonHalka = attr(bodyTag[1], 'crumb');

        const body = bodyTag2[0].replace(/data-shell\s*=\s*"crm"/, 'data-shell="admin" data-panel="crm"');
        let out = htmlKapili.replace(bodyTag2[0], body);
        out = out.replace(
          /<main\b([^>]*)class="main"([^>]*)>/i,
          `<a class="skip-link" href="#icerik">İçeriğe geç</a>\n${adminKenarMenu(aktif)}\n${adminUstBar(aktif, sonHalka)}\n<main id="icerik" tabindex="-1"$1class="main"$2>`
        );
        out = out.replace(/<\/main>/i, `${adminAltBilgi()}\n</main>`);
        return out;
      }
    }
  };
}
