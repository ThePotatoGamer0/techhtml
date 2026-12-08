async function init_cart() {
    const summary = document.getElementById('cart-summary');
    const subtitle = document.getElementById('order-subtitle');
    if (!summary) return;

    let cart = [];
    try {
        cart = JSON.parse(localStorage.getItem('oa_cart')) || [];
    } catch {
        cart = [];
    }

    if (cart.length === 0) {
        const params = new URLSearchParams(window.location.search);
        const artistParam = params.get('artist') || params.get('Artist');
        const quantity = Math.max(1, parseInt(params.get('quantity'), 10) || 1);
        if (artistParam) {
            cart = [{ artist: artistParam, quantity }];
        }
    }

    if (cart.length === 0) {
        if (subtitle) subtitle.textContent = 'Your cart is currently empty.';
        summary.innerHTML = '<p>No order details found. <a href="upcoming.html">Browse upcoming shows</a>.</p>';
        return;
    }

    const res = await fetch('./data/products.json');
    const products = await res.json();

    let grandTotal = 0;
    let totalTickets = 0;

    const itemsHtml = cart.map(item => {
        const product = products.find(p => p.name.toLowerCase() === item.artist.toLowerCase());
        const price = product ? product.price : 0;
        const image = product ? product.image : './img/headerbg.jpg';
        const lineTotal = price * item.quantity;

        grandTotal += lineTotal;
        totalTickets += item.quantity;

        return `
            <div class="product">
                <img src="${image}" alt="${item.artist}">
                <h2>${item.artist}</h2>
                <p>Ticket Price: &#163;${price.toFixed(2)}</p>
                <p>Quantity: ${item.quantity}</p>
                <p><strong>Subtotal: &#163;${lineTotal.toFixed(2)}</strong></p>
            </div>
        `;
    }).join('');

    const ref = `OA-${Math.floor(100000 + Math.random() * 900000)}`;

    if (subtitle) {
        subtitle.textContent = `Paid £${grandTotal.toFixed(2)} via Link • Ref: ${ref}`;
    }

    summary.innerHTML = `
        <div class="order-items">${itemsHtml}</div>
        <div class="order-total">
            <div>
                <h3>Grand Total: &#163;${grandTotal.toFixed(2)}</h3>
                <p style="margin: 4px 0 0; color: var(--text-muted);">Order Reference: <strong>${ref}</strong> (Paid via Link)</p>
            </div>
            <a href="upcoming.html" class="button_1">Back to Upcoming</a>
        </div>
    `;

    localStorage.removeItem('oa_cart');
}

init_cart();