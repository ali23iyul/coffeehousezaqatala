const $ = sel => document.querySelector(sel);
const $$ = sel => document.querySelectorAll(sel);

// API Base URL
const API_BASE = (window.location.protocol === 'file:' || window.location.hostname === 'localhost')
  ? 'http://localhost:3000/api'
  : '/api';

// Custom cursor (safe if elements missing)
const dot = $('.cursor-dot');
const outline = $('.cursor-outline');
if (dot && outline) {
  let x = 0, y = 0;
  window.addEventListener('mousemove', e => {
    x = e.clientX; y = e.clientY;
    dot.style.transform = `translate(${x}px, ${y}px)`;
    outline.style.transform = `translate(${x}px, ${y}px)`;
  });
  $$('a, button, .chip, .menu-item, .slide-btn').forEach(el => {
    el.addEventListener('mouseenter', () => {
      outline.style.width = '36px';
      outline.style.height = '36px';
      outline.style.borderColor = 'rgba(213,123,63,0.9)';
    });
    el.addEventListener('mouseleave', () => {
      outline.style.width = '24px';
      outline.style.height = '24px';
      outline.style.borderColor = 'rgba(213,123,63,0.6)';
    });
  });
}

// Smooth anchors
$$('.nav a, .cta .btn').forEach(link => {
  const href = link.getAttribute('href');
  if (href && href.startsWith('#')) {
    link.addEventListener('click', e => {
      e.preventDefault();
      const target = $(href);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
});

// Lightweight parallax
const layers = $$('.layer');
if (layers.length) {
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const s = window.scrollY;
      layers.forEach((layer, i) => {
        const dir = i === 0 ? -1 : 1;
        const speed = (i + 1) * 0.03;
        layer.style.transform = `translateY(${dir * s * speed}px) scale(1.02)`;
      });
      ticking = false;
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
}

// Reveal animations via IntersectionObserver
const io = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('in');
      io.unobserve(entry.target);
      const section = entry.target.closest('.section');
      if (section) section.classList.add('in'); // underline accent animation
    }
  });
}, { threshold: 0.12 });
$$('.reveal, .section-head').forEach(el => io.observe(el));

// Menu filters
const chips = $$('.chip');
const items = $$('.menu-item');
if (chips.length && items.length) {
  chips.forEach(chip => chip.addEventListener('click', () => {
    chips.forEach(c => c.classList.remove('active'));
    chip.classList.add('active');
    const f = chip.dataset.filter || 'all';
    items.forEach(item => {
      const show = f === 'all' || item.dataset.cat === f;
      item.style.display = show ? '' : 'none';
    });
  }));
}

// Price magnet hover
$$('.menu-item').forEach(card => {
  const price = card.querySelector('.price');
  if (!price) return;
  card.addEventListener('mousemove', e => {
    const r = card.getBoundingClientRect();
    const x = e.clientX - r.left - r.width / 2;
    const y = e.clientY - r.top - r.height / 2;
    price.style.transform = `translate(${x * 0.02}px, ${y * 0.02}px)`;
  });
  card.addEventListener('mouseleave', () => {
    price.style.transform = 'translate(0,0)';
  });
});

// Gallery slider
const slidesEl = $('.slides');
const dotsWrap = $('.slider-dots');
const prevBtn = $('.slide-btn.prev');
const nextBtn = $('.slide-btn.next');
let index = 0;

if (slidesEl && dotsWrap) {
  const slideCount = slidesEl.children.length;

  // Dots
  for (let i = 0; i < slideCount; i++) {
    const b = document.createElement('button');
    if (i === 0) b.classList.add('active');
    b.addEventListener('click', () => goTo(i));
    dotsWrap.appendChild(b);
  }
  const dots = dotsWrap.querySelectorAll('button');

  function goTo(i) {
    index = Math.max(0, Math.min(i, slideCount - 1));
    slidesEl.style.transform = `translateX(-${index * 100}%)`;
    dots.forEach((d, di) => d.classList.toggle('active', di === index));
  }

  if (prevBtn) prevBtn.addEventListener('click', () => goTo(index - 1));
  if (nextBtn) nextBtn.addEventListener('click', () => goTo(index + 1));


  // Autoplay with hover pause
  let autoplay = setInterval(() => goTo((index + 1) % slideCount), 6000);
  slidesEl.addEventListener('mouseenter', () => clearInterval(autoplay));
  slidesEl.addEventListener('mouseleave', () => {
    clearInterval(autoplay);
    autoplay = setInterval(() => goTo((index + 1) % slideCount), 6000);
  });
}

// Reserve form (demo)
const form = document.querySelector('.reserve-form');
const msg = document.querySelector('.form-msg');

