const CART_KEY = 'oa_cart';
let cachedProducts = [];

function getCart() {
    try {
        return JSON.parse(localStorage.getItem(CART_KEY)) || [];
    } catch {
        return [];
    }
}

function saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    updateCartBar();
    renderProductCards();
}

function updateCartBar() {
    const countEl = document.getElementById('cart-count');
    const placeOrderBtn = document.getElementById('place-order-btn');
    if (!countEl || !placeOrderBtn) return;

    const cart = getCart();
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

    countEl.textContent = totalItems === 1 ? '1 item in cart' : `${totalItems} items in cart`;
    placeOrderBtn.disabled = totalItems === 0;
}

function addToCart(event, artistName) {
    event.preventDefault();
    const form = event.target;
    const qtyInput = form.querySelector('input[name="quantity"]');
    const quantity = Math.max(1, parseInt(qtyInput.value, 10) || 1);

    const cart = getCart();
    const existing = cart.find(item => item.artist.toLowerCase() === artistName.toLowerCase());

    if (existing) {
        existing.quantity = quantity;
    } else {
        cart.push({ artist: artistName, quantity });
    }

    saveCart(cart);
}

function removeFromCart(artistName) {
    const cart = getCart().filter(
        item => item.artist.toLowerCase() !== artistName.toLowerCase()
    );
    saveCart(cart);
}

async function placeOrder() {
    const cart = getCart();
    if (cart.length === 0) {
        await alert('Your cart is empty!');
        return;
    }

    const products = await getProducts();
    const grandTotal = cart.reduce((sum, item) => {
        const product = products.find(p => p.name.toLowerCase() === item.artist.toLowerCase());
        return sum + (product ? product.price * item.quantity : 0);
    }, 0);

    const paid = await openLinkCheckoutModal(grandTotal);
    if (paid) {
        window.location.href = 'cart.html';
    }
}

function openLinkCheckoutModal(grandTotal) {
    return new Promise((resolve) => {
        let modal = document.getElementById('oa-link-modal');
        if (modal) modal.remove();

        modal = document.createElement('dialog');
        modal.id = 'oa-link-modal';
        modal.className = 'oa-modal oa-link-dialog';
        modal.innerHTML = `
            <div class="mock-checkout modal-checkout">
                <div class="mock-checkout-header">
                    <span class="link-badge">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                            <path d="M13.5 2L4 14h7l-1.5 8L20 10h-7l.5-8z"/>
                        </svg>
                        link
                    </span>
                    <button type="button" class="link-modal-close" aria-label="Close checkout">&times;</button>
                </div>

                <form id="modal-payment-form" novalidate>
                    <div class="mock-field">
                        <label for="modal-email">Email</label>
                        <input id="modal-email" type="text" placeholder="student@example.ac.uk" value="demo@openarena.uk">
                    </div>

                    <div class="mock-field">
                        <label for="modal-card">Card details</label>
                        <div class="mock-card-row">
                            <input id="modal-card" type="text" placeholder="4242 •••• •••• 4242" maxlength="19">
                            <input id="modal-exp" type="text" placeholder="MM / YY" maxlength="7">
                            <input id="modal-cvc" type="text" placeholder="CVC" maxlength="4">
                        </div>
                    </div>

                    <button type="submit" id="modal-pay-btn" class="link-pay-btn">
                        Pay &#163;${grandTotal.toFixed(2)} with Link
                    </button>
                </form>
            </div>
        `;
        document.body.appendChild(modal);

        let completed = false;
        const form = modal.querySelector('#modal-payment-form');
        const payBtn = modal.querySelector('#modal-pay-btn');
        const closeBtn = modal.querySelector('.link-modal-close');

        closeBtn.addEventListener('click', () => modal.close());
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.close();
        });

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            payBtn.disabled = true;
            closeBtn.disabled = true;
            payBtn.textContent = 'Processing payment...';

            await new Promise(r => setTimeout(r, 900));

            completed = true;
            modal.close();
        });

        modal.addEventListener('close', () => {
            modal.remove();
            resolve(completed);
        }, { once: true });

        modal.showModal();
    });
}

async function getProducts() {
    if (cachedProducts.length > 0) return cachedProducts;
    const res = await fetch('./data/products.json');
    cachedProducts = await res.json();
    return cachedProducts;
}

function renderProductCards() {
    const container = document.getElementById('products');
    if (!container || cachedProducts.length === 0) return;

    const cart = getCart();

    container.innerHTML = cachedProducts.map(product => {
        const safeName = product.name.replace(/'/g, "\\'");
        const inCart = cart.find(item => item.artist.toLowerCase() === product.name.toLowerCase());

        const actionHtml = inCart
            ? `
                <div class="in-cart-state">
                    <span class="in-cart-qty">${inCart.quantity} in cart</span>
                    <button type="button" class="remove-cart-btn" aria-label="Remove ${product.name}" onclick="removeFromCart('${safeName}')">&times;</button>
                </div>
            `
            : `
                <form onsubmit="addToCart(event, '${safeName}')">
                    <input type="number" name="quantity" value="1" min="1" max="10">
                    <button type="submit" class="button_1">Add to Cart</button>
                </form>
            `;

        return `
            <div class="product">
                <img src="${product.image}" alt="${product.name}">
                <h2>${product.name}</h2>
                <p>&#163;${product.price.toFixed(2)}</p>
                ${actionHtml}
            </div>
        `;
    }).join('');
}

async function init_upcoming() {
    const container = document.getElementById('products');
    if (!container) return;

    await getProducts();
    renderProductCards();
    updateCartBar();
}

init_upcoming();