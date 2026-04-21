(function () {
  const content = window.siteContent;
  const state = {
    lang: localStorage.getItem("mayara-lang") || "pt",
    theme: localStorage.getItem("mayara-theme") || "light",
    usdRate: 5.2,
    rateIsLive: false,
    selectedUsd: 1
  };

  const getValue = (path, source) =>
    path.split(".").reduce((current, key) => (current ? current[key] : undefined), source);

  const clearAndRender = (id, items, renderer) => {
    const root = document.getElementById(id);
    if (!root) return;
    root.innerHTML = "";
    items.forEach((item) => root.appendChild(renderer(item)));
  };

  const currentDictionary = () => content[state.lang];

  const renderTemplate = (value) => value.replaceAll("{year}", new Date().getFullYear());

  const field = (id, value) => id + String(value.length).padStart(2, "0") + value;

  const crc16 = (payload) => {
    let crc = 0xffff;
    for (let i = 0; i < payload.length; i += 1) {
      crc ^= payload.charCodeAt(i) << 8;
      for (let j = 0; j < 8; j += 1) {
        crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
      }
    }
    return crc.toString(16).toUpperCase().padStart(4, "0");
  };

  const createPixPayload = (amount) => {
    const pixKey = content.config.pixKey;
    const merchantAccount = field("00", "br.gov.bcb.pix") + field("01", pixKey);
    let payload = "";
    payload += field("00", "01");
    payload += field("26", merchantAccount);
    payload += field("52", "0000");
    payload += field("53", "986");
    if (amount && amount > 0) payload += field("54", amount.toFixed(2));
    payload += field("58", "BR");
    payload += field("59", "MAYARA RYSIA");
    payload += field("60", "MACEIO");
    payload += field("62", field("05", "***"));
    payload += "6304";
    return payload + crc16(payload);
  };

  const renderPixQr = (amount) => {
    const root = document.querySelector("[data-pix-qr]");
    if (!root || typeof qrcode !== "function") return;

    const payload = createPixPayload(amount);
    const qr = qrcode(0, "M");
    qr.addData(payload);
    qr.make();
    root.innerHTML = qr.createSvgTag({ cellSize: 6, margin: 3, scalable: true });
    root.classList.remove("is-updating");
    window.requestAnimationFrame(() => {
      root.classList.add("is-updating");
    });
  };

  const formatBrl = (value) =>
    value.toLocaleString(state.lang === "pt" ? "pt-BR" : "en-US", {
      style: "currency",
      currency: "BRL"
    });

  const formatRate = () => {
    const dictionary = currentDictionary();
    const label = state.rateIsLive ? dictionary.support.liveValue : dictionary.support.rateFallback;
    return `${label}: US$1 = ${formatBrl(state.usdRate)}`;
  };

  const updateRateStatus = (loading = false) => {
    const status = document.querySelector("[data-rate-status]");
    if (!status) return;
    status.textContent = loading ? currentDictionary().support.rateLoading : formatRate();
  };

  const updateUsdConversion = () => {
    const input = document.querySelector("[data-usd-input]");
    const output = document.querySelector("[data-usd-output]");
    if (!input || !output) return;

    const usdValue = Math.max(Number(input.value || state.selectedUsd || 1), 1);
    state.selectedUsd = usdValue;
    const brl = usdValue * state.usdRate;
    output.textContent = formatBrl(brl);
    renderPixQr(brl);
    updateRateStatus();
  };

  const loadUsdRate = async () => {
    updateRateStatus(true);
    try {
      const response = await fetch("https://open.er-api.com/v6/latest/USD", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok || !data?.rates?.BRL) throw new Error("Missing BRL rate");
      state.usdRate = Number(data.rates.BRL);
      state.rateIsLive = true;
    } catch (error) {
      state.usdRate = 5.2;
      state.rateIsLive = false;
    } finally {
      updateUsdConversion();
    }
  };

  const renderTextBindings = (dictionary) => {
    document.documentElement.lang = state.lang === "pt" ? "pt-BR" : "en";
    document.title = dictionary.meta.title;
    document.querySelector('meta[name="description"]')?.setAttribute("content", dictionary.meta.description);

    document.querySelectorAll("[data-i18n]").forEach((element) => {
      const value = getValue(element.dataset.i18n, dictionary);
      if (typeof value === "string") element.textContent = renderTemplate(value);
    });

    document.querySelectorAll("[data-i18n-aria]").forEach((element) => {
      const value = getValue(element.dataset.i18nAria, dictionary);
      if (typeof value === "string") element.setAttribute("aria-label", value);
    });
  };

  const renderHeroStats = (dictionary) => {
    clearAndRender("hero-stats", dictionary.hero.stats, (item) => {
      const stat = document.createElement("div");
      stat.className = "stat-item";
      stat.innerHTML = `<strong>${item.value}</strong><span>${item.label}</span>`;
      return stat;
    });
  };

  const renderAbout = (dictionary) => {
    clearAndRender("about-paragraphs", dictionary.about.paragraphs, (text) => {
      const paragraph = document.createElement("p");
      paragraph.textContent = text;
      return paragraph;
    });
  };

  const renderTechnicalFocus = (dictionary) => {
    clearAndRender("technical-focus", dictionary.profile.focus, (text) => {
      const tag = document.createElement("span");
      tag.textContent = text;
      return tag;
    });
  };

  const renderSelectedWork = () => {
    clearAndRender("selected-work", content.config.selectedWork, (item) => {
      const link = document.createElement("a");
      link.className = "selected-link";
      link.href = item.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = item.label;
      return link;
    });
  };

  const renderEducation = (dictionary) => {
    clearAndRender("education-list", dictionary.education.items, (item) => {
      const card = document.createElement("article");
      card.className = "education-card";
      card.innerHTML = `
        <p class="period">${item.period}</p>
        <h3>${item.course}</h3>
        <p><strong>${item.institution}</strong></p>
        <p>${item.detail}</p>
      `;
      return card;
    });
  };

  const renderTimeline = (dictionary) => {
    clearAndRender("flute-timeline", dictionary.flute.timeline, (item) => {
      const row = document.createElement("article");
      row.className = "timeline-item";
      row.innerHTML = `
        <div class="timeline-year">${item.year}</div>
        <div>
          <h3>${item.title}</h3>
          <p>${item.text}</p>
        </div>
      `;
      return row;
    });
  };

  const renderExternalLinks = () => {
    clearAndRender("external-links", content.config.publicLinks, (item) => {
      const link = document.createElement("a");
      link.className = "link-card";
      link.href = item.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.innerHTML = `<strong>${item.label}</strong><span>${item.url.replace(/^https?:\/\//, "")}</span>`;
      return link;
    });
  };

  const syncLinks = () => {
    content.config.publicLinks.forEach((item) => {
      document.querySelectorAll(`[data-link="${item.key}"]`).forEach((link) => {
        link.href = item.url;
      });
    });
  };

  const updateThemeButton = () => {
    const dictionary = currentDictionary();
    const button = document.querySelector(".theme-toggle");
    const icon = button?.querySelector(".theme-icon");
    const label = button?.querySelector("[data-theme-label]");
    if (!button || !icon || !label) return;

    const isDark = state.theme === "dark";
    icon.textContent = isDark ? "☾" : "☀";
    label.textContent = isDark ? dictionary.ui.themeDark : dictionary.ui.themeLight;
    button.setAttribute("aria-label", isDark ? dictionary.ui.themeToggleLight : dictionary.ui.themeToggleDark);
  };

  const applyTheme = (theme) => {
    state.theme = theme;
    localStorage.setItem("mayara-theme", theme);
    document.documentElement.dataset.theme = theme;
    updateThemeButton();
  };

  const applyLanguage = (lang) => {
    state.lang = lang;
    localStorage.setItem("mayara-lang", lang);

    const dictionary = content[lang];
    renderTextBindings(dictionary);
    renderHeroStats(dictionary);
    renderAbout(dictionary);
    renderTechnicalFocus(dictionary);
    renderSelectedWork();
    renderEducation(dictionary);
    renderTimeline(dictionary);
    renderExternalLinks();
    syncLinks();
    updateThemeButton();
    updateUsdConversion();

    document.querySelectorAll("[data-lang-switch]").forEach((button) => {
      button.classList.toggle("is-active", button.dataset.langSwitch === lang);
      button.setAttribute("aria-pressed", String(button.dataset.langSwitch === lang));
    });
  };

  const setupNavigation = () => {
    const menuToggle = document.querySelector(".menu-toggle");
    const menu = document.getElementById("site-menu");
    menuToggle?.addEventListener("click", () => {
      const isOpen = menu.classList.toggle("is-open");
      menuToggle.setAttribute("aria-expanded", String(isOpen));
    });

    menu?.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        menu.classList.remove("is-open");
        menuToggle?.setAttribute("aria-expanded", "false");
      });
    });
  };

  const setupSupportModal = () => {
    const modal = document.querySelector("[data-support-modal]");
    const dialog = modal?.querySelector(".support-modal");
    const openButton = document.querySelector("[data-support-open]");
    const closeButton = document.querySelector("[data-support-close]");
    let lastFocus = null;

    const openModal = () => {
      lastFocus = document.activeElement;
      modal.hidden = false;
      document.body.classList.add("modal-open");
      document.body.style.overflow = "hidden";
      dialog?.focus();
      loadUsdRate();
    };

    const closeModal = () => {
      modal.hidden = true;
      document.body.classList.remove("modal-open");
      document.body.style.overflow = "";
      lastFocus?.focus();
    };

    openButton?.addEventListener("click", openModal);
    closeButton?.addEventListener("click", closeModal);
    modal?.addEventListener("click", (event) => {
      if (event.target === modal) closeModal();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && modal && !modal.hidden) closeModal();
    });
  };

  const copyText = async (text, button) => {
    await navigator.clipboard.writeText(text);
    const dictionary = currentDictionary();
    const original = button.textContent;
    button.textContent = dictionary.ui.copied;
    window.setTimeout(() => {
      button.textContent = original || dictionary.ui.copy;
    }, 1800);
  };

  const setupCopyButtons = () => {
    const pixButton = document.querySelector("[data-copy-pix]");
    const pixInput = document.querySelector("[data-pix-key]");
    pixButton?.addEventListener("click", () => {
      if (pixInput) copyText(pixInput.value, pixButton);
    });

    const emailButton = document.querySelector("[data-copy-email]");
    emailButton?.addEventListener("click", () => copyText(content.config.email, emailButton));
  };

  const setupUsdControls = () => {
    const input = document.querySelector("[data-usd-input]");
    const preset = document.querySelector("[data-usd-preset]");
    const custom = document.querySelector("[data-usd-custom]");

    preset?.addEventListener("click", () => {
      input.value = "1";
      preset.classList.add("is-active");
      custom?.classList.remove("is-active");
      updateUsdConversion();
    });

    custom?.addEventListener("click", () => {
      custom.classList.add("is-active");
      preset?.classList.remove("is-active");
      input?.focus();
      updateUsdConversion();
    });

    input?.addEventListener("input", () => {
      custom?.classList.add("is-active");
      preset?.classList.toggle("is-active", Number(input.value) === 1);
      updateUsdConversion();
    });
  };

  const setupScrollTop = () => {
    const button = document.querySelector("[data-scroll-top]");
    const toggle = () => {
      button?.classList.toggle("is-visible", window.scrollY > 600);
    };
    window.addEventListener("scroll", toggle, { passive: true });
    button?.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
    toggle();
  };

  document.querySelectorAll("[data-lang-switch]").forEach((button) => {
    button.addEventListener("click", () => applyLanguage(button.dataset.langSwitch));
  });

  document.querySelector(".theme-toggle")?.addEventListener("click", () => {
    applyTheme(state.theme === "dark" ? "light" : "dark");
  });

  setupNavigation();
  setupSupportModal();
  setupCopyButtons();
  setupUsdControls();
  setupScrollTop();
  renderPixQr();
  applyTheme(state.theme);
  applyLanguage(state.lang);
})();
