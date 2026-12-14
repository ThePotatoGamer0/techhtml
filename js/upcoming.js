let events = [];
let currentIndex = 0;
let quantity = 1;
let sampleAudio = null;
let activeSampleBtn = null;

function stopSample() {
    if (sampleAudio) {
        sampleAudio.pause();
        sampleAudio.currentTime = 0;
    }

    if (activeSampleBtn) {
        activeSampleBtn.classList.remove('playing');
        activeSampleBtn.setAttribute('aria-pressed', 'false');
        activeSampleBtn.querySelector('.sample-label').textContent = 'Play sample';
    }

    activeSampleBtn = null;
}

function toggleSample(button) {
    const source = button.dataset.sample;
    if (!source) return;

    if (activeSampleBtn === button && sampleAudio && !sampleAudio.paused) {
        stopSample();
        return;
    }

    if (!sampleAudio) {
        sampleAudio = new Audio();
        sampleAudio.addEventListener('ended', stopSample);
        sampleAudio.addEventListener('error', () => {
            if (!activeSampleBtn) return;

            const fallback = activeSampleBtn.dataset.fallback;
            if (fallback && sampleAudio.dataset.usingFallback !== 'true') {
                sampleAudio.dataset.usingFallback = 'true';
                sampleAudio.src = fallback;
                sampleAudio.play().catch(() => {});
            }
        });
    }

    stopSample();

    delete sampleAudio.dataset.usingFallback;
    sampleAudio.src = source;
    sampleAudio.play().catch(() => {});

    activeSampleBtn = button;
    button.classList.add('playing');
    button.setAttribute('aria-pressed', 'true');
    button.querySelector('.sample-label').textContent = 'Pause sample';
}

async function getEvents() {
    if (events.length > 0) return events;
    const db = await initDb();
    events = db.events;
    return events;
}

function setCurrentArtist(index) {
    currentIndex = index;
    quantity = 1;
    stopSample();

    const url = new URL(window.location.href);
    url.searchParams.set('artist', events[index].artist);
    window.history.replaceState(null, '', url);

    renderAll();
}

function renderSubnav() {
    const list = document.getElementById('event-list');
    if (!list) return;

    list.innerHTML = events.map((event, index) => `
        <li>
            <button type="button" class="event-btn${index === currentIndex ? ' active' : ''}" data-index="${index}">
                ${event.artist}
            </button>
        </li>
    `).join('');

    const select = document.getElementById('artist-select');
    if (select) {
        select.innerHTML = events.map((event, index) => `
            <option value="${index}">${event.artist}</option>
        `).join('');
        select.value = String(currentIndex);
    }
}

function renderHero() {
    const event = events[currentIndex];
    if (!event) return;

    const bg = document.getElementById('event-hero-bg');
    bg.style.backgroundImage = `url("${event.banner || event.image}")`;
    bg.classList.toggle('is-fallback', !event.banner);

    document.getElementById('event-title').textContent = event.artist;
    document.getElementById('event-tagline').textContent = `\u201C${event.description}\u201D`;
    document.getElementById('event-meta').textContent = `${event.date} \u00B7 ${event.venue}`;
}

function renderCards() {
    const container = document.getElementById('event-cards');
    const event = events[currentIndex];
    if (!container || !event) return;

    const albums = Array.isArray(event.albums) && event.albums.length
        ? event.albums
        : [{ title: event.album, image: event.image }];

    container.innerHTML = albums.map((album, albumIndex) => `
        <article class="event-card">
            <div class="event-card-img">
                ${album.image
                    ? `<img src="${album.image}" alt="${album.title} album artwork">`
                    : `<div class="album-placeholder"><span>${album.title}</span><small>Album art coming soon</small></div>`}
            </div>
            <div class="event-card-body">
                <p class="event-card-date">${event.date} \u00B7 OpenArena</p>
                <h3>${album.title}</h3>
                <p class="event-card-album">${event.artist}</p>
                <div class="event-card-actions">
                    <button type="button" class="btn btn-sm view-btn" data-album-index="${albumIndex}">View</button>
                    ${album.sample
                        ? `<button type="button" class="sample-btn" data-sample="${album.sample}"${album.sampleFallback ? ` data-fallback="${album.sampleFallback}"` : ''} aria-pressed="false" aria-label="Play ${album.title} sample">
                            <svg class="icon-play" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"></path></svg>
                            <svg class="icon-pause" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"></path></svg>
                            <span class="sample-label">Play sample</span>
                        </button>`
                        : ''}
                </div>
            </div>
        </article>
    `).join('');
}

