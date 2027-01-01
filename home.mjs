// Renders the homepage. golf.js brings it to life; golf.css styles it.
export const face = `<svg viewBox="0 0 20 20" shape-rendering="crispEdges" aria-hidden="true"><path fill="#17301c" d="M6 0h8v1h2v1h2v2h1v2h1v8h-1v2h-1v2h-2v1h-2v1H6v-1H4v-1H2v-2H1v-2H0V6h1V4h1V2h2V1h2z"/><path fill="#fff" d="M6 1h8v1h2v2h2v2h1v8h-1v2h-2v2h-2v1H6v-1H4v-2H2v-2H1V6h1V4h2V2h2z"/><path fill="#d5d9cf" d="M4 16h2v1h8v-1h2v2h-2v1H6v-1H4z"/><path fill="#17301c" d="M6 6h2v3H6zM12 6h2v3h-2zM5 11h1v1h1v1h6v-1h1v-1h1v2h-1v1h-1v1H7v-1H6v-1H5z"/></svg>`;
const mower = `<svg viewBox="0 0 28 28" shape-rendering="crispEdges"><path fill="#17301c" d="M2 4h5v6h5v2h2V7h-3V5h7v2h-2v4h3V6h4v5h3v1h1v8h-1v4h-1v1h-1v1h-4v-1h-1v-1h-1v-1h-3v1h-1v1h-1v1H5v-1H3v-1H2v-2H1v-6h1v-3h1v-2H2z"/><path fill="#b3222b" d="M3 5h3v6h6v2H4V9H3z"/><path fill="#ffd869" d="M15 12h11v7h-3v-1h-5v2h-4v-3h-1v-2h-2v-1h4zM4 14h6v1H4z"/><path fill="#fff3b8" d="M15 12h10v1H15z"/><path fill="#d99a1f" d="M14 18h4v2h-4zM23 18h3v1h-3z"/><path fill="#d5d9cf" d="M20 7h2v4h-2z"/><path fill="#17301c" d="M18 14h2v3h-2zM22 14h2v3h-2z"/><path fill="#3d5a43" d="M5 16h5v1h1v1h1v5h-1v1h-1v1H5v-1H4v-1H3v-5h1v-1h1zM19 20h4v1h1v3h-1v1h-4v-1h-1v-3h1z"/><path fill="#fff9e8" d="M6 19h3v3H6zM20 22h2v1h-2z"/><path fill="#d5d9cf" d="M13 21h4v1h-4z"/></svg>`;
const hands = `<svg viewBox="-24 -24 48 48" aria-hidden="true"><circle r="23" fill="#fff9e8"/><path stroke="#17301c" stroke-width="3" d="M0-20v5M0 15v5M-20 0h5M15 0h5"/><path stroke="#17301c" stroke-width="2" d="M10-17.3l-1.5 2.6M17.3-10l-2.6 1.5M17.3 10l-2.6-1.5M10 17.3l-1.5-2.6M-10 17.3l1.5-2.6M-17.3 10l2.6-1.5M-17.3-10l2.6 1.5M-10-17.3l1.5 2.6"/><path id="hand" stroke="#d9343c" stroke-width="3" d="M0 5v-20"/><circle r="3" fill="#17301c"/></svg>`;
export const flag = label => `<svg class="flag" viewBox="0 0 62 118" aria-hidden="true"><path fill="#fff3e6" d="M0 0h6v118H0z"/><g class="cloth"><path fill="#d9343c" d="M6 4h28v5h22v5h-8v16h8v5H34v5H6z"/>${label ? `<text x="14" y="28">${label}</text>` : ''}</g></svg>`;
const letters = word => [...word].map(letter => `<span>${letter}</span>`).join('');

export function projectParts({ image, external, escape, path }) {
  // The one thing to do with a project (play it, download it, open it) comes before reading about it.
  function actions(project) {
    const main = project.links?.find(link => link.action), name = escape(project.title);
    return `<div class="actions">${main ? external(main.action, main.url, 'open').replace('</a>', `<span class="sr">: ${name}</span></a>`) : ''}<a class="open${main ? ' quiet' : ''}" href="${path(`/projects/${project.slug}/`)}" data-open="${project.slug}">Project details<span class="sr"> for ${name}</span></a></div>`;
  }
  // golf.js loads the clip once the card is on screen; without it the screenshot stays.
  const shot = (project, sizes, options) => `<div class="shot">${image(project.images[0], sizes, options)}${project.clip ? `<video data-src="${path(`/assets/clips/${project.clip}`)}" width="960" height="540" muted loop playsinline preload="none" tabindex="-1" aria-hidden="true"></video>` : ''}</div>`;
  return { actions, shot };
}

