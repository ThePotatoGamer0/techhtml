async function init_cart() {
    const summary = document.getElementById('cart-summary');
    const subtitle = document.getElementById('order-subtitle');
    if (!summary) return;

    let db;
    try {
        db = await initDb();
    } catch {
        summary.innerHTML = '<p>Unable to load your order right now. Please try again.</p>';
        return;
    }

    const lastOrderID = Number(localStorage.getItem('oa_last_order'));
    let order = db.orders.find(entry => entry.orderID === lastOrderID);
    let event = order ? db.events.find(entry => entry.eventID === order.eventID) : null;

    if (!order) {
        const params = new URLSearchParams(window.location.search);
        const artistParam = params.get('artist') || params.get('Artist');
        const quantity = Math.max(1, parseInt(params.get('quantity'), 10) || 1);

        if (artistParam) {
            event = db.events.find(entry => entry.artist.toLowerCase() === artistParam.toLowerCase());
            if (event) {
                order = {
                    orderID: null,
                    userID: 1,
                    eventID: event.eventID,
                    quantity,
                    createdAt: new Date().toISOString()
                };
            }
        }
    }

    if (!order || !event) {
        if (subtitle) subtitle.textContent = 'Your cart is currently empty.';
        summary.innerHTML = '<p>No order details found. <a href="upcoming/">Browse upcoming shows</a>.</p>';
        return;
    }

    const ref = order.orderID
        ? `OA-${String(order.orderID).padStart(6, '0')}`
        : `OA-${Math.floor(100000 + Math.random() * 900000)}`;
    const lineTotal = event.price * order.quantity;
    const user = db.users.find(entry => entry.userID === order.userID);

    if (subtitle) {
        subtitle.textContent = `Paid \u00A3${lineTotal.toFixed(2)} via Link \u2022 Ref: ${ref}`;
    }

    summary.innerHTML = `
        <div class="order-items">
            <article class="order-item">
                <img src="${event.image}" alt="${event.artist}">
                <div class="order-item-body">
                    <h3>${event.artist}</h3>
                    <p>Ticket price: &#163;${event.price.toFixed(2)}</p>
                    <p>Quantity: ${order.quantity}</p>
                    <p class="order-item-total">Subtotal: &#163;${lineTotal.toFixed(2)}</p>
                </div>
            </article>
        </div>
        <div class="order-total">
            <div>
                <h3>Grand Total: &#163;${lineTotal.toFixed(2)}</h3>
                <p>Order Reference: <strong>${ref}</strong> (Paid via Link)</p>
                <p>Booked by: ${user ? `${user.firstName} ${user.lastName}` : 'Guest'}</p>
            </div>
            <a href="upcoming/" class="btn">Back to Upcoming</a>
        </div>
    `;
}

init_cart();