function openAlbumModal(albumIndex) {
    const event = events[currentIndex];
    if (!event) return;

    const albums = Array.isArray(event.albums) && event.albums.length
        ? event.albums
        : [{ title: event.album, image: event.image }];
    const album = albums[albumIndex];
    if (!album) return;

    stopSample();

    const existing = document.getElementById('album-modal');
    if (existing) existing.remove();

    const tracks = Array.isArray(album.tracks) ? album.tracks : [];
    const isSingle = album.type === 'single' || tracks.length <= 1;
    const showTracks = !isSingle && tracks.length > 1;

    const playIcons = `
        <svg class="icon-play" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"></path></svg>
        <svg class="icon-pause" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"></path></svg>
    `;

    const artwork = album.image
        ? `<img src="${album.image}" alt="${album.title} album artwork">`
        : `<div class="album-placeholder"><span>${album.title}</span><small>Album art coming soon</small></div>`;

    const singlePlay = isSingle && album.sample
        ? `<button type="button" class="sample-btn album-modal-sample" data-sample="${album.sample}"${album.sampleFallback ? ` data-fallback="${album.sampleFallback}"` : ''} aria-pressed="false" aria-label="Play ${album.title} sample">
            ${playIcons}
            <span class="sample-label">Play sample</span>
        </button>`
        : '';

    const trackList = showTracks
        ? `<ol class="album-tracklist">
            ${tracks.map((track, index) => `
                <li class="album-track">
                    <span class="track-number">${index + 1}</span>
                    <span class="track-title">${track.title}</span>
                    ${track.sample
                        ? `<button type="button" class="sample-btn track-sample-btn" data-sample="${track.sample}" aria-pressed="false" aria-label="Play ${track.title} sample">
                            ${playIcons}
                            <span class="sample-label">Play sample</span>
                        </button>`
                        : '<span class="track-unavailable">No preview</span>'}
                </li>
            `).join('')}
        </ol>`
        : '';

    const modal = document.createElement('dialog');
    modal.id = 'album-modal';
    modal.className = 'oa-modal album-modal';
    modal.innerHTML = `
        <div class="album-modal-inner">
            <button type="button" class="album-modal-close" aria-label="Close album details">&times;</button>
            <div class="album-modal-top">
                <div class="album-modal-art">${artwork}</div>
                <div class="album-modal-info">
                    <p class="album-modal-kicker">${isSingle ? 'Single' : 'Album'} &#183; ${event.artist}</p>
                    <h2>${album.title}</h2>
                    <p class="album-modal-meta">${event.date} &#183; ${event.venue}</p>
                    ${singlePlay}
                    ${showTracks ? '<p class="album-modal-hint">Pick any track to hear a 30-second preview.</p>' : ''}
                </div>
            </div>
            ${trackList}
        </div>
    `;

    document.body.appendChild(modal);

    modal.querySelector('.album-modal-close').addEventListener('click', () => modal.close());
    modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.close();
    });
    modal.addEventListener('close', () => {
        stopSample();
        modal.remove();
    }, { once: true });

    modal.showModal();
}

function renderQuantity() {
    const value = document.getElementById('qty-value');
    if (value) value.textContent = quantity;
}

function renderAll() {
    renderSubnav();
    renderHero();
    renderCards();
    renderQuantity();
}

async function bookSeats() {
    const event = events[currentIndex];
    if (!event) return;

    if (quantity > event.ticketsLeft) {
        await alert(`Only ${event.ticketsLeft} ticket${event.ticketsLeft === 1 ? '' : 's'} left for ${event.artist}.`);
        return;
    }

    const params = new URLSearchParams({
        event: event.eventID,
        quantity
    });

    const target = new URL(`purchase/?${params}`, document.baseURI).href;

    if (typeof navigateTo === 'function') {
        navigateTo(target);
    } else {
        window.location.href = target;
    }
}

document.addEventListener('change', (e) => {
    if (e.target.id === 'artist-select') {
        setCurrentArtist(Number(e.target.value));
    }
});

document.addEventListener('click', (e) => {
    if (!document.getElementById('event-hero')) return;

    if (e.target.closest('#qty-minus')) {
        quantity = Math.max(1, quantity - 1);
        renderQuantity();
        return;
    }

    if (e.target.closest('#qty-plus')) {
        quantity = Math.min(10, quantity + 1);
        renderQuantity();
        return;
    }

    if (e.target.closest('#book-btn')) {
        bookSeats();
        return;
    }

    const sampleBtn = e.target.closest('.sample-btn');
    if (sampleBtn) {
        toggleSample(sampleBtn);
        return;
    }

    const viewBtn = e.target.closest('.view-btn');
    if (viewBtn) {
        openAlbumModal(Number(viewBtn.dataset.albumIndex));
        return;
    }

    const trigger = e.target.closest('.event-btn');
    if (trigger) {
        setCurrentArtist(Number(trigger.dataset.index));
    }
});

async function init_upcoming() {
    const container = document.getElementById('event-cards');
    if (!container) return;

    if (typeof registerPageCleanup === 'function') {
        registerPageCleanup(stopSample);
    }

    try {
        await getEvents();
        if (!container.isConnected) return;

        const params = new URLSearchParams(window.location.search);
        const artist = (params.get('artist') || '').trim().toLowerCase();
        const savedIndex = artist
            ? events.findIndex(event => event.artist.toLowerCase() === artist)
            : -1;

        if (savedIndex >= 0) {
            setCurrentArtist(savedIndex);
        } else {
            currentIndex = 0;
            quantity = 1;
            renderAll();
        }
    } catch {
        container.innerHTML = '<p>Unable to load events right now. Please try again.</p>';
    }
}

init_upcoming();
