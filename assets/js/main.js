(function () {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const navToggle = document.getElementById('nav-toggle');
  const navMenu = document.getElementById('nav-menu');

  if (navToggle && navMenu) {
    const closeMenu = () => {
      navToggle.setAttribute('aria-expanded', 'false');
      navMenu.classList.remove('is-open');
    };

    navToggle.addEventListener('click', () => {
      const open = navToggle.getAttribute('aria-expanded') !== 'true';
      navToggle.setAttribute('aria-expanded', String(open));
      navMenu.classList.toggle('is-open', open);
    });

    navMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMenu);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && navMenu.classList.contains('is-open')) {
        closeMenu();
        navToggle.focus();
      }
    });

    window.matchMedia('(max-width: 720px)').addEventListener('change', (event) => {
      if (!event.matches) closeMenu();
    });
  }

  const hero = document.querySelector('.hero');
  if (hero) {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => hero.classList.add('is-entered'));
    });
  }

  const steps = Array.from(document.querySelectorAll('.workflow-step[data-step]'));
  const modules = Array.from(document.querySelectorAll('.report-module[data-module]'));
  const progress = document.getElementById('assembly-progress');
  const replay = document.getElementById('replay-assembly');

  if (steps.length && modules.length) {
    const stepNumbers = steps.map((step) => Number(step.dataset.step));
    let highestAssembled = 0;
    let replayTimer;
    let replaying = false;

    function renderAssembly(activeStep, showAll = false) {
      highestAssembled = Math.max(highestAssembled, activeStep);
      let assembledCount = 0;

      modules.forEach((module) => {
        const assembled = showAll || Number(module.dataset.module) <= highestAssembled;
        if (assembled) assembledCount += 1;
        module.classList.toggle('is-assembled', assembled);
        const label = module.querySelector('.report-module__state');
        if (label) label.textContent = assembled ? 'Assembled in report' : 'Pending step';
      });

      steps.forEach((step) => {
        step.classList.toggle('is-active', Number(step.dataset.step) === activeStep);
      });

      if (progress) {
        const status = assembledCount === modules.length
          ? ' · Buyer report complete'
          : ' modules assembled';
        const message = `${assembledCount} / ${modules.length}${status}`;
        if (progress.textContent !== message) progress.textContent = message;
      }
    }

    const observer = 'IntersectionObserver' in window
      ? new IntersectionObserver((entries) => {
          if (replaying || reducedMotion.matches) return;
          const visible = entries.filter((entry) => entry.isIntersecting);
          if (visible.length) {
            renderAssembly(Math.max(...visible.map((entry) => Number(entry.target.dataset.step))));
          }
        }, { rootMargin: '-10% 0px -15% 0px', threshold: 0 })
      : null;

    function stopReplay() {
      window.clearTimeout(replayTimer);
      replaying = false;
    }

    function configureAssembly() {
      stopReplay();
      if (observer) observer.disconnect();
      const animate = Boolean(observer) && !reducedMotion.matches;
      if (replay) replay.hidden = !animate;
      highestAssembled = 0;
      renderAssembly(animate ? stepNumbers[0] : stepNumbers.at(-1), !animate);

      steps.forEach((step) => {
        if (animate) observer.observe(step);
      });
    }

    steps.forEach((step) => {
      const button = step.querySelector('.workflow-step__control');
      button?.addEventListener('click', () => {
        stopReplay();
        renderAssembly(Number(step.dataset.step), !observer || reducedMotion.matches);
      });
    });

    replay?.addEventListener('click', () => {
      stopReplay();
      replaying = true;
      highestAssembled = 0;
      renderAssembly(0);

      function advance(index) {
        renderAssembly(stepNumbers[index]);
        if (index + 1 === stepNumbers.length) {
          replaying = false;
          return;
        }
        replayTimer = window.setTimeout(() => advance(index + 1), 420);
      }

      replayTimer = window.setTimeout(() => advance(0), 420);
    });

    configureAssembly();
    reducedMotion.addEventListener('change', configureAssembly);
  }

  const tiltCard = document.querySelector('.report-preview[data-tilt]');
  const tiltArea = tiltCard?.closest('.report-preview-wrap');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  if (tiltCard && tiltArea && finePointer.matches) {
    function resetTilt() {
      tiltCard.style.removeProperty('transition');
      tiltCard.style.removeProperty('transform');
    }

    tiltArea.addEventListener('pointermove', (event) => {
      if (reducedMotion.matches || event.pointerType !== 'mouse') return;

      const rect = tiltArea.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;

      tiltCard.style.transition = 'transform 140ms ease-out';
      tiltCard.style.transform = `rotateX(${-y * 4}deg) rotateY(${x * 4}deg)`;
    });

    tiltArea.addEventListener('pointerleave', resetTilt);
    reducedMotion.addEventListener('change', resetTilt);
  }

  document.documentElement.classList.add('js-ready');
})();
