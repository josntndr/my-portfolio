const menuToggle = document.querySelector(".menu-toggle");
const siteNav = document.querySelector(".site-nav");
const navLinks = document.querySelectorAll(".site-nav a");
const introScreen = document.querySelector("#intro-screen");
const introName = introScreen?.querySelector(".intro-name");
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let introTypingTimer;

function typeIntroName() {
  if (!introName || prefersReducedMotion) return;

  const letters = Array.from(introName.textContent.trim());
  let visibleLetters = 0;
  introName.textContent = "";
  introName.classList.add("is-typing");

  introTypingTimer = window.setInterval(() => {
    visibleLetters += 1;
    introName.textContent = letters.slice(0, visibleLetters).join("");
    if (visibleLetters === letters.length) {
      window.clearInterval(introTypingTimer);
      introName.classList.remove("is-typing");
    }
  }, 105);
}

function closeIntro() {
  if (!introScreen || introScreen.classList.contains("is-hidden")) return;

  window.clearInterval(introTypingTimer);
  introScreen.classList.add("is-hidden");
  introScreen.setAttribute("aria-hidden", "true");
  introScreen.inert = true;
  document.body.classList.remove("intro-active");

  try {
    sessionStorage.setItem("portfolioIntroSeen", "true");
  } catch (error) {
    // Storage may be unavailable; the page should still open.
  }
}

if (introScreen) {
  let introSeen = false;
  try {
    introSeen = sessionStorage.getItem("portfolioIntroSeen") === "true";
  } catch (error) {
    // Continue without session persistence.
  }

  if (introSeen || window.location.hash) {
    closeIntro();
  } else {
    typeIntroName();
    introScreen.addEventListener("click", closeIntro, { once: true });

    if (!prefersReducedMotion && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      const icons = introScreen.querySelectorAll(".tech-showcase .tech-icon");

      introScreen.addEventListener("pointermove", (event) => {
        const bounds = introScreen.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / bounds.width;
        const y = (event.clientY - bounds.top) / bounds.height;
        introScreen.style.setProperty("--spotlight-x", `${x * 100}%`);
        introScreen.style.setProperty("--spotlight-y", `${y * 100}%`);
        introScreen.classList.add("is-pointer-active");

        icons.forEach((icon) => {
          const depth = icon.classList.contains("tech-icon--near") ? 14 : icon.classList.contains("tech-icon--mid") ? 9 : 5;
          icon.style.translate = `${((x - 0.5) * depth * 2).toFixed(1)}px ${((y - 0.5) * depth * 2).toFixed(1)}px`;
        });
      });

      introScreen.addEventListener("pointerleave", () => {
        introScreen.classList.remove("is-pointer-active");
        icons.forEach((icon) => { icon.style.translate = "0 0"; });
      });
    }
  }
}

const heroSection = document.querySelector("#hero");
const heroTitleStage = heroSection?.querySelector(".hero-title-stage");
const heroTitleFrame = heroSection?.querySelector(".hero-title-frame");

