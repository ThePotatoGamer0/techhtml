function init_formresponse() {
    const countdown = document.getElementById('redirect-countdown');
    if (!countdown) return;

    let seconds = Number(countdown.textContent) || 5;

    const timer = setInterval(() => {
        seconds -= 1;

        if (seconds <= 0) {
            clearInterval(timer);
            const target = new URL('admin/', document.baseURI).href;

            if (typeof navigateTo === 'function') {
                navigateTo(target);
            } else {
                window.location.href = target;
            }
            return;
        }

        countdown.textContent = seconds;
    }, 1000);

    if (typeof registerPageCleanup === 'function') {
        registerPageCleanup(() => clearInterval(timer));
    }
}

init_formresponse();
