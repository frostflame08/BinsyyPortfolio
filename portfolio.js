(() => {
  const filterButtons = Array.from(document.querySelectorAll(".filter-button"));
  const projectCards = Array.from(document.querySelectorAll(".project-card"));
  const emptyState = document.querySelector("#empty-state");

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const filter = button.dataset.filter;
      filterButtons.forEach((item) => {
        const selected = item === button;
        item.classList.toggle("is-active", selected);
        item.setAttribute("aria-pressed", String(selected));
      });

      let visibleCount = 0;
      projectCards.forEach((card) => {
        const visible = filter === "all" || card.dataset.category === filter;
        card.hidden = !visible;
        if (visible) visibleCount += 1;
      });
      emptyState.hidden = visibleCount > 0;
      measureAmbientStops();
    });
  });

  document.querySelectorAll("[data-open-case]").forEach((link) => {
    link.addEventListener("click", () => {
      const caseStudy = document.getElementById(link.dataset.openCase);
      if (caseStudy instanceof HTMLDetailsElement) caseStudy.open = true;
    });
  });

  const systemPreviewButtons = Array.from(document.querySelectorAll(".system-preview-tab"));
  const systemPreviewPanels = Array.from(document.querySelectorAll(".system-preview-panel"));
  const cinematicMotionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
  const cinematicTimers = new WeakMap();
  let cinematicAnimationEnabled = false;
  if ("IntersectionObserver" in window && !cinematicMotionPreference.matches) {
    cinematicAnimationEnabled = true;
    document.documentElement.classList.add("cinematic-ready");
    const cinematicObserver = new IntersectionObserver((entries, currentObserver) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          replayCinematicFlow(entry.target);
          currentObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.25 });
    document.querySelectorAll("[data-cinematic-flow]").forEach((flow) => cinematicObserver.observe(flow));
  }

  function stopCinematicFlow(flow) {
    const timer = cinematicTimers.get(flow);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      cinematicTimers.delete(flow);
    }
  }

  function replayCinematicFlow(flow) {
    if (!cinematicAnimationEnabled) return;
    stopCinematicFlow(flow);
    const play = () => {
      flow.classList.remove("is-playing");
      void flow.offsetWidth;
      flow.classList.add("is-playing");
      const animationDuration = flow.getAnimations({ subtree: true }).reduce((latestEnd, animation) => {
        const effect = animation.effect;
        if (!effect) return latestEnd;
        const endTime = effect.getComputedTiming().endTime;
        return Number.isFinite(endTime) ? Math.max(latestEnd, endTime) : latestEnd;
      }, 0);
      cinematicTimers.set(flow, window.setTimeout(play, animationDuration + 5000));
    };
    play();
  }

  systemPreviewButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const panel = document.getElementById(button.dataset.previewTarget);
      if (!(panel instanceof HTMLElement) || !systemPreviewPanels.includes(panel)) {
        throw new Error(`Missing system preview panel: ${button.dataset.previewTarget}`);
      }

      systemPreviewButtons.forEach((item) => {
        const selected = item === button;
        item.classList.toggle("is-active", selected);
        item.setAttribute("aria-pressed", String(selected));
      });
      systemPreviewPanels.forEach((item) => {
        item.hidden = item !== panel;
        if (item !== panel) stopCinematicFlow(item);
      });
      replayCinematicFlow(panel);
    });
  });

  const revealItems = Array.from(document.querySelectorAll(".reveal"));
  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.documentElement.classList.add("reveal-ready");
    const observer = new IntersectionObserver((entries, currentObserver) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          currentObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealItems.forEach((item) => observer.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add("is-visible"));
  }

  const resumeDialog = document.querySelector("#resume-dialog");
  const resumeCloseButton = resumeDialog.querySelector("[data-close-resume]");
  document.querySelectorAll("[data-open-resume]").forEach((button) => {
    button.addEventListener("click", () => {
      resumeDialog.showModal();
      document.body.classList.add("resume-dialog-open");
      resumeCloseButton.focus();
    });
  });
  resumeCloseButton.addEventListener("click", () => resumeDialog.close());
  resumeDialog.addEventListener("click", (event) => {
    if (event.target === resumeDialog) resumeDialog.close();
  });
  resumeDialog.addEventListener("close", () => {
    document.body.classList.remove("resume-dialog-open");
  });

  const dialog = document.querySelector("#workflow-dialog");
  const canvas = document.querySelector("#workflow-canvas");
  const diagram = document.querySelector("#workflow-diagram");
  const zoomLabel = document.querySelector(".zoom-reset");
  const closeButton = dialog.querySelector("[data-close-workflow]");
  let previousFocus = null;
  let zoom = 1;

  const updateZoom = () => {
    diagram.style.transform = `scale(${zoom})`;
    zoomLabel.textContent = `${Math.round(zoom * 100)}%`;
  };

  const closeDialog = () => {
    dialog.hidden = true;
    document.body.classList.remove("dialog-open");
    zoom = 1;
    updateZoom();
    if (previousFocus instanceof HTMLElement) previousFocus.focus();
  };

  document.querySelector(".workflow-launch").addEventListener("click", (event) => {
    previousFocus = event.currentTarget;
    dialog.hidden = false;
    document.body.classList.add("dialog-open");
    closeButton.focus();
  });

  dialog.querySelectorAll("[data-close-workflow]").forEach((button) => button.addEventListener("click", closeDialog));
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) closeDialog();
  });
  document.addEventListener("keydown", (event) => {
    if (dialog.hidden) return;
    if (event.key === "Escape") closeDialog();
    if (event.key === "Tab") {
      const controls = Array.from(dialog.querySelectorAll("button:not(:disabled)"));
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  dialog.querySelectorAll("[data-zoom]").forEach((button) => {
    button.addEventListener("click", () => {
      if (button.dataset.zoom === "in") zoom = Math.min(1.5, zoom + 0.1);
      if (button.dataset.zoom === "out") zoom = Math.max(0.7, zoom - 0.1);
      if (button.dataset.zoom === "reset") zoom = 1;
      updateZoom();
    });
  });
  canvas.addEventListener("wheel", (event) => {
    if (dialog.hidden) return;
    event.preventDefault();
    zoom = Math.min(1.5, Math.max(0.7, zoom + (event.deltaY < 0 ? 0.05 : -0.05)));
    updateZoom();
  }, { passive: false });

  const ambientBackground = document.querySelector(".ambient-background");
  const ambientScenes = [
    { id: "home", color: [42, 45, 31], accent: [133, 145, 91] },
    { id: "work", color: [24, 34, 49], accent: [102, 122, 151] },
    { id: "about", color: [40, 34, 49], accent: [130, 112, 145] },
    { id: "skills", color: [21, 46, 40], accent: [91, 145, 122] },
    { id: "experience", color: [46, 37, 29], accent: [146, 112, 76] },
    { id: "contact", color: [40, 42, 32], accent: [130, 140, 92] },
  ];
  const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reduceBackgroundMotion = motionPreference.matches;
  let ambientStops = [];
  let framePending = false;
  let previousBaseColor = "";
  let previousAccentColor = "";
  let previousParallax = "";

  function measureAmbientStops() {
    const metrics = ambientScenes
      .map((scene) => {
        const section = document.getElementById(scene.id);
        if (!section) return null;
        const bounds = section.getBoundingClientRect();
        return {
          scene,
          top: bounds.top + window.scrollY,
          height: bounds.height,
        };
      })
      .filter(Boolean);

    if (!metrics.length) return;
    ambientStops = [{ position: metrics[0].top, scene: metrics[0].scene }];

    for (let index = 1; index < metrics.length; index += 1) {
      const previous = metrics[index - 1];
      const current = metrics[index];
      const halfTransition = Math.min(
        window.innerHeight * 0.42,
        previous.height * 0.38,
        current.height * 0.38,
      );
      ambientStops.push(
        { position: current.top - halfTransition, scene: previous.scene },
        { position: current.top + halfTransition, scene: current.scene },
      );
    }

    renderAmbientBackground();
  }

  function renderAmbientBackground() {
    if (!ambientBackground || !ambientStops.length) return;

    const viewportCenter = window.scrollY + window.innerHeight * 0.5;
    let fromScene = ambientStops[0].scene;
    let toScene = fromScene;
    let amount = 0;

    if (!reduceBackgroundMotion) {
      const nextStopIndex = ambientStops.findIndex((stop) => stop.position > viewportCenter);
      if (nextStopIndex === -1) {
        fromScene = ambientStops[ambientStops.length - 1].scene;
        toScene = fromScene;
      } else if (nextStopIndex > 0) {
        const fromStop = ambientStops[nextStopIndex - 1];
        const toStop = ambientStops[nextStopIndex];
        fromScene = fromStop.scene;
        toScene = toStop.scene;
        const distance = toStop.position - fromStop.position;
        amount = distance > 0 ? (viewportCenter - fromStop.position) / distance : 1;
      }
    }

    const blend = (from, to) => from.map((value, index) => Math.round(value + (to[index] - value) * amount)).join(", ");
    const baseColor = blend(fromScene.color, toScene.color);
    const accentColor = blend(fromScene.accent, toScene.accent);
    if (baseColor !== previousBaseColor) {
      ambientBackground.style.setProperty("--ambient-rgb", baseColor);
      previousBaseColor = baseColor;
    }
    if (accentColor !== previousAccentColor) {
      ambientBackground.style.setProperty("--ambient-accent-rgb", accentColor);
      previousAccentColor = accentColor;
    }

    const parallax = reduceBackgroundMotion
      ? "0px"
      : `${-Math.round(Math.min(window.innerHeight * 0.1, window.scrollY * 0.018))}px`;
    if (parallax !== previousParallax) {
      ambientBackground.style.setProperty("--ambient-parallax", parallax);
      previousParallax = parallax;
    }
  }

  function scheduleAmbientFrame() {
    if (framePending) return;
    framePending = true;
    window.requestAnimationFrame(() => {
      framePending = false;
      renderAmbientBackground();
    });
  }

  window.addEventListener("scroll", scheduleAmbientFrame, { passive: true });
  window.addEventListener("resize", measureAmbientStops, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) scheduleAmbientFrame();
  });

  if ("ResizeObserver" in window) {
    const pageObserver = new ResizeObserver(measureAmbientStops);
    pageObserver.observe(document.querySelector("main"));
  }

  motionPreference.addEventListener("change", (event) => {
    reduceBackgroundMotion = event.matches;
    renderAmbientBackground();
  });
  measureAmbientStops();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureAmbientStops);
})();
