// Behaviour of the pages around the homepage. Everything here is an extra: the pages read and link without it.
const root = document.documentElement, calm = root.hasAttribute('data-calm');

/* Animations can be switched off here or on the homepage; both share the choice. */
const toggle = document.querySelector('.motion-toggle');
toggle.textContent = calm ? 'Turn on animations' : 'Turn off animations';
toggle.hidden = false;
toggle.addEventListener('click', () => {
    const choice = calm ? 'on' : 'off';
    // A ?motion=… left in the address would undo the choice after the reload, so it goes first.
    try { localStorage.setItem('motion', choice); history.replaceState(null, '', location.pathname); location.reload(); } catch { location.search = `?motion=${choice}`; }
});

/* The ball sticks to the middle of the screen in CSS; this turns it and drops it into the last hole. */
const track = document.querySelector('.track');
if (track) {
    const ball = track.querySelector('.ball');
    const roll = () => {
        const { top, height } = ball.getBoundingClientRect();
        const left = track.getBoundingClientRect().bottom - 20 - (top + height / 2);
        const drop = Math.min(1, Math.max(0, 1 - left / 34));
        ball.style.transform = `translateY(${drop * 7}px) rotate(${calm ? 0 : scrollY / 20}rad) scale(${1 - drop * .45})`;
    };
    addEventListener('scroll', roll, { passive: true });
    addEventListener('resize', roll);
    roll();
}

/* Gameplay clips play only while they are on screen. */
if (!calm && !navigator.connection?.saveData) {
    for (const video of document.querySelectorAll('.shot video')) {
        video.addEventListener('playing', () => video.classList.add('on'));
        new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return video.pause();
            if (!video.src) { video.muted = true; video.src = video.dataset.src; }
            video.play().catch(() => {});
        }, { threshold: .4 }).observe(video);
    }
}

const filters = document.querySelector('.filters');
if (filters) {
    const cards = [...document.querySelectorAll('[data-categories]')];
    const status = document.querySelector('.results-count');
    const filterProjects = () => {
        const selected = filters.querySelector(':checked').value;
        let visible = 0;
        for (const card of cards) {
            card.hidden = selected !== 'all' && !card.dataset.categories.split(' ').includes(selected);
            if (!card.hidden) visible += 1;
        }
        status.textContent = `${visible} ${visible === 1 ? 'project' : 'projects'}`;
    };
    filters.hidden = false;
    filters.addEventListener('change', filterProjects);
    window.addEventListener('pageshow', filterProjects);
    filterProjects();
}

/* YouTube loads only after the visitor asks for the video. */
for (const card of document.querySelectorAll('[data-video-id]')) {
    const play = card.querySelector('[data-play-video]');
    play.hidden = false;
    play.addEventListener('click', () => {
        const player = document.createElement('iframe');
        player.title = card.dataset.videoTitle;
        player.src = `https://www.youtube-nocookie.com/embed/${card.dataset.videoId}?autoplay=1`;
        player.referrerPolicy = 'strict-origin-when-cross-origin';
        player.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
        player.allowFullscreen = true;
        card.querySelector('.shot').replaceChildren(player);
        player.focus();
        play.remove();
    });
}
