/* SukhanDaily — Frontend */

document.addEventListener('DOMContentLoaded', () => {
  // Mobile nav
  const toggle = document.querySelector('.nav-toggle');
  const links = document.querySelector('.nav-links');
  if (toggle && links) {
    toggle.addEventListener('click', () => links.classList.toggle('open'));
  }

  // Active link
  const path = window.location.pathname;
  document.querySelectorAll('.nav-links a').forEach(a => {
    const href = a.getAttribute('href');
    if (href && path.endsWith(href.replace('./', '').replace('../', ''))) {
      a.classList.add('active');
    }
  });

  // Global search (header + dedicated)
  const searchInputs = document.querySelectorAll('[data-search]');
  searchInputs.forEach(input => {
    input.addEventListener('input', (e) => {
      const q = e.target.value.toLowerCase().trim();
      const cards = document.querySelectorAll('.post-card');
      let visible = 0;
      cards.forEach(card => {
        const match = card.textContent.toLowerCase().includes(q);
        card.style.display = match ? '' : 'none';
        if (match) visible++;
      });
      const info = document.getElementById('search-info');
      if (info) {
        info.textContent = q ? `Showing ${visible} result${visible !== 1 ? 's' : ''} for “${q}”` : '';
      }
    });
  });

  // Contact form demo
  const form = document.getElementById('contact-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const btn = form.querySelector('[type="submit"]');
      const old = btn.textContent;
      btn.textContent = 'Sending…';
      btn.disabled = true;
      setTimeout(() => {
        alert('Thank you! Your message has been received. (Demo mode — no real email is sent.)');
        form.reset();
        btn.textContent = old;
        btn.disabled = false;
      }, 700);
    });
  }
});
