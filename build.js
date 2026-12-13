/* IndiRace – costruisce il sito in dist/ a partire da src/template.html e dagli articoli in content/ */
const fs = require('fs');
const path = require('path');
const matter = require('gray-matter');
const { marked } = require('marked');

const ROOT = __dirname;
const OUT = path.join(ROOT, 'dist');
const SITE = 'https://indirli.it';
/* I file possono stare in src/ oppure, se caricati senza cartelle, nella cartella principale: si usa quello nella principale */
function pick(rootName, srcPath) { const r = path.join(ROOT, rootName); return fs.existsSync(r) ? r : path.join(ROOT, srcPath); }
const TEMPLATE = pick('template.html', 'src/template.html');
const META = pick('meta.json', 'src/meta.json');
const SWSRC = pick('sw.js', 'src/sw.js');
const ROOT_IMAGES = ['og.jpg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'favicon-32.png'];
const PM = JSON.parse(fs.readFileSync(META, 'utf8'));

const MESI_IT = ['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'];
const MESI_EN = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const TAG_EN = {'Formula 1':'Formula 1','MotoGP':'MotoGP','Superbike':'Superbike','Rally':'Rally','Endurance':'Endurance','Kart':'Karting',
  'Community':'Community','Eventi':'Events','Guide':'Guides','Regolamenti':'Regulations','Campioni':'Champions','Storie':'Stories',
  'Formula E':'Formula E','IndyCar':'IndyCar','NASCAR':'NASCAR','Motocross':'Motocross','Dakar':'Dakar','Turismo':'Travel'};
const ICONS = ['v-f','v-m','v-p','v-r','v-k','v-v','s-tw','s-tr','s-cup','s-mu'];

function rmrf(p) { fs.rmSync(p, { recursive: true, force: true }); }
function copyDir(src, dst) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dst, { recursive: true });
  for (const f of fs.readdirSync(src)) {
    if (f === '.gitkeep') continue;
    const a = path.join(src, f), b = path.join(dst, f);
    if (fs.statSync(a).isDirectory()) copyDir(a, b); else fs.copyFileSync(a, b);
  }
}
function isoDate(v) {
  if (v instanceof Date && !isNaN(v)) return v.toISOString().slice(0, 10);
  const m = String(v || '').match(/(\d{4})-(\d{2})-(\d{2})/);
  if (m) return m[0];
  const m2 = String(v || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m2) return m2[3] + '-' + m2[2].padStart(2, '0') + '-' + m2[1].padStart(2, '0');
  return new Date().toISOString().slice(0, 10);
}
function dIt(iso) { const [y, m, d] = iso.split('-').map(Number); return d + ' ' + MESI_IT[m - 1] + ' ' + y; }
function dEn(iso) { const [y, m, d] = iso.split('-').map(Number); return d + ' ' + MESI_EN[m - 1] + ' ' + y; }
function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function jsObj(o) { return JSON.stringify(o).replace(/<\//g, '<\\/'); }
function md(t) { return marked.parse(String(t || ''), { gfm: true, breaks: false }); }

/* ---------- articoli ---------- */
const posts = [];
const blogDir = path.join(ROOT, 'content/blog');
if (fs.existsSync(blogDir)) {
  for (const f of fs.readdirSync(blogDir).filter(f => f.endsWith('.md'))) {
    const { data, content } = matter(fs.readFileSync(path.join(blogDir, f), 'utf8'));
    if (data.draft === true) continue;
    if (!data.title) { console.warn('Articolo senza titolo, saltato:', f); continue; }
    const id = f.replace(/\.md$/, '').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
    const iso = isoDate(data.date);
    const tag = data.category || 'Storie';
    const ic = ICONS.includes(data.icon) ? data.icon : 'v-f';
    const img = data.image ? String(data.image) : '';
    const en = data.en || {};
    const it = { id, ic, tag, d: dIt(iso), iso, t: String(data.title), x: String(data.summary || ''), b: md(content) };
    const hasEn = en.title && en.body;
    const enObj = { id, ic, tag: TAG_EN[tag] || tag, d: dEn(iso), iso,
      t: hasEn ? String(en.title) : String(data.title),
      x: hasEn ? String(en.summary || '') : String(data.summary || ''),
      b: hasEn ? md(en.body) : '<p class="note">This article is currently available in Italian only.</p>' + md(content) };
    if (img) { it.img = img; enObj.img = img; }
    posts.push({ it, en: enObj });
  }
}

/* ---------- foto della galleria ---------- */
const photos = [];
const galDir = path.join(ROOT, 'content/galleria');
if (fs.existsSync(galDir)) {
  for (const f of fs.readdirSync(galDir).filter(f => f.endsWith('.md')).sort().reverse()) {
    const { data } = matter(fs.readFileSync(path.join(galDir, f), 'utf8'));
    if (!data.image) continue;
    const p = { k: 'img', src: String(data.image), t: String(data.caption || 'Foto IndiRace'), c: data.category || 'foto' };
    if (data.caption_en) p.te = String(data.caption_en);
    photos.push(p);
  }
}

/* ---------- inserimento nel modello ---------- */
let base = fs.readFileSync(TEMPLATE, 'utf8');
function put(marker, text) {
  if (!base.includes(marker)) throw new Error('Segnaposto mancante: ' + marker);
  base = base.replace(marker, text);
}
put('/*CMS_IT*/', posts.map(p => ' ' + jsObj(p.it) + ',').join('\n'));
put('/*CMS_EN*/', posts.map(p => ' ' + jsObj(p.en) + ',').join('\n'));
put('/*CMS_PH*/', photos.map(jsObj).join(','));

/* ---------- versione con indirizzi veri ---------- */
const PIDS = [...base.matchAll(/<section data-page="([a-z-]+)"/g)].map(m => m[1]);
base = base.replace('<html lang="it">', '<html lang="it" data-paths="1">');
base = base.replace(/href="#([a-z-]+)"/g, (m, pg) => PIDS.includes(pg) ? (pg === 'home' ? 'href="/"' : 'href="/' + pg + '/"') : m);
base = base.replace('<link rel="apple-touch-icon" href="https://indirli.it/img/apple-touch-icon.png">',
  '<link rel="icon" type="image/png" sizes="32x32" href="/img/favicon-32.png">\n<link rel="icon" type="image/png" sizes="192x192" href="/img/icon-192.png">\n<link rel="manifest" href="/site.webmanifest">\n<link rel="apple-touch-icon" href="/img/apple-touch-icon.png">');

/* tutti gli articoli (vecchi e nuovi) per creare una pagina ciascuno */
const bitSrc = base.match(/const B_IT=\[\n([\s\S]*?)\n\];\nconst B_EN/)[1];
const ALL = Function('"use strict";return [' + bitSrc + '];')();

function setTag(s, re, val) { return s.replace(re, val); }
function page(pg, title, desc, p, post) {
  let s = base;
  s = setTag(s, /<title>[\s\S]*?<\/title>/, '<title>' + esc(title) + '</title>');
  s = setTag(s, /<meta name="description" content="[^"]*">/, '<meta name="description" content="' + esc(desc) + '">');
  s = setTag(s, /<link rel="canonical" href="[^"]*">/, '<link rel="canonical" href="' + SITE + p + '">');
  s = setTag(s, /<meta property="og:url" content="[^"]*">/, '<meta property="og:url" content="' + SITE + p + '">');
  s = setTag(s, /<meta property="og:title" content="[^"]*">/, '<meta property="og:title" content="' + esc(title) + '">');
  s = setTag(s, /<meta property="og:description" content="[^"]*">/, '<meta property="og:description" content="' + esc(desc) + '">');
  if (pg !== 'home') {
    s = s.replace('<section data-page="home" class="on">', '<section data-page="home">');
    s = s.replace('<section data-page="' + pg + '">', '<section data-page="' + pg + '" class="on">');
  }
  if (post) {
    s = s.replace('<meta property="og:type" content="website">', '<meta property="og:type" content="article">');
    if (post.img) s = setTag(s, /<meta property="og:image" content="[^"]*">/, '<meta property="og:image" content="' + SITE + post.img + '">');
    const body = '<button type="button" class="back" id="artBack">← Tutti gli articoli</button><time>' + post.d + ' · ' + post.tag + '</time><h1>' + post.t + '</h1>' +
      (post.img ? '<img class="cover" src="' + post.img + '" alt="">' : '') + post.b;
    s = s.replace('<article class="art" id="art" hidden></article>', '<article class="art" id="art">' + body + '</article>');
    s = s.replace('<div class="posts" id="posts"></div>', '<div class="posts" id="posts" hidden></div>');
    const ld = { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: post.t, description: post.x, datePublished: post.iso.slice(0, 10),
      inLanguage: 'it', url: SITE + p, image: SITE + (post.img || '/img/og.jpg'),
      author: { '@type': 'Person', name: 'Giancarlo Indirli', url: SITE + '/chi-sono/' },
      publisher: { '@type': 'Organization', name: 'IndiRace', logo: { '@type': 'ImageObject', url: SITE + '/img/icon-512.png' } } };
    s = s.replace('</head>', '<script type="application/ld+json">' + JSON.stringify(ld).replace(/<\//g, '<\\/') + '</script>\n</head>');
  }
  const dir = path.join(OUT, p);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), s);
}

rmrf(OUT);
fs.mkdirSync(OUT, { recursive: true });
copyDir(path.join(ROOT, 'static'), OUT);
fs.mkdirSync(path.join(OUT, 'img'), { recursive: true });
for (const f of ROOT_IMAGES) { const src = path.join(ROOT, f); if (fs.existsSync(src)) fs.copyFileSync(src, path.join(OUT, 'img', f)); }

const today = new Date().toISOString().slice(0, 10);
const urls = [];
for (const pg of PIDS) {
  const m = PM[pg] || PM.home;
  const p = pg === 'home' ? '/' : '/' + pg + '/';
  page(pg, pg === 'home' ? m.t[0] : m.t[0] + ' | IndiRace', m.d[0], p);
  urls.push([p, today, pg === 'home' ? '1.0' : (pg === 'privacy' ? '0.3' : '0.8')]);
}
for (const post of ALL) {
  const p = '/blog/' + post.id + '/';
  page('blog', post.t + ' | IndiRace', post.x, p, post);
  urls.push([p, String(post.iso).slice(0, 10), '0.7']);
}

/* pagina 404 */
let s404 = base.replace(/<title>[\s\S]*?<\/title>/, '<title>Pagina non trovata | IndiRace</title>')
  .replace('<meta name="viewport"', '<meta name="robots" content="noindex">\n<meta name="viewport"')
  .replace('<section data-page="home" class="on">', '<section data-page="home" class="on"><div class="band" style="background:#d7141a;color:#fff;padding-block:18px"><div class="wrap"><b style="font:italic 800 20px Saira,sans-serif">Pagina non trovata.</b> Il link potrebbe essere cambiato: ecco la home di IndiRace.</div></div>');
fs.writeFileSync(path.join(OUT, '404.html'), s404);

fs.writeFileSync(path.join(OUT, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map(u => '  <url><loc>' + SITE + u[0] + '</loc><lastmod>' + u[1] + '</lastmod><priority>' + u[2] + '</priority></url>').join('\n') + '\n</urlset>\n');
fs.writeFileSync(path.join(OUT, 'robots.txt'), 'User-agent: *\nAllow: /\nDisallow: /admin/\n\nSitemap: ' + SITE + '/sitemap.xml\n');
fs.writeFileSync(path.join(OUT, 'site.webmanifest'), JSON.stringify({
  id: '/', name: 'IndiRace – Giancarlo Indirli', short_name: 'IndiRace',
  description: 'Il motorsport di tutte le categorie: gare, circuiti, Motor Valley e community per piloti amatoriali.',
  lang: 'it', dir: 'ltr', start_url: '/', scope: '/', display: 'standalone', orientation: 'any',
  background_color: '#24262a', theme_color: '#24262a', categories: ['sports', 'news', 'travel'],
  icons: [{ src: '/img/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/img/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/img/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }],
  shortcuts: [{ name: 'Blog', url: '/blog/' }, { name: 'Community', url: '/community/' }, { name: 'Galleria', url: '/galleria/' }] }));
/* service worker: una versione nuova a ogni pubblicazione, così l'app si aggiorna da sola */
fs.writeFileSync(path.join(OUT, 'sw.js'), fs.readFileSync(SWSRC, 'utf8').replace('__VERSION__', String(Date.now())));

/* foto caricate dal pannello: ridimensionate per non appesantire il sito */
(async () => {
  const up = path.join(OUT, 'img/uploads');
  let sharp = null;
  try { sharp = require('sharp'); } catch (_) { console.log('sharp non disponibile: foto copiate senza ridimensionare'); }
  if (sharp && fs.existsSync(up)) {
    for (const f of fs.readdirSync(up)) {
      if (!/\.(jpe?g|png|webp)$/i.test(f)) continue;
      const fp = path.join(up, f);
      try {
        const img = sharp(fs.readFileSync(fp)).rotate().resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true });
        const buf = /\.png$/i.test(f) ? await img.png({ compressionLevel: 9 }).toBuffer() : await img.jpeg({ quality: 80, mozjpeg: true }).toBuffer();
        fs.writeFileSync(fp, buf);
      } catch (e) { console.log('Foto non ridimensionata:', f, e.message); }
    }
  }
  console.log('IndiRace: ' + urls.length + ' pagine, ' + posts.length + ' articoli dal pannello, ' + photos.length + ' foto in galleria.');
})();
