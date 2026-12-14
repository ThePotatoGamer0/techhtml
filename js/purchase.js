let purchaseEvent = null;
let purchaseQuantity = 1;
let purchaseDetails = null;

function renderPurchaseSummary(event, quantity) {
    const summary = document.getElementById('purchase-summary');
    if (!summary) return;

    const total = event.price * quantity;

    summary.innerHTML = `
        <h2>Order Summary</h2>
        <div class="purchase-event">
            <img src="${event.image}" alt="${event.artist}">
            <div>
                <h3>${event.artist}</h3>
                <p>${event.date} &#183; ${event.venue}</p>
            </div>
        </div>
        <dl class="purchase-totals">
            <div>
                <dt>Ticket price</dt>
                <dd>&#163;${event.price.toFixed(2)}</dd>
            </div>
            <div>
                <dt>Quantity</dt>
                <dd>${quantity}</dd>
            </div>
            <div class="purchase-total">
                <dt>Total</dt>
                <dd>&#163;${total.toFixed(2)}</dd>
            </div>
        </dl>
    `;
}

function setCheckoutStep(step) {
    document.querySelectorAll('.checkout-step').forEach(item => {
        const number = Number(item.dataset.step);
        item.classList.toggle('done', number < step);
        item.classList.toggle('active', number === step);
    });
}

async function init_purchase() {
    const form = document.getElementById('purchase-form');
    const summary = document.getElementById('purchase-summary');
    const linkPanel = document.getElementById('link-payment');
    const linkForm = document.getElementById('link-payment-form');
    const backBtn = document.getElementById('link-back-btn');
    const payBtn = document.getElementById('link-pay-btn');
    const linkEmail = document.getElementById('link-email');
    const linkTotal = document.getElementById('link-embed-total');
    if (!form || !summary || !linkPanel || !linkForm) return;

    purchaseDetails = null;

    let db;
    try {
        db = await initDb();
    } catch {
        summary.innerHTML = '<p>Unable to load your booking right now. Please try again.</p>';
        form.hidden = true;
        return;
    }

    const params = new URLSearchParams(window.location.search);
    const eventID = Number(params.get('event'));
    purchaseQuantity = Math.max(1, Math.min(10, parseInt(params.get('quantity'), 10) || 1));

    const event = db.events.find(entry => entry.eventID === eventID);

    if (!event) {
        summary.innerHTML = '<h2>Booking unavailable</h2><p>That event could not be found. <a href="upcoming/">Browse upcoming shows</a>.</p>';
        form.hidden = true;
        return;
    }

    if (purchaseQuantity > event.ticketsLeft) {
        summary.innerHTML = `
            <h2>Booking unavailable</h2>
            <p>Only ${event.ticketsLeft} ticket${event.ticketsLeft === 1 ? '' : 's'} left for ${event.artist}.</p>
            <p><a href="upcoming/" class="btn">Back to Upcoming</a></p>
        `;
        form.hidden = true;
        return;
    }

    purchaseEvent = event;
    renderPurchaseSummary(event, purchaseQuantity);

    const total = event.price * purchaseQuantity;
    linkTotal.textContent = `\u00A3${total.toFixed(2)}`;
    payBtn.textContent = `Pay \u00A3${total.toFixed(2)} with Link`;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const details = {
            firstName: form.firstName.value.trim(),
            lastName: form.lastName.value.trim(),
            email: form.email.value.trim(),
            phoneNumber: form.phoneNumber.value.trim(),
            dateOfBirth: form.dateOfBirth.value
        };

        if (!form.reportValidity()) return;

        if (!details.firstName || !details.lastName || !details.email || !details.phoneNumber || !details.dateOfBirth) {
            await alert('Please fill in all your details.');
            return;
        }

        if (purchaseQuantity > purchaseEvent.ticketsLeft) {
            await alert(`Only ${purchaseEvent.ticketsLeft} ticket${purchaseEvent.ticketsLeft === 1 ? '' : 's'} left for ${purchaseEvent.artist}.`);
            return;
        }

        purchaseDetails = details;
        linkEmail.value = details.email;

        form.hidden = true;
        linkPanel.hidden = false;
        setCheckoutStep(2);
        linkPanel.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    backBtn.addEventListener('click', () => {
        linkPanel.hidden = true;
        form.hidden = false;
        setCheckoutStep(1);
    });

    linkForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        if (!linkForm.reportValidity() || !purchaseDetails) return;

        payBtn.disabled = true;
        backBtn.disabled = true;
        payBtn.textContent = 'Processing payment...';

        await new Promise(r => setTimeout(r, 900));

        setCheckoutStep(3);

        const userResult = findOrCreateUser({
            ...purchaseDetails,
            email: linkEmail.value.trim() || purchaseDetails.email
        });

        if (!userResult.ok) {
            payBtn.disabled = false;
            backBtn.disabled = false;
            payBtn.textContent = `Pay \u00A3${total.toFixed(2)} with Link`;
            await alert(userResult.message);
            return;
        }

        const result = createOrder(userResult.user.userID, purchaseEvent.eventID, purchaseQuantity);
        if (!result.ok) {
            payBtn.disabled = false;
            backBtn.disabled = false;
            payBtn.textContent = `Pay \u00A3${total.toFixed(2)} with Link`;
            setCheckoutStep(2);
            await alert(result.message);
            return;
        }

        localStorage.setItem('oa_last_order', String(result.order.orderID));

        const target = new URL('cart/', document.baseURI).href;

        if (typeof navigateTo === 'function') {
            navigateTo(target);
        } else {
            window.location.href = target;
        }
    });
}

init_purchase();
