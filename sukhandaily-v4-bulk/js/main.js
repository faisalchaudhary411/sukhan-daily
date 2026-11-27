/* Q4Quotes Style Site — Frontend JavaScript */

document.addEventListener('DOMContentLoaded', () => {
  // Mobile Navigation
  const navToggle = document.querySelector('.nav-toggle');
  const navLinks = document.querySelector('.nav-links');

  if (navToggle && navLinks) {
    navToggle.addEventListener('click', () => {
      navLinks.classList.toggle('open');
      navToggle.textContent = navLinks.classList.contains('open') ? '✕' : '☰';
    });
  }

  // Header scroll effect
  const header = document.querySelector('.header');
  if (header) {
    window.addEventListener('scroll', () => {
      if (window.scrollY > 50) {
        header.classList.add('scrolled');
      } else {
        header.classList.remove('scrolled');
      }
    });
  }

  // Active navigation link
  const currentPath = window.location.pathname;
  document.querySelectorAll('.nav-links a').forEach(link => {
    const href = link.getAttribute('href');
    if (href && (currentPath.endsWith(href) || (currentPath === '/' && href === 'index.html'))) {
      link.classList.add('active');
    }
  });

  // Search functionality
  const searchInputs = document.querySelectorAll('[data-search]');
  searchInputs.forEach(input => {
    input.addEventListener('input', (e) => {
      const query = e.target.value.toLowerCase().trim();
      const cards = document.querySelectorAll('.quote-card, .poetry-card, .story-card');
      let visibleCount = 0;

      cards.forEach(card => {
        const text = card.textContent.toLowerCase();
        const match = text.includes(query);
        card.style.display = match ? '' : 'none';
        if (match) visibleCount++;
      });

      const searchInfo = document.getElementById('search-info');
      if (searchInfo) {
        searchInfo.textContent = query 
          ? `Found ${visibleCount} result${visibleCount !== 1 ? 's' : ''} for "${query}"` 
          : '';
      }
    });
  });

  // Category filter
  const categoryPills = document.querySelectorAll('.category-pill');
  categoryPills.forEach(pill => {
    pill.addEventListener('click', () => {
      categoryPills.forEach(p => p.classList.remove('active'));
      pill.classList.add('active');

      const category = pill.dataset.category;
      const cards = document.querySelectorAll('.quote-card');

      cards.forEach(card => {
        if (category === 'all' || card.dataset.category === category) {
          card.style.display = '';
          card.style.animation = 'fadeInUp 0.5s ease';
        } else {
          card.style.display = 'none';
        }
      });
    });
  });

  // Like buttons
  document.querySelectorAll('.action-btn.like-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      btn.classList.toggle('liked');
      const icon = btn.querySelector('span');
      if (btn.classList.contains('liked')) {
        icon.textContent = '❤️';
        showToast('Added to favorites!');
      } else {
        icon.textContent = '🤍';
        showToast('Removed from favorites');
      }
    });
  });

  // Copy quote text
  document.querySelectorAll('.action-btn.copy-btn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const card = btn.closest('.quote-card, .poetry-card');
      const quoteText = card.querySelector('.quote-text, .poetry-text');

      if (quoteText) {
        try {
          await navigator.clipboard.writeText(quoteText.textContent);
          btn.classList.add('copied');
          showToast('Quote copied to clipboard!');
          setTimeout(() => btn.classList.remove('copied'), 2000);
        } catch (err) {
          showToast('Failed to copy');
        }
      }
    });
  });

  // Share buttons
  document.querySelectorAll('.action-btn.share-btn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const card = btn.closest('.quote-card, .poetry-card');
      const quoteText = card.querySelector('.quote-text, .poetry-text');

      if (navigator.share && quoteText) {
        try {
          await navigator.share({
            title: 'Beautiful Quote',
            text: quoteText.textContent,
            url: window.location.href
          });
        } catch (err) {
          console.log('Share cancelled');
        }
      } else {
        showToast('Sharing not supported on this browser');
      }
    });
  });

  // Load more functionality
  const loadMoreBtn = document.getElementById('load-more');
  if (loadMoreBtn) {
    let currentPage = 1;
    loadMoreBtn.addEventListener('click', () => {
      currentPage++;
      loadMoreBtn.textContent = 'Loading...';
      loadMoreBtn.disabled = true;

      // Simulate loading
      setTimeout(() => {
        // In real implementation, fetch more quotes from API
        loadMoreBtn.textContent = 'Load More Quotes';
        loadMoreBtn.disabled = false;
        showToast('More quotes loaded!');
      }, 1000);
    });
  }

  // Newsletter form
  const newsletterForm = document.getElementById('newsletter-form');
  if (newsletterForm) {
    newsletterForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = newsletterForm.querySelector('input[type="email"]').value;
      if (email) {
        showToast('Thank you for subscribing!');
        newsletterForm.reset();
      }
    });
  }

  // Scroll reveal animation
  const revealElements = document.querySelectorAll('.reveal');
  const revealOnScroll = () => {
    revealElements.forEach(el => {
      const elementTop = el.getBoundingClientRect().top;
      const windowHeight = window.innerHeight;
      if (elementTop < windowHeight - 100) {
        el.classList.add('active');
      }
    });
  };

  window.addEventListener('scroll', revealOnScroll);
  revealOnScroll();

  // Theme toggle (placeholder for future light mode)
  const themeToggle = document.querySelector('.theme-toggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      themeToggle.classList.toggle('light');
      showToast('Theme switching coming soon!');
    });
  }

  // Counter animation for stats
  const statNumbers = document.querySelectorAll('.stat-number');
  const animateCounter = (el) => {
    const target = parseInt(el.dataset.target);
    const duration = 2000;
    const step = target / (duration / 16);
    let current = 0;

    const timer = setInterval(() => {
      current += step;
      if (current >= target) {
        el.textContent = target + '+';
        clearInterval(timer);
      } else {
        el.textContent = Math.floor(current) + '+';
      }
    }, 16);
  };

  const statsObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateCounter(entry.target);
        statsObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });

  statNumbers.forEach(stat => statsObserver.observe(stat));
});

// Toast notification function
function showToast(message) {
  // Remove existing toast
  const existingToast = document.querySelector('.toast');
  if (existingToast) {
    existingToast.remove();
  }

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `
    <div class="toast-icon">✓</div>
    <div class="toast-message">${message}</div>
  `;

  document.body.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('show');
  }, 10);

  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}
