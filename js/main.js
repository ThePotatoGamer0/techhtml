function setupCustomAlert() {
    window.alert = function (message) {
        return new Promise((resolve) => {
            let modal = document.getElementById('oa-alert-modal');

            if (!modal) {
                modal = document.createElement('dialog');
                modal.id = 'oa-alert-modal';
                modal.className = 'oa-modal';
                modal.innerHTML = `
                    <div class="oa-modal-box">
                        <h3 class="oa-modal-title">OpenArena</h3>
                        <p class="oa-modal-message"></p>
                        <button type="button" class="btn oa-modal-close">OK</button>
                    </div>
                `;
                document.body.appendChild(modal);

                modal.querySelector('.oa-modal-close').addEventListener('click', () => {
                    modal.close();
                });

                modal.addEventListener('click', (e) => {
                    if (e.target === modal) modal.close();
                });
            }

            modal.querySelector('.oa-modal-message').textContent = String(message);
            modal.addEventListener('close', () => resolve(), { once: true });

            if (!modal.open) modal.showModal();
        });
    };
}

const pageScripts = {
    index: './js/home.js',
    upcoming: './js/upcoming.js',
    purchase: './js/purchase.js',
    login: './js/login.js',
    cart: './js/cart.js',
    admin: './js/admin.js',
    formresponse: './js/formresponse.js'
};

function getCurrentPage() {
    const page = document.body && document.body.dataset.page;
    if (page) return page;

    const segments = window.location.pathname.split('/').filter(Boolean);
    let last = (segments.pop() || '').toLowerCase();

    if (last === 'index.html' || last === '') {
        const folder = (segments.pop() || '').toLowerCase();
        return pageScripts[folder] || folder === 'index' ? folder : 'index';
    }

    return last.replace(/\.html$/i, '') || 'index';
}

function loadPageScript(currentPage) {
    const initFnName = `init_${currentPage}`;

    if (typeof window[initFnName] === 'function') {
        window[initFnName]();
        return;
    }

    const scriptPath = pageScripts[currentPage];
    if (!scriptPath || document.querySelector(`script[src="${scriptPath}"]`)) return;

    const script = document.createElement('script');
    script.src = scriptPath;
    document.head.appendChild(script);
}

function normaliseLink(href) {
    return href.replace(/\.html$/i, '').replace(/^\.\//, '').replace(/\/$/, '');
}

function handlePageChange() {
    const currentPage = getCurrentPage();

    document.querySelectorAll('header nav li').forEach(li => {
        const link = li.querySelector('a');
        li.classList.toggle('active', !!link && normaliseLink(link.getAttribute('href')) === currentPage);
    });

    const loginBtn = document.querySelector('header .login-btn');
    if (loginBtn) {
        loginBtn.classList.toggle('active', normaliseLink(loginBtn.getAttribute('href')) === currentPage);
    }

    loadPageScript(currentPage);
}

setupCustomAlert();
document.addEventListener('DOMContentLoaded', handlePageChange);