if (heroTitleFrame && heroTitleStage) {
  const drawHeroSelection = () => heroTitleFrame.classList.add("is-drawn");

  if (!introScreen || introScreen.classList.contains("is-hidden") || prefersReducedMotion) {
    drawHeroSelection();
  } else {
    const introStateObserver = new MutationObserver(() => {
      if (introScreen.classList.contains("is-hidden")) {
        drawHeroSelection();
        introStateObserver.disconnect();
      }
    });
    introStateObserver.observe(introScreen, { attributes: true, attributeFilter: ["class"] });
  }

  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
  const cropHandles = Array.from(heroTitleFrame.querySelectorAll("[data-resize-corner]"));

  const readCropBounds = () => {
    const bounds = heroTitleFrame.getBoundingClientRect();
    return { left: bounds.left, top: bounds.top, right: bounds.right, bottom: bounds.bottom };
  };

  const writeCropBounds = ({ left, top, right, bottom }) => {
    const stageBounds = heroTitleStage.getBoundingClientRect();
    heroTitleFrame.style.inset = "auto";
    heroTitleFrame.style.left = `${left - stageBounds.left}px`;
    heroTitleFrame.style.top = `${top - stageBounds.top}px`;
    heroTitleFrame.style.width = `${right - left}px`;
    heroTitleFrame.style.height = `${bottom - top}px`;
  };

  const resizeCropFromCorner = (corner, startBounds, deltaX, deltaY) => {
    const sectionBounds = heroSection.getBoundingClientRect();
    const edge = 14;
    const minLeft = sectionBounds.left + edge;
    const maxRight = sectionBounds.right - edge;
    const minTop = sectionBounds.top + edge;
    const maxBottom = sectionBounds.bottom - edge;
    const minWidth = Math.min(64, Math.max(1, maxRight - minLeft));
    const minHeight = Math.min(44, Math.max(1, maxBottom - minTop));
    let { left, top, right, bottom } = startBounds;

    if (corner.endsWith("l")) {
      left = clamp(startBounds.left + deltaX, minLeft, startBounds.right - minWidth);
    } else {
      right = clamp(startBounds.right + deltaX, startBounds.left + minWidth, maxRight);
    }

    if (corner.startsWith("t")) {
      top = clamp(startBounds.top + deltaY, minTop, startBounds.bottom - minHeight);
    } else {
      bottom = clamp(startBounds.bottom + deltaY, startBounds.top + minHeight, maxBottom);
    }

    writeCropBounds({ left, top, right, bottom });
  };

  const resetCropFrame = () => {
    ["inset", "left", "top", "right", "bottom", "width", "height"].forEach((property) => {
      heroTitleFrame.style.removeProperty(property);
    });
  };

  let resizeState = null;

  cropHandles.forEach((handle) => {
    handle.addEventListener("pointerdown", (event) => {
      if ((event.pointerType === "mouse" && event.button !== 0) || !event.isPrimary) return;

      event.preventDefault();
      handle.focus({ preventScroll: true });
      resizeState = {
        handle,
        corner: handle.dataset.resizeCorner,
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        startBounds: readCropBounds(),
      };
      handle.setPointerCapture(event.pointerId);
    });

    handle.addEventListener("pointermove", (event) => {
      if (!resizeState || resizeState.handle !== handle || event.pointerId !== resizeState.pointerId) return;

      resizeCropFromCorner(
        resizeState.corner,
        resizeState.startBounds,
        event.clientX - resizeState.startX,
        event.clientY - resizeState.startY,
      );
    });

    const finishResize = (event) => {
      if (!resizeState || resizeState.handle !== handle || event.pointerId !== resizeState.pointerId) return;

      const pointerId = resizeState.pointerId;
      resizeState = null;
      if (event.type !== "lostpointercapture" && handle.hasPointerCapture(pointerId)) {
        handle.releasePointerCapture(pointerId);
      }
    };

    handle.addEventListener("pointerup", finishResize);
    handle.addEventListener("pointercancel", finishResize);
    handle.addEventListener("lostpointercapture", finishResize);

    handle.addEventListener("keydown", (event) => {
      if (event.key === "Home") {
        event.preventDefault();
        resetCropFrame();
        return;
      }

      const step = event.shiftKey ? 32 : 12;
      const moves = {
        ArrowLeft: [-step, 0],
        ArrowRight: [step, 0],
        ArrowUp: [0, -step],
        ArrowDown: [0, step],
      };
      const movement = moves[event.key];
      if (!movement) return;

      event.preventDefault();
      resizeCropFromCorner(handle.dataset.resizeCorner, readCropBounds(), movement[0], movement[1]);
    });
  });

  window.addEventListener("resize", () => {
    if (!heroTitleFrame.style.width || !heroTitleFrame.style.height) return;

    const sectionBounds = heroSection.getBoundingClientRect();
    const frameBounds = readCropBounds();
    const edge = 14;
    const width = Math.min(frameBounds.right - frameBounds.left, sectionBounds.width - edge * 2);
    const height = Math.min(frameBounds.bottom - frameBounds.top, sectionBounds.height - edge * 2);
    const left = clamp(frameBounds.left, sectionBounds.left + edge, sectionBounds.right - edge - width);
    const top = clamp(frameBounds.top, sectionBounds.top + edge, sectionBounds.bottom - edge - height);
    writeCropBounds({ left, top, right: left + width, bottom: top + height });
  });
}

const aboutSection = document.querySelector("#about");
const aboutPortraitFrame = aboutSection?.querySelector(".about-portrait-frame");
const aboutTabs = Array.from(aboutSection?.querySelectorAll('[role="tab"]') ?? []);
const aboutDesignToggle = aboutSection?.querySelector("#about-design-toggle");

