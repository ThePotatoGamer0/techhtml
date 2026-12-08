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
                        <button type="button" class="button_1 oa-modal-close">OK</button>
                    </div>
                `;
                document.body.appendChild(modal);

                modal.querySelector('.oa-modal-close').addEventListener('click', () => {
                    modal.close();
                });

                // Close if clicking the dark backdrop outside the box
                modal.addEventListener('click', (e) => {
                    if (e.target === modal) modal.close();
                });
            }

            modal.querySelector('.oa-modal-message').textContent = String(message);

            modal.addEventListener('close', () => resolve(), { once: true });

            if (!modal.open) {
                modal.showModal();
            }
        });
    };
}

function handlePageChange() {
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';

    document.querySelectorAll('header nav li').forEach(li => {
        const link = li.querySelector('a');
        li.classList.toggle('current', link && link.getAttribute('href') === currentPage);
    });

    const loginBtn = document.querySelector('header .login-btn');
    if (loginBtn) {
        loginBtn.classList.toggle('current', loginBtn.getAttribute('href') === currentPage);
    }

    loadPageScript(currentPage);
}

function loadPageScript(currentPage) {
    const baseName = currentPage.replace(/\.html$/i, '') || 'index';
    const scriptPath = `./js/${baseName}.js`;
    const initFnName = `init_${baseName}`;

    if (typeof window[initFnName] === 'function') {
        window[initFnName]();
        return;
    }

    if (document.querySelector(`script[src="${scriptPath}"]`)) return;

    const script = document.createElement('script');
    script.src = scriptPath;
    document.head.appendChild(script);
}

// Event delegation so artist buttons keep working after htmx page swaps
document.addEventListener('click', (e) => {
    const btn = e.target.closest('.artist-btn');
    if (!btn) return;

    const showcase = document.getElementById('showcase');
    const title = document.getElementById('showcase-title');
    const subtitle = document.getElementById('showcase-subtitle');

    if (showcase && btn.dataset.image) {
        showcase.style.backgroundImage = `linear-gradient(rgba(17, 17, 27, 0.7), rgba(17, 17, 27, 0.7)), url('${btn.dataset.image}')`;
    }
    if (title && btn.dataset.name) {
        title.textContent = btn.dataset.name;
    }
    if (subtitle && btn.dataset.subtitle) {
        subtitle.textContent = btn.dataset.subtitle;
    }

    document.querySelectorAll('.artist-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
});

setupCustomAlert();
document.addEventListener('DOMContentLoaded', handlePageChange);
document.addEventListener('htmx:afterSettle', handlePageChange);