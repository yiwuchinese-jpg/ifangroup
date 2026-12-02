(() => {
  const form = document.querySelector("#cotacao-brasil");
  const quoteSection = form.closest("section");
  const query = new URLSearchParams(location.search);
  const enquiryChoice = form.querySelector(".campaign-inquiry-choice");
  let interest = "";

  const topics = {
    cotacao: "Preço de revenda",
    distribuicao: "Distribuição",
    amostras: "Amostras",
    oem: "Marca própria",
    odm: "Desenvolvimento sob medida",
  };

  function marketingAllowed() {
    return consent?.marketing === true;
  }

  const consentKey = "ifan_consent_v1";
  const pixelId = "1277417160921542";
  const cookieNotice = document.querySelector("#brazil-cookie-notice");
  const cookieSettings = document.querySelector(".brazil-cookie-settings");
  let consent = readConsent();
  let pixelStarted = false;

  function readConsent() {
    try {
      const saved = JSON.parse(localStorage.getItem(consentKey));
      return saved?.version === 1 && typeof saved.marketing === "boolean" ? saved : null;
    } catch {
      return null;
    }
  }

  function syncPixel() {
    if (!marketingAllowed()) {
      if (pixelStarted) window.fbq("consent", "revoke");
      return;
    }
    if (pixelStarted) {
      window.fbq("consent", "grant");
      return;
    }
    if (!window.fbq) {
      const pixel = window.fbq = function () {
        if (pixel.callMethod) pixel.callMethod.apply(pixel, arguments);
        else pixel.queue.push(arguments);
      };
      pixel.push = pixel;
      pixel.queue = [];
      pixel.loaded = true;
      pixel.version = "2.0";
      window._fbq = pixel;

      const script = document.createElement("script");
      script.async = true;
      script.src = "https://connect.facebook.net/en_US/fbevents.js";
      document.head.append(script);
    }
    pixelStarted = true;
    window.fbq("consent", "grant");
    window.fbq("set", "autoConfig", false, pixelId);
    window.fbq("init", pixelId);
    window.fbq("track", "PageView");
  }

  function showCookieNotice(show) {
    cookieNotice.hidden = !show;
    cookieSettings.setAttribute("aria-expanded", String(show));
  }

  cookieSettings.hidden = false;
  showCookieNotice(!consent);
  syncPixel();
  cookieSettings.addEventListener("click", () => {
    showCookieNotice(cookieNotice.hidden);
    if (!cookieNotice.hidden) cookieNotice.focus({ preventScroll: true });
  });
  cookieNotice.addEventListener("click", event => {
    const choice = event.target.closest("[data-ad-consent]");
    if (!choice) return;
    const restoreFocus = choice.matches(":focus-visible");
    consent = { version: 1, ts: Date.now(), statistics: consent?.statistics === true, marketing: choice.dataset.adConsent === "grant" };
    try {
      localStorage.setItem(consentKey, JSON.stringify(consent));
    } catch {
      // Respect the choice for this page when browser storage is unavailable.
    }
    syncPixel();
    showCookieNotice(false);
    if (restoreFocus) {
      const footerVisible = cookieSettings.getBoundingClientRect().top < innerHeight;
      (footerVisible ? cookieSettings : document.querySelector(".hero-actions .button"))?.focus({ preventScroll: true });
    }
  });
  window.addEventListener("storage", event => {
    if (event.key !== consentKey && event.key !== null) return;
    consent = readConsent();
    syncPixel();
    showCookieNotice(!consent);
  });

  function track(event, channel) {
    if (marketingAllowed() && pixelStarted) window.fbq("track", event, { content_name: "IFAN Brasil B2B", contact_channel: channel });
  }

  function showStatus(status, message, error = false) {
    status.toggleAttribute("data-error", error);
    status.textContent = message;
  }

  const channels = [...document.querySelectorAll("[data-brazil-whatsapp], [data-brazil-email]")].map(link => {
    const destination = new URL(link.href);
    const channel = link.hasAttribute("data-brazil-whatsapp") ? "whatsapp" : "email";
    const field = channel === "whatsapp" ? "text" : "body";
    link.addEventListener("click", () => track("Contact", channel));
    return { link, destination, field, message: destination.searchParams.get(field) || "" };
  });

  function selectInterest(value = "") {
    interest = value;
    enquiryChoice.hidden = !value;
    enquiryChoice.textContent = value ? "Interesse: " + value : "";
    for (const { link, destination, field, message } of channels) {
      destination.searchParams.set(field, value ? message + "\nInteresse: " + value : message);
      link.href = destination.href;
    }
  }

  function goToQuote() {
    if (location.hash !== "#contato") {
      try {
        history.pushState(null, "", "#contato");
      } catch {
        location.hash = "contato";
      }
    }
    quoteSection.focus({ preventScroll: true });
    quoteSection.scrollIntoView({ block: "start" });
  }

  document.addEventListener("click", event => {
    const link = event.target.closest("[data-brazil-topic], [data-brazil-product], [data-clear-inquiry], a.group-quote");
    if (link) {
      selectInterest(link.dataset.brazilProduct || topics[link.dataset.brazilTopic]);
      const isQuote = link.hash === "#contato" || link.matches(".group-quote");
      if (isQuote && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
        event.preventDefault();
        link.closest(".group-header")?.querySelector('.group-toggle[aria-expanded="true"]')?.click();
        goToQuote();
      }
    }
  });

  const pageToc = document.querySelector("[data-page-toc]");
  const tocToggle = pageToc.querySelector(".page-toc-toggle");
  const tocLinks = [...pageToc.querySelectorAll(".page-toc-panel a")];
  const tocTargets = tocLinks.map(link => document.getElementById(link.hash.slice(1)));

  function setTocOpen(open) {
    tocToggle.setAttribute("aria-expanded", String(open));
    tocToggle.setAttribute("aria-label", open ? "Fechar índice da página" : "Abrir índice da página");
    pageToc.toggleAttribute("data-open", open);
  }

  function updateTocSection() {
    const line = window.innerHeight * .31;
    let current = 0;
    tocTargets.forEach((target, index) => {
      if (target && target.getBoundingClientRect().top <= line) current = index;
    });
    tocLinks.forEach((link, index) => {
      if (index === current) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }

  tocToggle.addEventListener("click", () => setTocOpen(!pageToc.hasAttribute("data-open")));
  pageToc.addEventListener("click", event => {
    if (!event.target.closest(".page-toc-panel a") || !pageToc.hasAttribute("data-open")) return;
    setTocOpen(false);
    tocToggle.focus({ preventScroll: true });
  });
  document.addEventListener("click", event => {
    if (!pageToc.contains(event.target) && pageToc.hasAttribute("data-open")) setTocOpen(false);
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && pageToc.hasAttribute("data-open")) {
      setTocOpen(false);
      tocToggle.focus({ preventScroll: true });
    }
  });
  if ("IntersectionObserver" in window) {
    let tocObserver;
    function observeTocSections() {
      const height = window.innerHeight;
      const line = Math.floor(height * .31);
      tocObserver?.disconnect();
      tocObserver = new IntersectionObserver(updateTocSection, {
        rootMargin: `-${line - 2}px 0px -${height - line}px 0px`,
      });
      tocTargets.filter(Boolean).forEach(target => tocObserver.observe(target));
    }
    observeTocSections();
    window.addEventListener("resize", observeTocSections);
  }
  window.addEventListener("hashchange", updateTocSection);
  updateTocSection();

  function bindLeadForm(target, options) {
    const status = target.querySelector(".brazil-form-status");
    const submit = target.querySelector('button[type="submit"]');
    const submitLabel = submit.textContent.trim();
    let inflight = false;

    target.addEventListener("submit", async event => {
      event.preventDefault();
      if (inflight || submit.disabled) return;

      const payload = new FormData(target);
      if (payload.get("_gotcha")) return;
      const name = String(payload.get(options.nameField) || "").trim();
      const phone = String(payload.get("WhatsApp") || "").replace(/\D/g, "");
      if (!name) {
        showStatus(status, options.nameError, true);
        target.elements.namedItem(options.nameField).focus();
        return;
      }
      if (options.profileField) {
        const profile = String(payload.get(options.profileField) || "").trim();
        if (profile.length < 2) {
          showStatus(status, "Informe o link ou o @usuário do seu perfil.", true);
          target.elements.namedItem(options.profileField).focus();
          return;
        }
        payload.set(options.profileField, profile);
      }
      if (!/^(?:55)?[1-9]\d{9,10}$/.test(phone)) {
        showStatus(status, "Informe um WhatsApp válido com DDD.", true);
        target.elements.namedItem("WhatsApp").focus();
        return;
      }

      payload.set(options.nameField, name);
      payload.set("WhatsApp", phone.length <= 11 ? "+55" + phone : "+" + phone);
      options.prepare?.(payload);
      for (const key of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "utm_id"]) {
        const value = query.get(key)?.trim();
        if (value) payload.set(key, value.slice(0, 160));
      }

      inflight = true;
      submit.disabled = true;
      submit.textContent = "Enviando…";
      target.setAttribute("aria-busy", "true");
      showStatus(status, "");
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 12000);
      try {
        const response = await fetch(target.action, {
          method: "POST",
          headers: { Accept: "application/json" },
          body: payload,
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Falha no envio");
        submit.textContent = options.sentLabel;
        showStatus(status, options.successMessage);
        status.focus({ preventScroll: true });
        options.onSuccess?.();
      } catch {
        submit.disabled = false;
        submit.textContent = submitLabel;
        showStatus(status, options.failureMessage, true);
      } finally {
        window.clearTimeout(timeout);
        inflight = false;
        target.removeAttribute("aria-busy");
      }
    });
  }

  bindLeadForm(form, {
    nameField: "Empresa",
    nameError: "Informe o nome da empresa.",
    sentLabel: "Solicitação enviada",
    successMessage: "Solicitação enviada. A IFAN responderá pelo WhatsApp informado.",
    failureMessage: "Envio não confirmado. Tente novamente ou fale com a equipe pelo WhatsApp.",
    prepare: payload => { if (interest) payload.set("Interesse", interest); },
    onSuccess: () => track("Lead", "form"),
  });

  bindLeadForm(document.querySelector("#criadores-brasil"), {
    nameField: "Nome",
    nameError: "Informe seu nome.",
    profileField: "Perfil",
    sentLabel: "Perfil enviado",
    successMessage: "Recebemos seu perfil. A IFAN entrará em contato se houver oportunidade de parceria.",
    failureMessage: "Não foi possível enviar o perfil. Confira os dados e tente novamente.",
    onSuccess: () => track("SubmitApplication", "creator_form"),
  });

  const dialog = document.querySelector("#ver-material");
  const title = dialog.querySelector("h2");
  const stage = dialog.querySelector(".brazil-media-stage");
  const image = stage.querySelector("img");
  const player = stage.querySelector("video");
  const navigation = dialog.querySelector(".brazil-media-nav");
  const previous = navigation.querySelector("[data-prev-page]");
  const next = navigation.querySelector("[data-next-page]");
  const counter = navigation.querySelector("[data-page-label]");
  const zoom = navigation.querySelector("[data-zoom]");
  const error = dialog.querySelector(".brazil-media-error");
  const loading = dialog.querySelector("[data-media-loading]");
  const quote = dialog.querySelector("[data-media-quote]");
  let opener;
  let item;
  let pageNumber = 1;
  let navigateToQuote = false;

  const mediaIsOpen = () => dialog.hasAttribute("open");

  function openMedia(link) {
    if (!dialog.hasAttribute("data-preview-inline") && typeof dialog.showModal === "function") {
      try {
        dialog.showModal();
        return;
      } catch {
        // The embedded preview may have no usable modal viewport.
      }
    }
    const anchor = link.closest("[data-carousel], .impact-three-grid") || link.closest("section");
    if (anchor) anchor.after(dialog);
    dialog.classList.add("is-inline");
    dialog.setAttribute("open", "");
    dialog.scrollIntoView({ block: "start" });
    dialog.querySelector("[data-close-media]").focus({ preventScroll: true });
  }

  function closeMedia() {
    if (!dialog.classList.contains("is-inline") && typeof dialog.close === "function") {
      dialog.close();
      return;
    }
    dialog.removeAttribute("open");
    dialog.dispatchEvent(new Event("close"));
  }

  function resetZoom() {
    stage.classList.remove("is-zoomed");
    stage.scrollTo(0, 0);
    zoom.setAttribute("aria-pressed", "false");
    zoom.textContent = "Tamanho original";
  }

  function renderImage() {
    const paged = item.count > 1;
    error.hidden = true;
    resetZoom();
    zoom.disabled = true;
    loading.hidden = false;
    image.alt = paged ? item.title + " · página " + pageNumber : item.title;
    image.src = item.type === "document" ? item.source + pageNumber + ".webp" : item.source;
    previous.hidden = next.hidden = counter.hidden = !paged;
    previous.disabled = pageNumber <= 1;
    next.disabled = pageNumber >= item.count;
    counter.textContent = paged ? pageNumber + " / " + item.count : "";
  }

  function changePage(direction) {
    if (!item || item.type !== "document") return;
    const newPage = pageNumber + direction;
    if (newPage < 1 || newPage > item.count) return;
    pageNumber = newPage;
    renderImage();
  }

  document.addEventListener("click", event => {
    const link = event.target.closest("[data-material]");
    if (!link) return;
    event.preventDefault();
    if (mediaIsOpen()) {
      if (!dialog.classList.contains("is-inline")) return;
      closeMedia();
    }
    opener = link;
    item = {
      type: link.dataset.materialType,
      source: link.dataset.material,
      title: link.dataset.materialTitle,
      count: Number(link.dataset.pages || 1),
    };
    pageNumber = 1;
    title.textContent = item.title;
    error.hidden = true;
    loading.hidden = true;
    player.hidden = item.type !== "video";
    image.hidden = navigation.hidden = !player.hidden;
    openMedia(link);
    if (item.type === "video") {
      player.src = item.source;
      player.play().catch(() => {});
    } else {
      renderImage();
    }
  });

  for (const eventName of ["contextmenu", "dragstart"]) {
    document.addEventListener(eventName, event => {
      if (event.target.closest("img[data-protected-image]")) event.preventDefault();
    });
  }

  previous.addEventListener("click", () => changePage(-1));
  next.addEventListener("click", () => changePage(1));
  image.addEventListener("load", () => {
    if (!mediaIsOpen() || image.hidden) return;
    stage.style.setProperty("--media-original-width", image.naturalWidth + "px");
    loading.hidden = true;
    zoom.disabled = false;
  });
  zoom.addEventListener("click", () => {
    const expanded = stage.classList.toggle("is-zoomed");
    zoom.setAttribute("aria-pressed", String(expanded));
    zoom.textContent = expanded ? "Ajustar à tela" : "Tamanho original";
    if (!expanded) stage.scrollTo(0, 0);
  });
  for (const media of [image, player]) {
    media.addEventListener("error", () => {
      if (!mediaIsOpen() || !media.hasAttribute("src")) return;
      loading.hidden = true;
      error.hidden = false;
    });
  }
  dialog.querySelector("[data-close-media]").addEventListener("click", closeMedia);
  dialog.addEventListener("click", event => {
    if (event.target === dialog && !dialog.classList.contains("is-inline")) closeMedia();
  });
  dialog.addEventListener("keydown", event => {
    if (event.key === "Escape" && dialog.classList.contains("is-inline")) {
      event.preventDefault();
      closeMedia();
      return;
    }
    if (event.target === player || !item || item.type !== "document" || stage.classList.contains("is-zoomed")) return;
    const direction = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (direction) {
      event.preventDefault();
      changePage(direction);
    }
  });
  quote.addEventListener("click", event => {
    event.preventDefault();
    navigateToQuote = true;
    if (opener?.dataset.materialProduct) selectInterest(opener.dataset.materialProduct);
    closeMedia();
    goToQuote();
  });
  dialog.addEventListener("close", () => {
    player.pause();
    player.removeAttribute("src");
    player.load();
    image.removeAttribute("src");
    if (!navigateToQuote) {
      const focus = opener?.closest("[data-carousel-copy]")
        ? opener.closest("[data-carousel-viewport]")
        : opener;
      focus?.focus({ preventScroll: !dialog.classList.contains("is-inline") });
    }
    navigateToQuote = false;
    item = null;
  });
  function loadGalleryImage(img) {
    if (!img.dataset.lateSrc) return;
    img.src = img.dataset.lateSrc;
    delete img.dataset.lateSrc;
  }

  const galleryObserver = "IntersectionObserver" in window ? new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      galleryObserver.unobserve(target);
      loadGalleryImage(target);
    }
  }, { rootMargin: "230px" }) : null;

  function watchGalleryImages(root) {
    for (const img of root.querySelectorAll("img[data-late-src]")) {
      if (galleryObserver) galleryObserver.observe(img);
      else loadGalleryImage(img);
    }
  }
  watchGalleryImages(document);

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  for (const carousel of document.querySelectorAll("[data-carousel]")) {
    const viewport = carousel.querySelector("[data-carousel-viewport]");
    const rail = viewport.querySelector(".impact-carousel-rail");
    const content = rail.querySelector("[data-carousel-track]");
    const controls = carousel.querySelector("[data-carousel-controls]");
    const motion = controls.querySelector("[data-carousel-motion]");
    const label = carousel.getAttribute("aria-label");
    let duplicate;
    let period = 0;
    let animation = 0;
    let lastTime = 0;
    let position = 0;
    let visible = !("IntersectionObserver" in window);
    let userPaused = reducedMotion.matches;
    let hovered = false;
    let held = false;
    let releaseTimer;

    function updateMotionButton() {
      motion.textContent = userPaused ? "Animar" : "Pausar";
      motion.setAttribute("aria-label", (userPaused ? "Animar: " : "Pausar: ") + label);
    }

    function measure() {
      const overflowing = content.scrollWidth > viewport.clientWidth + 2;
      controls.hidden = !overflowing;
      if (!overflowing) return 0;
      return content.getBoundingClientRect().width + (parseFloat(getComputedStyle(rail).columnGap) || 0);
    }

    function appendDuplicate() {
      if (!period || duplicate) return;
      duplicate = content.cloneNode(true);
      duplicate.removeAttribute("data-carousel-track");
      duplicate.setAttribute("data-carousel-copy", "");
      duplicate.setAttribute("aria-hidden", "true");
      for (const link of duplicate.querySelectorAll("a, button")) link.tabIndex = -1;
      rail.append(duplicate);
      watchGalleryImages(duplicate);
    }

    function canRun() {
      return visible && period > 0 && !hovered && !held && !userPaused && !mediaIsOpen()
        && !document.hidden && !viewport.contains(document.activeElement);
    }

    function schedule() {
      if (animation || !canRun()) return;
      appendDuplicate();
      lastTime = 0;
      position = viewport.scrollLeft % period;
      animation = requestAnimationFrame(advance);
    }

    function advance(now) {
      animation = 0;
      if (!canRun()) return;
      if (lastTime) {
        position = (position + Math.min(now - lastTime, 60) * 0.032) % period;
        viewport.scrollLeft = position;
      }
      lastTime = now;
      animation = requestAnimationFrame(advance);
    }

    function hold(milliseconds = 2300) {
      held = true;
      window.clearTimeout(releaseTimer);
      releaseTimer = window.setTimeout(() => {
        held = false;
        schedule();
      }, milliseconds);
    }

    function step(direction) {
      if (!period) return;
      hold();
      appendDuplicate();
      const cardWidth = content.firstElementChild.getBoundingClientRect().width;
      const gap = parseFloat(getComputedStyle(content).columnGap) || 0;
      if (direction < 0 && viewport.scrollLeft < cardWidth) viewport.scrollLeft += period;
      if (direction > 0 && viewport.scrollLeft >= period) viewport.scrollLeft -= period;
      viewport.scrollBy({ left: direction * (cardWidth + gap), behavior: reducedMotion.matches ? "instant" : "smooth" });
    }

    motion.addEventListener("click", () => {
      userPaused = !userPaused;
      updateMotionButton();
      schedule();
    });
    controls.querySelector("[data-carousel-prev]").addEventListener("click", () => step(-1));
    controls.querySelector("[data-carousel-next]").addEventListener("click", () => step(1));
    carousel.addEventListener("pointerenter", event => { if (event.pointerType === "mouse") hovered = true; });
    carousel.addEventListener("pointerleave", event => {
      if (event.pointerType === "mouse") hovered = false;
      schedule();
    });
    viewport.addEventListener("pointerdown", () => hold(3500), { passive: true });
    viewport.addEventListener("wheel", event => { if (event.deltaX) hold(); }, { passive: true });
    carousel.addEventListener("focusout", () => window.setTimeout(schedule, 0));
    dialog.addEventListener("close", schedule);
    document.addEventListener("visibilitychange", schedule);
    reducedMotion.addEventListener("change", event => {
      if (event.matches) userPaused = true;
      updateMotionButton();
      schedule();
    });

    updateMotionButton();
    const resize = () => {
      period = measure();
      if (!period && duplicate) {
        duplicate.remove();
        duplicate = undefined;
      }
      schedule();
    };
    if ("ResizeObserver" in window) new ResizeObserver(resize).observe(viewport);
    resize();
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        schedule();
      }, { threshold: 0.1 }).observe(viewport);
    }
  }
})();