if (aboutTabs.length) {
  const activateAboutTab = (selectedTab, moveFocus = false) => {
    aboutTabs.forEach((tab) => {
      const isSelected = tab === selectedTab;
      tab.classList.toggle("is-active", isSelected);
      tab.setAttribute("aria-selected", String(isSelected));
      tab.tabIndex = isSelected ? 0 : -1;

      const panel = aboutSection.querySelector(`#${tab.getAttribute("aria-controls")}`);
      if (panel) panel.hidden = !isSelected;
    });

    if (moveFocus) selectedTab.focus();
  };

  aboutTabs.forEach((tab, index) => {
    tab.addEventListener("click", () => activateAboutTab(tab));
    tab.addEventListener("keydown", (event) => {
      let nextIndex = index;
      if (event.key === "ArrowRight") nextIndex = (index + 1) % aboutTabs.length;
      else if (event.key === "ArrowLeft") nextIndex = (index - 1 + aboutTabs.length) % aboutTabs.length;
      else if (event.key === "Home") nextIndex = 0;
      else if (event.key === "End") nextIndex = aboutTabs.length - 1;
      else return;

      event.preventDefault();
      activateAboutTab(aboutTabs[nextIndex], true);
    });
  });
}

if (aboutSection && aboutDesignToggle) {
  aboutDesignToggle.addEventListener("click", () => {
    const isEnabled = aboutDesignToggle.getAttribute("aria-pressed") !== "true";
    aboutDesignToggle.setAttribute("aria-pressed", String(isEnabled));
    aboutSection.classList.toggle("is-design-view", isEnabled);
  });
}

if (aboutSection && !prefersReducedMotion && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
  let pendingCursorX = 0;
  let pendingCursorY = 0;
  let cursorFrame = 0;

  aboutSection.addEventListener("pointermove", (event) => {
    const bounds = aboutSection.getBoundingClientRect();
    pendingCursorX = event.clientX - bounds.left;
    pendingCursorY = event.clientY - bounds.top;
    if (cursorFrame) return;

    cursorFrame = window.requestAnimationFrame(() => {
      aboutSection.style.setProperty("--about-cursor-x", `${pendingCursorX}px`);
      aboutSection.style.setProperty("--about-cursor-y", `${pendingCursorY}px`);
      aboutSection.classList.add("is-pointer-active");
      cursorFrame = 0;
    });
  });

  aboutSection.addEventListener("pointerleave", () => {
    if (cursorFrame) window.cancelAnimationFrame(cursorFrame);
    cursorFrame = 0;
    aboutSection.classList.remove("is-pointer-active");
  });

  if (aboutPortraitFrame) {
    aboutPortraitFrame.addEventListener("pointermove", (event) => {
      const bounds = aboutPortraitFrame.getBoundingClientRect();
      const offsetX = (event.clientX - bounds.left) / bounds.width - 0.5;
      const offsetY = (event.clientY - bounds.top) / bounds.height - 0.5;
      aboutPortraitFrame.style.setProperty("--about-tilt-x", `${(-offsetY * 4).toFixed(2)}deg`);
      aboutPortraitFrame.style.setProperty("--about-tilt-y", `${(offsetX * 5).toFixed(2)}deg`);
    });

    aboutPortraitFrame.addEventListener("pointerleave", () => {
      aboutPortraitFrame.style.setProperty("--about-tilt-x", "0deg");
      aboutPortraitFrame.style.setProperty("--about-tilt-y", "0deg");
    });
  }
}

if (menuToggle && siteNav) {
  // Small mobile-nav helper for better usability on narrow screens.
  menuToggle.addEventListener("click", () => {
    const isOpen = siteNav.classList.toggle("is-open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
  });

  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      siteNav.classList.remove("is-open");
      menuToggle.setAttribute("aria-expanded", "false");
    });
  });
}

