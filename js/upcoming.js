let events = [];
let currentIndex = 0;
let quantity = 1;

async function getEvents() {
    if (events.length > 0) return events;
    const db = await initDb();
    events = db.events.slice(0, 5);
    return events;
}

function setCurrentArtist(index) {
    currentIndex = index;
    quantity = 1;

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

    const albums = event.albums || [{ title: event.album, image: event.image }];

    container.innerHTML = albums.map(album => `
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
                <button type="button" class="btn btn-sm view-btn" data-index="${currentIndex}">View</button>
            </div>
        </article>
    `).join('');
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

    window.location.href = `purchase/?${params}`;
}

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

    const trigger = e.target.closest('.event-btn, .view-btn');
    if (trigger) {
        setCurrentArtist(Number(trigger.dataset.index));

        if (trigger.classList.contains('view-btn')) {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    }
});

async function init_upcoming() {
    const container = document.getElementById('event-cards');
    if (!container) return;

    try {
        await getEvents();

        const params = new URLSearchParams(window.location.search);
        const artist = (params.get('artist') || '').trim().toLowerCase();
        const savedIndex = artist
            ? events.findIndex(event => event.artist.toLowerCase() === artist)
            : -1;

        if (savedIndex >= 0) {
            setCurrentArtist(savedIndex);
        } else {
            renderAll();
        }
    } catch {
        container.innerHTML = '<p>Unable to load events right now. Please try again.</p>';
    }
}

init_upcoming();
