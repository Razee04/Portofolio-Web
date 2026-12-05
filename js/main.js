/**
 * MAIN.JS - General Interactive Logic, Typing Effect, Audio Feedback, & Mobile Nav
 * Portfolio: Rahma Agustin (RAZE)
 */

(function () {
  'use strict';

  // 1. DYNAMIC RETRO TYPING EFFECT
  const typingElement = document.getElementById('heroTyping');
  const phrases = [
    "Web Frontend Developer",
    "Backend & Database (Node.js & PHP)",
    "UI/UX Designer (Figma Lover)",
    "Graphic Designer (Canva & Adobe)",
    "Informatics Student @ UNPAM"
  ];

  let phraseIdx = 0;
  let charIdx = 0;
  let isDeleting = false;
  let typingSpeed = 90;

  function typeLoop() {
    if (!typingElement) return;

    const currentPhrase = phrases[phraseIdx];

    if (isDeleting) {
      charIdx--;
      typingElement.textContent = currentPhrase.substring(0, charIdx);
      typingSpeed = 40;
    } else {
      charIdx++;
      typingElement.textContent = currentPhrase.substring(0, charIdx);
      typingSpeed = 90;
    }

    if (!isDeleting && charIdx === currentPhrase.length) {
      // Pause at end of phrase
      isDeleting = true;
      typingSpeed = 1600;
    } else if (isDeleting && charIdx === 0) {
      isDeleting = false;
      phraseIdx = (phraseIdx + 1) % phrases.length;
      typingSpeed = 400;
    }

    setTimeout(typeLoop, typingSpeed);
  }

  // 2. MOBILE NAVIGATION DRAWER
  const navToggleBtn = document.getElementById('navToggleBtn');
  const mobileNavMenu = document.getElementById('mobileNavMenu');
  const mobileNavBackdrop = document.getElementById('mobileNavBackdrop');
  const mobileNavLinks = document.querySelectorAll('.mobile-nav-link');

  function openMobileNav() {
    if (!mobileNavMenu) return;
    mobileNavMenu.classList.add('active');
    if (mobileNavBackdrop) mobileNavBackdrop.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeMobileNav() {
    if (!mobileNavMenu) return;
    mobileNavMenu.classList.remove('active');
    if (mobileNavBackdrop) mobileNavBackdrop.classList.remove('active');
    document.body.style.overflow = '';
  }

  if (navToggleBtn) {
    navToggleBtn.addEventListener('click', () => {
      if (mobileNavMenu && mobileNavMenu.classList.contains('active')) {
        closeMobileNav();
      } else {
        openMobileNav();
      }
    });
  }

  if (mobileNavBackdrop) {
    mobileNavBackdrop.addEventListener('click', closeMobileNav);
  }

  mobileNavLinks.forEach(link => {
    link.addEventListener('click', closeMobileNav);
  });

  // 3. COPY EMAIL TO CLIPBOARD WITH RETRO TOAST
  const copyEmailBtn = document.getElementById('copyEmailBtn');
  const toast = document.getElementById('retroToast');

  function showToast(message, duration = 3000) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => {
      toast.classList.remove('show');
    }, duration);
  }

  if (copyEmailBtn) {
    copyEmailBtn.addEventListener('click', async (e) => {
      e.preventDefault();
      const email = 'rahmagustin29@gmail.com';
      try {
        await navigator.clipboard.writeText(email);
        showToast('📋 EMAIL TERSALIN: ' + email);
      } catch (err) {
        // Fallback
        const textArea = document.createElement('textarea');
        textArea.value = email;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        showToast('📋 EMAIL TERSALIN: ' + email);
      }
    });
  }

  // 4. RETRO SYSTEM UPTIME CLOCK IN FOOTER
  const uptimeEl = document.getElementById('systemUptime');
  if (uptimeEl) {
    const startTime = Date.now();
    setInterval(() => {
      const elapsedSec = Math.floor((Date.now() - startTime) / 1000);
      const mins = Math.floor(elapsedSec / 60);
      const secs = elapsedSec % 60;
      uptimeEl.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')} UP`;
    }, 1000);
  }

  // 5. ACTIVE NAV HIGHLIGHTING ON SCROLL
  const sections = document.querySelectorAll('section[id]');
  const desktopNavLinks = document.querySelectorAll('.nav-links a');

  function highlightNavOnScroll() {
    const scrollY = window.pageYOffset;

    sections.forEach(sec => {
      const secHeight = sec.offsetHeight;
      const secTop = sec.offsetTop - 120;
      const secId = sec.getAttribute('id');

      if (scrollY > secTop && scrollY <= secTop + secHeight) {
        desktopNavLinks.forEach(link => {
          link.classList.remove('active');
          if (link.getAttribute('href') === `#${secId}`) {
            link.classList.add('active');
          }
        });
      }
    });
  }

  window.addEventListener('scroll', highlightNavOnScroll, { passive: true });

  // Start Typing
  setTimeout(typeLoop, 500);

})();