document.querySelectorAll("[data-cert-carousel]").forEach((carousel) => {
  const viewport = carousel.querySelector(".certification-carousel__viewport");
  const track = carousel.querySelector("[data-cert-track]");
  const cards = Array.from(track?.children ?? []);
  const prevButton = carousel.querySelector("[data-cert-prev]");
  const nextButton = carousel.querySelector("[data-cert-next]");
  const dotsContainer = carousel.querySelector("[data-cert-dots]");

  if (!viewport || !track || !cards.length) {
    return;
  }

  let pageIndex = 0;
  let pages = [];
  let slidesPerView = 1;
  let touchStartX = 0;
  let touchDeltaX = 0;

  const getSlidesPerView = () => 1;

  const buildPages = () => {
    slidesPerView = getSlidesPerView();
    carousel.style.setProperty("--certificates-per-view", String(slidesPerView));

    pages = [];

    for (let start = 0; start < cards.length; start += slidesPerView) {
      pages.push(start);
    }

    pageIndex = Math.min(pageIndex, Math.max(pages.length - 1, 0));
  };

  const renderDots = () => {
    if (!dotsContainer) {
      return;
    }

    dotsContainer.replaceChildren();

    pages.forEach((_, currentPage) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "certification-carousel__dot";
      dot.setAttribute("aria-label", `Go to certificate page ${currentPage + 1}`);
      dot.classList.toggle("is-active", currentPage === pageIndex);
      dot.addEventListener("click", () => {
        pageIndex = currentPage;
        renderCarousel();
      });
      dotsContainer.append(dot);
    });
  };

  const renderCarousel = () => {
    const offset = pageIndex * viewport.clientWidth;
    track.style.transform = `translate3d(${-offset}px, 0, 0)`;

    if (prevButton) {
      prevButton.disabled = pageIndex === 0;
    }

    if (nextButton) {
      nextButton.disabled = pageIndex >= pages.length - 1;
    }

    if (dotsContainer) {
      Array.from(dotsContainer.children).forEach((dot, currentPage) => {
        dot.classList.toggle("is-active", currentPage === pageIndex);
      });
    }
  };

  const syncCarousel = () => {
    buildPages();
    renderDots();
    renderCarousel();
  };

  if (prevButton) {
    prevButton.addEventListener("click", () => {
      if (pageIndex === 0) {
        return;
      }

      pageIndex -= 1;
      renderCarousel();
    });
  }

  if (nextButton) {
    nextButton.addEventListener("click", () => {
      if (pageIndex >= pages.length - 1) {
        return;
      }

      pageIndex += 1;
      renderCarousel();
    });
  }

  carousel.tabIndex = 0;

  carousel.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft" && pageIndex > 0) {
      event.preventDefault();
      pageIndex -= 1;
      renderCarousel();
    }

    if (event.key === "ArrowRight" && pageIndex < pages.length - 1) {
      event.preventDefault();
      pageIndex += 1;
      renderCarousel();
    }
  });

  carousel.addEventListener("touchstart", (event) => {
    touchStartX = event.changedTouches[0].clientX;
    touchDeltaX = 0;
  }, { passive: true });

  carousel.addEventListener("touchmove", (event) => {
    touchDeltaX = event.changedTouches[0].clientX - touchStartX;
  }, { passive: true });

  carousel.addEventListener("touchend", () => {
    if (Math.abs(touchDeltaX) < 48) {
      return;
    }

    if (touchDeltaX < 0 && pageIndex < pages.length - 1) {
      pageIndex += 1;
      renderCarousel();
      return;
    }

    if (touchDeltaX > 0 && pageIndex > 0) {
      pageIndex -= 1;
      renderCarousel();
    }
  });

  window.addEventListener("resize", syncCarousel);
  syncCarousel();
});

