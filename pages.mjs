// Renders the pages around the homepage: the project list, one page per project and the 404 page.
// golf.css holds the shared pieces, style.css the layout of these pages, JavaScript.js their behaviour.
import { face, flag, projectParts } from './home.mjs';

export function createPages({ profile, projects, image, external, escape, path }) {
  const { actions, shot } = projectParts({ image, external, escape, path });
  const quiet = (label, url) => external(label, url, 'open quiet');

  function header(route) {
    const nav = [['Projects', '/projects/'], ['Experience', '/#experience'], ['About', '/#about'], ['Contact', '/#contact']];
    const current = href => route === href ? ' aria-current="page"' : route.startsWith(href) ? ' aria-current="true"' : '';
    return `<header class="site-head"><a class="brand" href="${path('/')}">${escape(profile.name)}</a><nav aria-label="Main">${nav.map(([label, href]) => `<a href="${path(href)}"${current(href)}>${label}</a>`).join('')}</nav></header>`;
  }

  const footer = () => `<footer class="site-foot"><p>${escape(profile.name)}, ${escape(profile.role)}</p><div>${external('GitHub', profile.links.github, '')}${external('LinkedIn', profile.links.linkedin, '')}${external('Fiverr', profile.links.fiverr, '')}<button class="motion-toggle" type="button" hidden></button></div></footer>`;

  // Every page starts on the grass. The fairway leaves from this hole and ends at the one below.
  const tee = (title, note, label = '') => `<section class="tee"><h1>${escape(title)}</h1><div class="note">${note}</div><div class="hole" aria-hidden="true">${flag(label)}</div></section>`;
  const run = (content, label = '') => `<div class="run"><div class="lane" aria-hidden="true"><div class="hole">${flag(label)}</div><div class="track"><div class="ball">${face}</div></div></div>${content}</div>`;
  const facts = project => `<p class="facts">${escape(project.label)}. ${escape(project.technologies.join(', '))}</p>`;

  function collection({ filters, categories }) {
    const controls = filters.length ? `<fieldset class="filters" hidden><legend class="sr">Filter projects</legend>${[['all', 'All'], ...filters].map(([id, label], index) => `<label><input type="radio" name="project-filter" value="${id}"${index ? '' : ' checked'}><span>${escape(label)}</span></label>`).join('')}</fieldset>` : '';
    const tiles = projects.map(project => `<article class="card tile" data-categories="${categories(project).join(' ')}">${shot(project, '(min-width: 1100px) 29vw, (min-width: 700px) 44vw, 90vw')}<h2>${escape(project.title)}</h2><p>${escape(project.description)}</p>${facts(project)}${actions(project)}</article>`);
    return tee('Projects', `<p>Unity games, Unreal Engine prototypes and web applications, including paid client work.</p>${controls}<p class="results-count" role="status">${projects.length} projects</p>`)
      + run(`<div class="tiles">${tiles.join('')}</div><section class="card next"><div><h2>Get in touch</h2><p>${escape(profile.contactIntro)}</p><div class="actions"><a class="open" href="${path('/#contact')}">Contact</a></div></div></section>`);
  }

  function video(project, { id, title, embed }) {
    const url = `https://www.youtube.com/watch?v=${id}`, still = image({ ...project.images[0], alt: '' }, '(min-width: 1100px) 60vw, 90vw');
    return embed === false ? `<div class="video"><div class="shot">${still}</div><div class="actions">${external('Watch on YouTube', url, 'open')}</div></div>`
      : `<div class="video" data-video-id="${id}" data-video-title="${escape(title)}"><div class="shot">${still}</div><div class="actions"><button type="button" class="open" data-play-video hidden>Play video</button>${quiet('Watch on YouTube', url)}</div></div>`;
  }

  function project(item) {
    const index = projects.indexOf(item), nextIndex = (index + 1) % projects.length, next = projects[nextIndex], { caption } = item.images[0];
    const main = item.links?.find(link => link.action), links = (item.links ?? []).filter(link => link !== main);
    const buttons = [main && external(main.action, main.url, 'open'), ...links.map(({ label, url }) => quiet(label, url)), item.commercial && `<a class="open quiet" href="${path('/#experience')}">Freelance experience</a>`].filter(Boolean);
    const details = [['Type', item.label], ['Status', item.status], ['My role', item.role], ['Built with', item.technologies.join(', ')]].filter(([, value]) => value);
    const sections = [
      `<figure class="card cover">${shot(item, '(min-width: 800px) 68vw, 92vw', { eager: true, priority: true })}${caption ? `<figcaption>${escape(caption)}</figcaption>` : ''}</figure>`,
      `<section class="club" aria-labelledby="overview"><h2 id="overview">Project overview</h2><div class="duo"><div>${item.details.map(text => `<p>${escape(text)}</p>`).join('')}${item.achievements ? `<ul>${item.achievements.map(text => `<li>${escape(text)}</li>`).join('')}</ul>` : ''}</div><dl>${details.map(([term, value]) => `<div><dt>${term}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl></div></section>`,
      ...item.images.slice(1).map(picture => `<figure class="card extra">${image(picture, '(min-width: 800px) 56vw, 92vw')}${picture.caption ? `<figcaption>${escape(picture.caption)}</figcaption>` : ''}</figure>`),
      item.videos?.length && `<section class="club" aria-labelledby="video"><h2 id="video">Development video</h2>${item.videos.map(entry => video(item, entry)).join('')}</section>`,
      item.jamComments && `<section class="club" id="jam-comments" aria-labelledby="comments"><h2 id="comments">Jam comments</h2><p class="intro">Short quotes from players who commented on the April Fools’ Day Jam 3 submission.</p><ul class="notes">${item.jamComments.entries.map(({ author, url, quote }) => `<li class="paper sticky"><blockquote cite="${escape(url)}">“${escape(quote)}”</blockquote>${external(author, url, '')}</li>`).join('')}</ul><div class="actions">${quiet('Read the full discussion on itch.io', item.jamComments.url)}</div></section>`,
      `<section class="card next">${image({ ...next.images[0], alt: '' }, '(min-width: 800px) 28vw, 92vw')}<div><h2>${escape(next.title)}</h2><p>${escape(next.description)}</p><div class="actions"><a class="open" href="${path(`/projects/${next.slug}/`)}">Next project<span class="sr">: ${escape(next.title)}</span></a><a class="open quiet" href="${path('/projects/')}">All projects</a></div></div></section>`,
    ].filter(Boolean);
    return tee(item.title, `<p>${escape(item.description)}</p>${facts(item)}${buttons.length ? `<div class="actions">${buttons.join('')}</div>` : ''}`, index + 1) + run(sections.join('\n'), nextIndex + 1);
  }

  const notFound = () => `<div class="lost">${tee('Page not found', `<p>This ball went off the course: there is no page at this address.</p><div class="actions"><a class="open" href="${path('/projects/')}">Browse projects</a><a class="open quiet" href="${path('/')}">Home</a></div>`)}<div class="ball" aria-hidden="true">${face}</div></div>`;

  return { header, footer, collection, project, notFound };
}
