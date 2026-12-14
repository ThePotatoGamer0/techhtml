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

const pageDependencies = {
    upcoming: ['./js/db.js'],
    purchase: ['./js/db.js'],
    cart: ['./js/db.js'],
    admin: ['./js/db.js']
};

const scriptPromises = new Map();
let pageCleanups = [];
let isNavigating = false;

function registerPageCleanup(callback) {
    pageCleanups.push(callback);
}

function runPageCleanups() {
    pageCleanups.forEach(callback => {
        try {
            callback();
        } catch (error) {
            // Ignore cleanup errors when leaving a page.
        }
    });
    pageCleanups = [];
}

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

function loadScript(src) {
    const absolute = new URL(src, document.baseURI).href;

    if (scriptPromises.has(absolute)) {
        return scriptPromises.get(absolute);
    }

    const existing = Array.from(document.querySelectorAll('script[src]'))
        .find(script => script.src === absolute);
    if (existing) {
        const resolved = Promise.resolve();
        scriptPromises.set(absolute, resolved);
        return resolved;
    }

    const promise = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = absolute;
        script.onload = () => resolve();
        script.onerror = () => reject(new Error(`Unable to load ${src}`));
        document.head.appendChild(script);
    });

    scriptPromises.set(absolute, promise);
    return promise;
}

async function loadPageScript(currentPage) {
    const dependencies = pageDependencies[currentPage] || [];

    try {
        await Promise.all(dependencies.map(loadScript));
    } catch (error) {
        return;
    }

    const initFnName = `init_${currentPage}`;

    if (typeof window[initFnName] === 'function') {
        window[initFnName]();
        return;
    }

    const scriptPath = pageScripts[currentPage];
    if (!scriptPath) return;

    try {
        await loadScript(scriptPath);
    } catch (error) {
        // Leave the page without its script if the file cannot be loaded.
    }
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

function syncBaseElement(doc) {
    const currentBase = document.querySelector('base');
    const newBase = doc.querySelector('base');

    if (newBase) {
        if (currentBase) {
            currentBase.setAttribute('href', newBase.getAttribute('href'));
        } else {
            document.head.prepend(document.importNode(newBase, true));
        }
    } else if (currentBase) {
        currentBase.remove();
    }
}

async function navigateTo(url, { pushHistory = true } = {}) {
    const target = new URL(url, document.baseURI);

    if (target.origin !== window.location.origin) {
        window.location.href = target.href;
        return;
    }

    if (isNavigating) return;
    isNavigating = true;

    runPageCleanups();

    document.querySelectorAll('dialog[open]').forEach(dialog => {
        if (dialog.id !== 'oa-alert-modal') dialog.close();
    });

    try {
        const response = await fetch(target.href, {
            headers: { 'X-Requested-With': 'fetch' },
            cache: 'no-cache'
        });

        if (!response.ok) throw new Error('Page request failed');

        const html = await response.text();
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const newMain = doc.querySelector('main');
        const currentMain = document.querySelector('main');

        if (!newMain || !currentMain || !doc.body) throw new Error('Page layout not found');

        syncBaseElement(doc);
        currentMain.replaceWith(document.importNode(newMain, true));
        document.body.className = doc.body.className;
        document.body.dataset.page = doc.body.dataset.page || '';
        document.title = doc.title;

        if (pushHistory) {
            window.history.pushState({}, '', target.href);
        }

        window.scrollTo(0, 0);
        handlePageChange();
    } catch (error) {
        window.location.href = target.href;
    } finally {
        isNavigating = false;
    }
}

document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

    const link = e.target.closest('a');
    if (!link) return;
    if (link.target && link.target !== '_self') return;
    if (link.hasAttribute('download')) return;

    const href = link.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('javascript:')) return;

    const url = new URL(link.href, document.baseURI);
    if (url.origin !== window.location.origin) return;

    if (/\.[a-z0-9]+$/i.test(url.pathname) && !/\.html?$/i.test(url.pathname)) return;

    e.preventDefault();
    navigateTo(url.href);
});

window.addEventListener('popstate', () => {
    navigateTo(window.location.href, { pushHistory: false });
});

setupCustomAlert();
document.addEventListener('DOMContentLoaded', handlePageChange);
