function init_index() {
    const slideshow = document.getElementById('artist-slideshow');
    if (!slideshow) return;

    const slides = Array.from(slideshow.querySelectorAll('.slide'));
    const dots = Array.from(slideshow.querySelectorAll('.slide-dot'));
    if (slides.length < 2) return;

    let current = 0;
    let timer;

    if (typeof registerPageCleanup === 'function') {
        registerPageCleanup(() => clearInterval(timer));
    }

    const show = (index) => {
        slides[current].classList.remove('active');
        dots[current].classList.remove('active');

        current = (index + slides.length) % slides.length;

        slides[current].classList.add('active');
        dots[current].classList.add('active');
    };

    const startTimer = () => {
        clearInterval(timer);
        timer = setInterval(() => show(current + 1), 6000);
    };

    slideshow.addEventListener('click', (e) => {
        const arrow = e.target.closest('.slide-arrow');
        const dot = e.target.closest('.slide-dot');

        if (arrow) {
            show(current + (arrow.classList.contains('next') ? 1 : -1));
            startTimer();
        }

        if (dot) {
            show(Number(dot.dataset.index));
            startTimer();
        }
    });

    startTimer();
}

init_index();
