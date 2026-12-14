const DB_KEY = 'oa_arena_db';
const DB_VERSION = 10;
let cachedDb = null;

const seedUsers = [
    {
        userID: 1,
        email: 'demo@openarena.com',
        phoneNumber: '07700 900001',
        firstName: 'Demo',
        lastName: 'Customer',
        dateOfBirth: '1998-05-14',
        createdAt: '2025-09-01T09:00:00.000Z'
    },
    {
        userID: 2,
        email: 'admin@openarena.com',
        phoneNumber: '07700 900002',
        firstName: 'Ava',
        lastName: 'Admin',
        dateOfBirth: '1990-02-20',
        createdAt: '2025-01-01T09:00:00.000Z'
    },
    {
        userID: 3,
        email: 'noah.thompson@example.com',
        phoneNumber: '07700 900003',
        firstName: 'Noah',
        lastName: 'Thompson',
        dateOfBirth: '1996-11-02',
        createdAt: '2025-10-12T16:30:00.000Z'
    },
    {
        userID: 4,
        email: 'mia.campbell@example.com',
        phoneNumber: '07700 900004',
        firstName: 'Mia',
        lastName: 'Campbell',
        dateOfBirth: '2000-07-23',
        createdAt: '2025-11-05T11:45:00.000Z'
    },
    {
        userID: 5,
        email: 'leo.oneill@example.com',
        phoneNumber: '07700 900005',
        firstName: 'Leo',
        lastName: "O'Neill",
        dateOfBirth: '1993-03-30',
        createdAt: '2026-01-20T13:10:00.000Z'
    }
];

const seedOrders = [
    { orderID: 1, userID: 3, eventID: 1, quantity: 2, createdAt: '2026-01-12T10:15:00.000Z' },
    { orderID: 2, userID: 4, eventID: 2, quantity: 4, createdAt: '2026-01-18T14:40:00.000Z' },
    { orderID: 3, userID: 5, eventID: 3, quantity: 1, createdAt: '2026-02-02T09:05:00.000Z' },
    { orderID: 4, userID: 3, eventID: 4, quantity: 2, createdAt: '2026-02-09T18:25:00.000Z' },
    { orderID: 5, userID: 1, eventID: 5, quantity: 3, createdAt: '2026-02-14T12:00:00.000Z' },
    { orderID: 6, userID: 4, eventID: 1, quantity: 1, createdAt: '2026-02-21T20:10:00.000Z' },
    { orderID: 7, userID: 5, eventID: 6, quantity: 2, createdAt: '2026-03-03T15:35:00.000Z' },
    { orderID: 8, userID: 3, eventID: 7, quantity: 2, createdAt: '2026-03-11T11:50:00.000Z' },
    { orderID: 9, userID: 1, eventID: 8, quantity: 1, createdAt: '2026-03-19T17:20:00.000Z' },
    { orderID: 10, userID: 4, eventID: 9, quantity: 3, createdAt: '2026-04-01T08:45:00.000Z' },
    { orderID: 11, userID: 5, eventID: 2, quantity: 1, createdAt: '2026-04-08T19:30:00.000Z' },
    { orderID: 12, userID: 1, eventID: 3, quantity: 2, createdAt: '2026-04-15T10:05:00.000Z' }
];

const seedTicketsLeft = [120, 84, 63, 41, 97, 74, 29, 148, 58];

function readDatabase() {
    try {
        return JSON.parse(localStorage.getItem(DB_KEY));
    } catch {
        return null;
    }
}

function saveDatabase(db) {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
}

function nextId(rows, key) {
    return rows.reduce((max, row) => Math.max(max, row[key]), 0) + 1;
}

function isValidDatabase(db) {
    return (
        db &&
        db.version === DB_VERSION &&
        Array.isArray(db.users) &&
        Array.isArray(db.orders) &&
        Array.isArray(db.events) &&
        db.events.length > 0 &&
        db.events.every(event =>
            event &&
            typeof event.artist === 'string' &&
            typeof event.price === 'number' &&
            typeof event.image === 'string' &&
            typeof event.date === 'string' &&
            (Array.isArray(event.albums) || typeof event.album === 'string')
        )
    );
}

async function initDb() {
    if (cachedDb) return cachedDb;

    const stored = readDatabase();
    if (isValidDatabase(stored)) {
        cachedDb = stored;
        return cachedDb;
    }

    const response = await fetch('./data/products.json');
    if (!response.ok) throw new Error('Unable to load event data.');
    const products = await response.json();

    const events = products.map((product, index) => ({
        eventID: index + 1,
        artist: product.name,
        description: product.tagline,
        date: product.date,
        ticketsLeft: seedTicketsLeft[index] ?? 100,
        price: product.price,
        image: product.image,
        banner: product.banner || null,
        venue: product.venue,
        album: product.album,
        albums: product.albums || []
    }));

    cachedDb = {
        version: DB_VERSION,
        users: seedUsers.map(user => ({ ...user })),
        orders: seedOrders.map(order => ({ ...order })),
        events
    };

    saveDatabase(cachedDb);
    return cachedDb;
}

function createOrder(userID, eventID, quantity) {
    if (!cachedDb) return { ok: false, message: 'The booking database is not ready.' };

    const user = cachedDb.users.find(entry => entry.userID === userID);
    const event = cachedDb.events.find(entry => entry.eventID === eventID);
    const ticketCount = Math.max(1, Math.min(10, Number(quantity) || 1));

    if (!user) return { ok: false, message: 'That user could not be found.' };
    if (!event) return { ok: false, message: 'That event could not be found.' };

    if (event.ticketsLeft < ticketCount) {
        return {
            ok: false,
            message: `Only ${event.ticketsLeft} ticket${event.ticketsLeft === 1 ? '' : 's'} left for ${event.artist}.`
        };
    }

    const order = {
        orderID: nextId(cachedDb.orders, 'orderID'),
        userID,
        eventID,
        quantity: ticketCount,
        createdAt: new Date().toISOString()
    };

    event.ticketsLeft -= ticketCount;
    cachedDb.orders.push(order);
    saveDatabase(cachedDb);

    return { ok: true, order };
}

function findOrCreateUser(details) {
    if (!cachedDb) return { ok: false, message: 'The booking database is not ready.' };

    const email = details.email.trim().toLowerCase();
    let user = cachedDb.users.find(entry => entry.email.toLowerCase() === email);

    if (user) {
        user.firstName = details.firstName.trim();
        user.lastName = details.lastName.trim();
        user.phoneNumber = details.phoneNumber.trim();
        user.dateOfBirth = details.dateOfBirth;
    } else {
        user = {
            userID: nextId(cachedDb.users, 'userID'),
            email: details.email.trim(),
            phoneNumber: details.phoneNumber.trim(),
            firstName: details.firstName.trim(),
            lastName: details.lastName.trim(),
            dateOfBirth: details.dateOfBirth,
            createdAt: new Date().toISOString()
        };
        cachedDb.users.push(user);
    }

    saveDatabase(cachedDb);
    return { ok: true, user };
}

function resetDb() {
    cachedDb = null;
    localStorage.removeItem(DB_KEY);
    localStorage.removeItem('oa_last_order');
}
