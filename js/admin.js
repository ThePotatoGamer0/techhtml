async function init_admin() {
    const tbody = document.querySelector('.admin-table tbody');
    if (!tbody) return;

    let db;
    try {
        db = await initDb();
    } catch {
        tbody.innerHTML = '<tr><td colspan="8">Unable to load bookings right now.</td></tr>';
        return;
    }

    const users = new Map(db.users.map(user => [user.userID, user]));
    const events = new Map(db.events.map(event => [event.eventID, event]));

    const orders = [...db.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const rows = orders.map(order => {
        const user = users.get(order.userID);
        const event = events.get(order.eventID);
        const booked = new Date(order.createdAt).toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
        const total = event ? event.price * order.quantity : null;

        return `
            <tr>
                <td>OA-${String(order.orderID).padStart(6, '0')}</td>
                <td>${user ? `${user.firstName} ${user.lastName}` : 'Unknown user'}</td>
                <td>${user ? user.email : '&mdash;'}</td>
                <td>${event ? event.artist : 'Unknown event'}</td>
                <td>${event ? event.date : '&mdash;'}</td>
                <td>${order.quantity}</td>
                <td>${total !== null ? `&#163;${total.toFixed(2)}` : '&mdash;'}</td>
                <td>${booked}</td>
            </tr>
        `;
    });

    while (rows.length < 16) {
        rows.push('<tr><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>');
    }

    tbody.innerHTML = rows.join('');
}

init_admin();