document.querySelectorAll("[data-slider]").forEach((slider) => {
  const slides = Array.from(slider.querySelectorAll("[data-slide]"));
  const prevButton = slider.querySelector("[data-slider-prev]");
  const nextButton = slider.querySelector("[data-slider-next]");
  const status = slider.querySelector("[data-slider-status]");
  const isLooping = slider.hasAttribute("data-slider-loop");
  const supportsSwipe = slider.hasAttribute("data-slider-swipe");

  if (!slides.length) {
    return;
  }

  let index = 0;
  let touchStartX = 0;
  let touchDeltaX = 0;

  const goToSlide = (nextIndex) => {
    if (!slides.length) {
      return;
    }

    if (isLooping) {
      index = (nextIndex + slides.length) % slides.length;
    } else {
      index = Math.max(0, Math.min(nextIndex, slides.length - 1));
    }

    renderSlider();
  };

  const renderSlider = () => {
    slides.forEach((slide, slideIndex) => {
      slide.classList.toggle("is-active", slideIndex === index);
    });

    if (status) {
      status.textContent = `${index + 1} / ${slides.length}`;
    }

    if (prevButton) {
      prevButton.disabled = slides.length <= 1 || (!isLooping && index === 0);
    }

    if (nextButton) {
      nextButton.disabled = slides.length <= 1 || (!isLooping && index === slides.length - 1);
    }
  };

  if (prevButton) {
    prevButton.addEventListener("click", () => {
      goToSlide(index - 1);
    });
  }

  if (nextButton) {
    nextButton.addEventListener("click", () => {
      goToSlide(index + 1);
    });
  }

  if (supportsSwipe) {
    slider.tabIndex = 0;

    slider.addEventListener("touchstart", (event) => {
      touchStartX = event.changedTouches[0].clientX;
      touchDeltaX = 0;
    }, { passive: true });

    slider.addEventListener("touchmove", (event) => {
      touchDeltaX = event.changedTouches[0].clientX - touchStartX;
    }, { passive: true });

    slider.addEventListener("touchend", () => {
      if (Math.abs(touchDeltaX) < 48) {
        return;
      }

      if (touchDeltaX < 0) {
        goToSlide(index + 1);
        return;
      }

      goToSlide(index - 1);
    });

    slider.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        goToSlide(index - 1);
      }

      if (event.key === "ArrowRight") {
        event.preventDefault();
        goToSlide(index + 1);
      }
    });
  }

  renderSlider();
});

document.querySelectorAll("[data-activity-photo-slider]").forEach((photoSlider) => {
  const photos = Array.from(photoSlider.querySelectorAll("[data-activity-photo]"));
  const prevButton = photoSlider.querySelector("[data-activity-photo-prev]");
  const nextButton = photoSlider.querySelector("[data-activity-photo-next]");
  const status = photoSlider.querySelector("[data-activity-photo-status]");

  if (!photos.length) {
    return;
  }

  let photoIndex = 0;
  let touchStartX = 0;
  let touchDeltaX = 0;

  const renderPhoto = () => {
    photos.forEach((photo, currentIndex) => {
      photo.classList.toggle("is-active", currentIndex === photoIndex);
    });

    if (status) {
      status.textContent = `${photoIndex + 1} / ${photos.length}`;
    }

    if (prevButton) {
      prevButton.disabled = photos.length <= 1;
    }

    if (nextButton) {
      nextButton.disabled = photos.length <= 1;
    }
  };

  const goToPhoto = (nextIndex) => {
    photoIndex = (nextIndex + photos.length) % photos.length;
    renderPhoto();
  };

  if (prevButton) {
    prevButton.addEventListener("click", () => {
      goToPhoto(photoIndex - 1);
    });
  }

  if (nextButton) {
    nextButton.addEventListener("click", () => {
      goToPhoto(photoIndex + 1);
    });
  }

  photoSlider.tabIndex = 0;

  photoSlider.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      goToPhoto(photoIndex - 1);
    }

    if (event.key === "ArrowRight") {
      event.preventDefault();
      goToPhoto(photoIndex + 1);
    }
  });

  photoSlider.addEventListener("touchstart", (event) => {
    touchStartX = event.changedTouches[0].clientX;
    touchDeltaX = 0;
  }, { passive: true });

  photoSlider.addEventListener("touchmove", (event) => {
    touchDeltaX = event.changedTouches[0].clientX - touchStartX;
  }, { passive: true });

  photoSlider.addEventListener("touchend", () => {
    if (Math.abs(touchDeltaX) < 48) {
      return;
    }

    if (touchDeltaX < 0) {
      goToPhoto(photoIndex + 1);
      return;
    }

    goToPhoto(photoIndex - 1);
  });

  renderPhoto();
});

/* ---------------------------------------------------------------------------
 * UI polish: scroll reveal, scroll-spy nav, progress bar, header state,
 * stat counters, role rotator, card glow, and back-to-top.
 * ------------------------------------------------------------------------- */

// 1. Reveal-on-scroll using IntersectionObserver
const revealEls = document.querySelectorAll("[data-reveal]");

if (revealEls.length) {
  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );

    revealEls.forEach((el) => revealObserver.observe(el));
  }
}

