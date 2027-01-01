import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderHome } from './home.mjs';
import { createPages } from './pages.mjs';
import { cvVariants, experience, freelance, profile, projects, skills, testimonials } from './portfolio.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const output = join(root, 'dist');
const siteUrl = new URL(process.env.PORTFOLIO_SITE_URL || profile.domain);
const publish = process.argv.includes('--publish');
if (siteUrl.protocol !== 'https:' || siteUrl.search || siteUrl.hash || siteUrl.username || siteUrl.password) {
  throw new Error('PORTFOLIO_SITE_URL must be an HTTPS website URL without credentials, query or fragment.');
}
if (!siteUrl.pathname.endsWith('/')) siteUrl.pathname += '/';
if (publish && siteUrl.href !== new URL('/', profile.domain).href) throw new Error('Branch publishing requires the production URL.');
const basePath = siteUrl.pathname.slice(0, -1);
const template = readFileSync(join(root, 'index.template.html'), 'utf8');
const homeTemplate = readFileSync(join(root, 'home.template.html'), 'utf8');
const media = JSON.parse(readFileSync(join(root, 'assets/media.json'), 'utf8'));
const published = projects.filter(project => !project.draft);
const sounds = ['putt', 'knock', 'cup', 'win', 'stop', 'start', 'burst', 'swish', 'frozen'].map(name => `assets/sounds/${name}.mp3`);
const files = new Set(['style.css', 'JavaScript.js', 'golf.css', 'golf.js', 'golf-sound.js', ...sounds, 'assets/media/avatar.webp', 'assets/media/favicon.png', 'assets/media/social.jpg']);
const cvs = cvVariants.filter(({ file }) => {
  if (!/^[a-z0-9-]+\.pdf$/.test(file)) throw new Error(`Invalid CV filename: ${file}`);
  const path = join(root, 'cv', file);
  return existsSync(path) && statSync(path).isFile() && readFileSync(path).subarray(0, 5).toString() === '%PDF-';
});
const title = `${profile.name} | ${profile.role}`;
const description = 'Kacper Glinka is a game and software developer in Poland. Explore Unity and C# games, Unreal Engine prototypes, web applications and commercial Fiverr work.';
const homepageImage = { path: '/assets/media/social.jpg', width: 1200, height: 630, alt: `${title} with screenshots of Mini Wall Golf and Office Fools` };

function escape(value) {
  return String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}

function external(label, url, className = 'text-link') {
  if (new URL(url).protocol !== 'https:') throw new Error(`External link must use HTTPS: ${url}`);
  return `<a class="${className}" href="${escape(url)}">${escape(label)}</a>`;
}

function sitePath(path) {
  return `${basePath}${path}`;
}

function siteLink(path) {
  return new URL(path.slice(1), siteUrl).href;
}

function projectPath(project) {
  return `/projects/${project.slug}/`;
}

function assetVariants(id) {
  const variants = media[id];
  if (!variants?.length) throw new Error(`Missing image variants for ${id}`);
  for (const { file } of variants) {
    if (!/^[a-z0-9-]+\.(webp|png|jpg)$/.test(file)) throw new Error(`Invalid image filename: ${file}`);
    files.add(`assets/media/${file}`);
  }
  return variants;
}

function image({ id, alt }, sizes, { eager = false, priority = false } = {}) {
  const variants = assetVariants(id);
  const { file, width, height } = variants.at(-1);
  const srcset = variants.map(variant => `${sitePath(`/assets/media/${variant.file}`)} ${variant.width}w`).join(', ');
  return `<img src="${sitePath(`/assets/media/${file}`)}" srcset="${srcset}" sizes="${sizes}" width="${width}" height="${height}" alt="${escape(alt)}" ${eager ? '' : 'loading="lazy" decoding="async"'}${priority ? ' fetchpriority="high"' : ''}>`;
}