if (form) {
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const data = {
      name: form.name.value,
      phone: form.phone.value,
      date: form.date.value,
      time: form.time.value,
      note: form.note.value
    };

    try {
      const res = await fetch(`${API_BASE}/reserve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      });

      const result = await res.json();
      if (msg) {
        msg.textContent = result.message;
        msg.style.color = 'var(--accent)';
      }
      form.reset();
    } catch (err) {
      console.error(err);
    }
  });
}

// --- Dynamic Gallery Slider (Index) ---
const slidesContainer = document.querySelector('.slides');
if (slidesContainer) {
  fetch(`${API_BASE}/gallery`)
    .then(r => r.json())
    .then(images => {
      if (images.length > 0) {
        slidesContainer.innerHTML = ''; // Clear hardcoded
        images.forEach(img => {
          const div = document.createElement('div');
          div.className = 'slide';
          div.innerHTML = `<img src="${img.url}" alt="Gallery Image">`;
          slidesContainer.appendChild(div);
        });
        // Re-init dots based on new count
        // Note: The original slider logic initialized dots immediately on load. 
        // Ideally, we should move slider init logic here, but for now let's just populate.
      }
    })
    .catch(e => console.error('Gallery load failed', e));
}

// Custom Toast Notification
function showToast(message, type = 'success') {
  // Create toast element
  const toast = document.createElement('div');
  toast.className = 'toast-notification';
  toast.innerHTML = `
    <span class="toast-icon">${type === 'success' ? '✓' : '⚠'}</span>
    <span class="toast-message">${message}</span>
  `;
  document.body.appendChild(toast);

  // Trigger animation
  requestAnimationFrame(() => {
    toast.classList.add('show');
  });

  // Remove after 3 seconds
  setTimeout(() => {
    toast.classList.remove('show');
    toast.addEventListener('transitionend', () => {
      toast.remove();
    });
  }, 3000);
}

// Function to create HTML for a review card
function createReviewCard(name, rating, message, isNew = false) {
  const stars = '★'.repeat(rating) + '☆'.repeat(5 - rating);
  const div = document.createElement('div');
  div.className = `review-card ${isNew ? 'new-review' : ''}`;
  div.innerHTML = `
    <div class="review-header">
      <span class="reviewer-name">${name}</span>
      <span class="review-stars">${stars}</span>
    </div>
    <p class="review-text">"${message}"</p>
  `;
  return div;
}

document.addEventListener('DOMContentLoaded', () => {
  const feedbackForm = document.getElementById('feedback-form');
  const reviewsContainer = document.getElementById('reviews-container');
  const API_URL = `${API_BASE}/reviews`;

  // Load reviews from backend
  async function loadReviews() {
    if (!reviewsContainer) return;
    try {
      const res = await fetch(API_URL);
      if (!res.ok) throw new Error('Server not reachable');
      const reviews = await res.json();

      // Clear static content first
      reviewsContainer.innerHTML = '';

      reviews.forEach(review => {
        const card = createReviewCard(review.name, review.rating, review.message);
        reviewsContainer.appendChild(card);
      });
    } catch (err) {
      console.error('Failed to load reviews:', err);
    }
  }

  // Initialize reviews
  if (reviewsContainer) {
    loadReviews();
  }

  if (feedbackForm && reviewsContainer) {
    feedbackForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const formData = new FormData(feedbackForm);
      const name = formData.get('name');
      const rating = formData.get('rating');
      const message = formData.get('message');

      if (!name || !rating || !message) {
        showToast('Zəhmət olmasa bütün xanaları doldurun.', 'error');
        return;
      }

      // Optimistic UI update (show immediately)
      const optimisticCard = createReviewCard(name, rating, message, true);
      reviewsContainer.prepend(optimisticCard);
      reviewsContainer.scrollTop = 0;
      feedbackForm.reset();

      // Send to backend
      try {
        const res = await fetch(API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, rating, message })
        });

        if (!res.ok) throw new Error('Failed to save');

        showToast('Rəyiniz uğurla göndərildi!');
      } catch (err) {
        showToast('Rəyiniz yerli olaraq əlavə edildi (Server xətası)', 'warning');
        console.error(err);
      }
    });
  }

  // --- Load Specials ---
  async function loadSpecials() {
    const specialsContainer = document.getElementById('specials-container');
    if (specialsContainer) {
      try {
        const res = await fetch(`${API_BASE}/specials`);
        if (!res.ok) throw new Error('Server not reachable');
        const data = await res.json();

        if (data.length > 0) {
          specialsContainer.innerHTML = data.map(s => `
            <article class="special-card reveal in">
              <div class="ribbon">Özəl</div>
              ${s.image ? `<img src="${s.image}" alt="${s.title}">` : ''}
              <div class="special-content">
                  <h3>${s.title}</h3>
                  <p>${s.desc}</p>
                  <span class="deal">${s.price}</span>
              </div>
            </article>
          `).join('');
        } else {
          specialsContainer.innerHTML = '<p style="text-align:center; color:var(--text-light); col-span:3;">Hazırda xüsusi təklif yoxdur.</p>';
        }
      } catch (e) {
        console.error("Specials error:", e);
        const specialsContainer = document.getElementById('specials-container');
        if (specialsContainer) {
          specialsContainer.innerHTML = '<p style="text-align:center; color:var(--text-light); col-span:3;">Xüsusi təkliflər yüklənə bilmədi.</p>';
        }
      }
    }
  }

  // Call loadSpecials
  loadSpecials();
});