// 2. Scroll-spy: highlight the nav link for the section in view
const sections = Array.from(document.querySelectorAll("main section[id]"));
const navLinkMap = new Map();
navLinks.forEach((link) => {
  const id = link.getAttribute("href")?.replace("#", "");
  if (id) {
    navLinkMap.set(id, link);
  }
});

if (sections.length && "IntersectionObserver" in window) {
  const spyObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const link = navLinkMap.get(entry.target.id);
          if (!link) {
            return;
          }
          navLinks.forEach((l) => l.classList.remove("is-active"));
          link.classList.add("is-active");
        }
      });
    },
    { rootMargin: "-45% 0px -50% 0px", threshold: 0 }
  );

  sections.forEach((section) => spyObserver.observe(section));
}

// 3. Scroll progress bar + sticky header state + back-to-top visibility
const progressBar = document.querySelector("#scroll-progress-bar");
const siteHeader = document.querySelector("#site-header");
const backToTop = document.querySelector("#back-to-top");
let scrollTicking = false;

const updateOnScroll = () => {
  const scrollTop = window.scrollY || document.documentElement.scrollTop;
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  const progress = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;

  if (progressBar) {
    progressBar.style.width = `${progress}%`;
  }

  if (siteHeader) {
    siteHeader.classList.toggle("is-scrolled", scrollTop > 12);
  }

  if (backToTop) {
    backToTop.classList.toggle("is-visible", scrollTop > 600);
  }

  scrollTicking = false;
};

window.addEventListener(
  "scroll",
  () => {
    if (!scrollTicking) {
      window.requestAnimationFrame(updateOnScroll);
      scrollTicking = true;
    }
  },
  { passive: true }
);

updateOnScroll();

if (backToTop) {
  backToTop.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
  });
}

// 4. Animated stat counters in the hero
const counters = document.querySelectorAll("[data-count-target]");

const runCounter = (el) => {
  const target = Number(el.getAttribute("data-count-target")) || 0;

  if (prefersReducedMotion) {
    el.textContent = String(target);
    return;
  }

  const duration = 1200;
  let startTime = null;

  const step = (timestamp) => {
    if (startTime === null) {
      startTime = timestamp;
    }
    const progress = Math.min((timestamp - startTime) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = String(Math.round(eased * target));

    if (progress < 1) {
      window.requestAnimationFrame(step);
    }
  };

  window.requestAnimationFrame(step);
};

if (counters.length && "IntersectionObserver" in window) {
  const pendingCounters = new Set();
  const counterObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          if (introScreen && !introScreen.classList.contains("is-hidden")) {
            pendingCounters.add(entry.target);
            return;
          }

          pendingCounters.delete(entry.target);
          runCounter(entry.target);
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.6 }
  );

  counters.forEach((el) => counterObserver.observe(el));

  if (introScreen && !introScreen.classList.contains("is-hidden")) {
    const introCounterObserver = new MutationObserver(() => {
      if (!introScreen.classList.contains("is-hidden")) return;

      pendingCounters.forEach((el) => {
        const bounds = el.getBoundingClientRect();
        if (bounds.bottom > 0 && bounds.top < window.innerHeight) {
          pendingCounters.delete(el);
          runCounter(el);
          counterObserver.unobserve(el);
        }
      });
      introCounterObserver.disconnect();
    });

    introCounterObserver.observe(introScreen, { attributes: true, attributeFilter: ["class"] });
  }
} else {
  counters.forEach((el) => {
    el.textContent = el.getAttribute("data-count-target") || el.textContent;
  });
}

// 5. Rotating hero role words
const rotateEl = document.querySelector("#hero-rotate");

if (rotateEl && !prefersReducedMotion) {
  const words = [
    "clean web interfaces",
    "smooth user experiences",
    "responsive dashboards",
  ];
  let wordIndex = 0;
  rotateEl.textContent = words[wordIndex];

  window.setInterval(() => {
    wordIndex = (wordIndex + 1) % words.length;
    rotateEl.style.opacity = "0";
    rotateEl.style.transform = "translateY(4px)";

    window.setTimeout(() => {
      rotateEl.textContent = words[wordIndex];
      rotateEl.style.opacity = "1";
      rotateEl.style.transform = "translateY(0)";
    }, 650);
  }, 4800);
}