function page({ route, pageTitle, summary, share = homepageImage, schema, main, noindex = false, themeColor = '#d9343c', layout = template }) {
  const canonical = siteLink(route);
  const head = `<title>${escape(pageTitle)}</title>
    <meta name="description" content="${escape(summary)}">
    <meta name="theme-color" content="${themeColor}">
    ${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${canonical}">
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="${escape(profile.name)}">
    <meta property="og:title" content="${escape(pageTitle)}">
    <meta property="og:description" content="${escape(summary)}">
    <meta property="og:url" content="${canonical}">
    <meta property="og:image" content="${siteLink(share.path)}">
    <meta property="og:image:width" content="${share.width}">
    <meta property="og:image:height" content="${share.height}">
    <meta property="og:image:alt" content="${escape(share.alt)}">
    <meta name="twitter:card" content="summary_large_image">`}
    ${schema ? `<script type="application/ld+json">${JSON.stringify(schema).replaceAll('<', '\\u003c')}</script>` : ''}`;
  const slots = { head, header: pagesFor.header(route), main, footer: pagesFor.footer(), basePath };
  return layout.replace(/\{\{(head|header|main|footer|basePath)\}\}/g, (_, slot) => slots[slot]).replace(/^[ \t]+$/gm, '');
}

const pagesFor = createPages({ profile, projects: published, image, external, escape, path: sitePath });

function projectCategories(project) {
  return [project.category, project.commercial && 'commercial', project.status === 'In development' && 'in-development'].filter(Boolean);
}

function homePage() {
  const ordered = [...published].sort((left, right) => (left.featured ?? 99) - (right.featured ?? 99));
  return page({ route: '/', pageTitle: title, summary: description, themeColor: '#d9343c', layout: homeTemplate,
    schema: { '@context': 'https://schema.org', '@type': 'ProfilePage', url: siteLink('/'), mainEntity: { '@type': 'Person', '@id': siteLink('/#kacper'), name: profile.name, alternateName: profile.alias, jobTitle: profile.role, url: siteLink('/'), image: siteLink('/assets/media/avatar.webp'), sameAs: Object.values(profile.links), address: { '@type': 'PostalAddress', addressLocality: profile.location.split(',')[0], addressCountry: 'PL' } } },
    main: renderHome({ content: { profile, freelance, testimonials, skills, experience }, projects: ordered, cvs, image, external: (label, url, className = '') => external(label, url, className), escape, path: sitePath }),
  });
}

function collectionPage() {
  const filters = [['game', 'Game Development'], ['web', 'Web Development'], ['commercial', 'Commercial'], ['in-development', 'In Development']].filter(([id]) => {
    const count = published.filter(project => projectCategories(project).includes(id)).length;
    return count > 0 && count < published.length;
  });
  return page({ route: '/projects/', pageTitle: `Projects | ${profile.name}`, summary: 'Explore Unity games, Unreal Engine prototypes, commercial game development and web applications by Kacper Glinka.', main: pagesFor.collection({ filters, categories: projectCategories }) });
}

function projectPage(project) {
  const cover = project.images[0];
  const { file, width, height } = assetVariants(cover.id).at(-1);
  const url = siteLink(projectPath(project));
  const videos = project.videos ?? [];
  for (const video of videos) {
    if (!/^[A-Za-z0-9_-]{11}$/.test(video.id)) throw new Error(`Invalid video ID for ${project.slug}`);
  }
  return page({ route: projectPath(project), pageTitle: `${project.title} | ${profile.name}`, summary: project.description,
    share: { path: `/assets/media/${file}`, width, height, alt: cover.alt },
    schema: { '@context': 'https://schema.org', '@type': 'CreativeWork', name: project.title, description: project.description, url, image: siteLink(`/assets/media/${file}`), creator: { '@type': 'Person', '@id': siteLink('/#kacper'), name: profile.name } },
    main: pagesFor.project(project),
  });
}

const slugs = new Set();
for (const project of published) {
  if (project.clip) files.add(`assets/clips/${project.clip}`);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(project.slug) || slugs.has(project.slug)) throw new Error(`Invalid or duplicate project slug: ${project.slug}`);
  if (!project.images?.length) throw new Error(`Public project needs media: ${project.slug}`);
  slugs.add(project.slug);
}

const pages = new Map([['index.html', homePage()], ['projects/index.html', collectionPage()]]);
for (const project of published) pages.set(`projects/${project.slug}/index.html`, projectPage(project));
pages.set('404.html', page({ route: '/404.html', pageTitle: `Page not found | ${profile.name}`, summary: 'This portfolio page could not be found.', noindex: true, main: pagesFor.notFound() }));
const routes = ['/', '/projects/', ...published.map(projectPath)];
pages.set('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${routes.map(route => `  <url><loc>${siteLink(route)}</loc></url>`).join('\n')}\n</urlset>\n`);
pages.set('robots.txt', `User-agent: *\nAllow: ${sitePath('/')}\nSitemap: ${siteLink('/sitemap.xml')}\n`);
pages.set('.nojekyll', '');
for (const cv of cvs) files.add(`cv/${cv.file}`);

const stage = mkdtempSync(join(root, '.portfolio-build-'));
try {
  for (const [name, html] of pages) {
    const target = join(stage, name);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, html);
  }
  for (const name of files) {
    const target = join(stage, name);
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(join(root, name), target);
  }
  if (resolve(output) !== join(root, 'dist') || dirname(stage) !== root) throw new Error('Unexpected build directory');
  rmSync(output, { recursive: true, force: true });
  renameSync(stage, output);
} finally {
  rmSync(stage, { recursive: true, force: true });
}
console.log(`Built ${routes.length} public routes, ${files.size} assets and ${cvs.length} CV downloads in dist/.`);

if (publish) {
  const projectsDirectory = join(root, 'projects');
  if (existsSync(projectsDirectory)) {
    for (const directory of readdirSync(projectsDirectory, { withFileTypes: true })) {
      const file = `projects/${directory.name}/index.html`;
      const target = join(root, file);
      if (directory.isDirectory() && !pages.has(file) && existsSync(target) && readFileSync(target, 'utf8').includes('<!-- Generated by build.mjs.')) {
        rmSync(target);
      }
    }
  }
  for (const [file, html] of pages) {
    const target = join(root, file);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, html);
  }
  console.log('Updated the generated pages published from the main branch root.');
}