export function renderHome({ content, projects, cvs, image, external, escape, path }) {
  const { profile, freelance, testimonials, skills, experience } = content;
  const list = (items, className = '') => `<ul${className ? ` class="${className}"` : ''}>${items.map(item => `<li>${escape(item)}</li>`).join('')}</ul>`;
  const { actions, shot } = projectParts({ image, external, escape, path });
  const review = ({ quote, avatar, name, country, rating }, className = '') => `<figure class="shout${className}"><blockquote>${escape(quote)}</blockquote><figcaption>${image({ id: avatar, alt: '' }, '44px')}<span>${escape(name)}, ${escape(country)}<br>${rating} out of 5 on Fiverr</span></figcaption></figure>`;
  const holes = projects.filter(project => project.featured), others = projects.filter(project => !project.featured);
  const early = testimonials.find(item => item.early);

  // The sheets of paper the ball knocks into the air. Each one carries a real fact about the project.
  function papers(project) {
    const [judges, voting] = project.achievements;
    const prize = (place, text) => `<div class="paper prize"><b>${place}</b>${escape(text.replace(place, '').trim())}</div>`;
    const colours = ['#ffe06a', '#ffb9ae', '#cdea87', '#a5d3f0', '#ffe06a'];
    const notes = project.jamComments.entries.slice(0, 5).map((entry, index) => `<div class="paper sticky" style="--p:${colours[index]}"><p>“${escape(entry.quote)}”</p>${external(entry.author, entry.url)}</div>`);
    const photo = `<div class="paper photo"><div>${image({ id: project.images[0].id, alt: 'An Office Fools coworker waiting to talk' }, '(min-width: 800px) 45vw, 90vw').replace('<img', '<img class="close" draggable="false"')}</div></div>`;
    const sheets = [photo, prize('7th', judges), notes[0], `<div class="paper wide"><p>${escape(project.details[0])}</p></div>`, notes[1], notes[2], notes[3], prize('8th', voting), notes[4]];
    return `<div class="office"><div class="office-bar"><button class="btn" id="throw" type="button">Throw the papers up</button><p>Stop time while they fly. Then drag a sheet, throw it, or <span class="for-mouse">click</span><span class="for-touch">tap</span> it to read.</p></div><div class="papers">${sheets.join('')}</div></div>`;
  }

  function sheet(project) {
    const facts = [['Type', project.label], ['Status', project.status], ['Role', project.role], ['Built with', project.technologies.join(', ')]].filter(([, value]) => value);
    const videos = (project.videos ?? []).map(video => ({ label: `Watch: ${video.title}`, url: `https://www.youtube.com/watch?v=${video.id}` }));
    const links = [...(project.links ?? []), ...videos];
    return `<template id="sheet-${project.slug}"><button class="sheet-close" type="button" autofocus>Close</button>
    <div class="sheet-shot">${image(project.images[0], '(min-width: 900px) 860px, 100vw', { eager: true })}</div>
    <div class="sheet-body">
      <div><h2 id="sheet-title">${escape(project.title)}</h2>
        <p class="sheet-lead">${escape(project.description)}</p>
        ${project.details.map(text => `<p>${escape(text)}</p>`).join('')}
        ${project.achievements ? list(project.achievements, 'sheet-wins') : ''}
        ${links.length ? `<p class="sheet-links">${links.map(({ label, url }) => external(label, url)).join('')}</p>` : ''}</div>
      <dl>${facts.map(([term, value]) => `<div><dt>${term}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl>
      ${project.jamComments ? `<section class="sheet-comments"><h3>Jam comments</h3><ul>${project.jamComments.entries.map(entry => `<li><p>“${escape(entry.quote)}”</p>${external(entry.author, entry.url)}</li>`).join('')}</ul></section>` : ''}
    </div></template>`;
  }

  const [firstName, lastName] = profile.name.split(' ');
  return `<main id="top">
<section class="green">
  <nav aria-label="Main"><a href="#${projects[0].slug}">Projects</a><a href="#experience">Experience</a><a href="#about">About</a><a href="#contact">Contact</a></nav>
  <h1 aria-label="${escape(profile.name)}"><i aria-hidden="true">${letters(firstName)}</i><i aria-hidden="true">${letters(lastName)}</i></h1>
  <div class="hole" id="target">${flag('')}</div>
  <div class="rail"></div>
  <div class="mown"></div><div class="keeper" aria-hidden="true">${mower}</div>
  <div class="board"><p class="role">${escape(profile.role)}</p><p>${escape(profile.intro)}</p><div class="row"><a class="btn" href="#${projects[0].slug}">View projects</a><span id="strokes" role="status">${escape(profile.availability)}</span></div><p class="tip" aria-hidden="true"></p></div>
  <button class="motion motion-on" type="button">Turn on animations</button>
  <button class="again" id="again" type="button" hidden>Play again</button>
  <svg class="aim" aria-hidden="true"><path/></svg>
  <div class="ball" id="putt">${face}</div><div class="grip" aria-hidden="true"></div>
  <p class="tip" aria-hidden="true"></p>
</section>
<div class="course" id="projects">
  <svg aria-hidden="true"><defs><pattern id="checker" width="88" height="88" patternUnits="userSpaceOnUse"><path fill="#b6da5b" d="M0 0h88v88H0z"/><path fill="#8fc649" d="M0 0h44v44H0zM44 44h44v44H44z"/></pattern></defs>
    <g fill="none" stroke-linecap="round"><path stroke="#b98a14" stroke-opacity=".35" stroke-width="146" transform="translate(0 12)"/><path stroke="#fff3e6" stroke-width="142"/><path stroke="#d9343c" stroke-width="142" stroke-dasharray="18 18" stroke-linecap="butt"/><path stroke="url(#checker)" stroke-width="114"/></g></svg>
  ${holes.map((project, index) => `<article class="pit${index % 2 ? ' flip' : ''}" id="${project.slug}"><div class="cup" data-stop><div class="hole">${flag(index + 1)}</div></div>
    <div class="card">${shot(project, '(min-width: 800px) 58vw, 100vw')}<div class="card-text"><h2>${escape(project.title)}</h2><div><p>${escape(project.description)}</p><p class="facts">${escape(project.label)}. ${escape(project.technologies.join(', '))}</p></div>${actions(project)}</div></div>${project.slug === 'office-fools' ? papers(project) : ''}</article>${project.commercial && early ? `\n  ${review(early, ' early')}` : ''}`).join('\n  ')}
  <section class="club" id="more" data-via="50"><h2>More projects</h2><div class="shelf">${others.map(project => `<article class="mini" id="${project.slug}">${shot(project, '(min-width: 1000px) 27vw, (min-width: 800px) 42vw, 34vw')}<div><h3>${escape(project.title)}</h3><p>${escape(project.description)}</p><p class="facts">${escape(project.label)}. ${escape(project.technologies.join(', '))}</p></div>${actions(project)}</article>`).join('')}</div></section>
  <section class="club" id="experience" data-via="30"><h2>${escape(freelance.role)}</h2><div class="duo"><p>${escape(freelance.summary)}</p>${list(freelance.responsibilities)}</div></section>
  <div class="gallery" id="testimonials" data-via="72">${testimonials.filter(item => item !== early).map(item => review(item)).join('')}</div>
  <section class="club" id="skills" data-via="26"><h2>Technical skills</h2><table class="score"><tbody>${skills.map(group => `<tr><th scope="row">${escape(group.title)}</th><td>${list(group.items)}</td></tr>`).join('')}</tbody></table></section>
  <section class="club" id="about" data-via="74"><h2>About me</h2><div class="duo"><div>${profile.about.map(text => `<p>${escape(text)}</p>`).join('')}</div><div class="jobs">${experience.map(job => `<h3>${escape(job.employer)}</h3><p>${escape(job.role)}${job.period ? `, ${escape(job.period)}` : ''}. ${escape(job.details)}</p>`).join('')}</div></div></section>
  <div class="last-cup" data-stop><div class="hole" style="left:50%;top:50%">${flag('')}</div></div>
  <section class="club last" id="contact"><h2>Get in touch</h2><div class="duo"><p>${escape(profile.contactIntro)}</p></div><a class="mail" href="mailto:${escape(profile.email)}">${escape(profile.email)}</a>
    <div class="links">${external('LinkedIn', profile.links.linkedin)}${external('GitHub', profile.links.github)}${external('Fiverr', profile.links.fiverr)}${cvs.map(cv => `<a href="${path(`/cv/${cv.file}`)}" download>${escape(cv.title)}</a>`).join('')}</div>
    <button class="motion motion-off" type="button">Turn off animations</button></section>
  <div class="ball" id="roller" aria-hidden="true">${face}</div>
</div>
</main>
<div class="tint" aria-hidden="true"></div>
<div class="dock"><button class="watch" type="button">${hands}<span class="watch-label">Stop time</span><kbd>Space</kbd></button></div>
<dialog class="sheet" aria-labelledby="sheet-title"></dialog>
${projects.map(sheet).join('\n')}`;
}
