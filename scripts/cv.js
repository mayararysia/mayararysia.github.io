(function () {
  const content = window.cvContent;
  const root = document.body;
  const lang = root.dataset.lang || "pt";
  const variant = root.dataset.variant || "general";
  const page = content?.[lang]?.[variant];
  const shared = content?.shared;

  if (!page || !shared) return;

  const resumePage = document.getElementById("resume-page");
  const header = document.getElementById("resume-header");
  const grid = document.getElementById("resume-grid");
  const toolbar = document.getElementById("cv-toolbar");

  const text = (tag, className, value) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (value) element.textContent = value;
    return element;
  };

  const link = (className, label, href) => {
    const anchor = document.createElement("a");
    anchor.className = className;
    anchor.href = href;
    anchor.textContent = label;
    return anchor;
  };

  const createToolbar = () => {
    const labels = content[lang].toolbar;
    const languageHref =
      lang === "pt"
        ? variant === "general"
          ? "cv-en.html"
          : "cv-tech-en.html"
        : variant === "general"
          ? "cv.html"
          : "cv-tech.html";
    const variantHref =
      variant === "general"
        ? lang === "pt"
          ? "cv-tech.html"
          : "cv-tech-en.html"
        : lang === "pt"
          ? "cv.html"
          : "cv-en.html";

    toolbar.append(
      link("toolbar-link", labels.back, "index.html"),
      link("toolbar-link", labels.english, languageHref),
      link("toolbar-link", variant === "general" ? labels.tech : labels.general, variantHref)
    );

    const button = text("button", "print-button", labels.pdf);
    button.type = "button";
    button.addEventListener("click", () => window.print());
    toolbar.append(button);
  };

  const createHeader = () => {
    const identity = text("div", "identity-block");
    const nameHeading = text("h1", "resume-name");
    nameHeading.append(
      text("span", "name-short", shared.name),
      text("span", "name-full", shared.fullName)
    );

    identity.append(text("p", "eyebrow", page.eyebrow), nameHeading, text("p", "role", page.role));
    if (page.intro) identity.append(text("p", "lede", page.intro));

    const aside = text("aside", "header-aside");
    const contact = text("ul", "contact-list");
    [
      { label: shared.links[0].short, href: shared.links[0].url },
      { label: shared.links[1].short, href: shared.links[1].url },
      { label: shared.email, href: `mailto:${shared.email}` }
    ].forEach((item) => {
      const li = document.createElement("li");
      li.append(link("", item.label, item.href));
      contact.append(li);
    });

    const highlights = text("div", "summary-points");
    highlights.append(text("p", "mini-title", page.highlightTitle));
    const list = text("ul", "signal-list");
    page.highlights.forEach((item) => {
      list.append(text("li", "", item));
    });
    highlights.append(list);

    aside.append(contact, highlights);
    header.append(identity, aside);
  };

  const createSummary = () => {
    const section = text("section", "section summary-section");
    section.append(text("h2", "", page.summaryTitle), text("p", "section-body", page.summary));
    return section;
  };

  const createSkills = (sectionData) => {
    const section = text("section", "section");
    section.append(text("h2", "", sectionData.title));
    const cards = text("div", "skills-grid");
    sectionData.groups.forEach((group) => {
      const card = text("article", "skill-card");
      card.append(text("h3", "", group.title));
      const list = text("ul", "chip-list");
      group.items.forEach((item) => list.append(text("li", "chip", item)));
      card.append(list);
      cards.append(card);
    });
    section.append(cards);
    return section;
  };

  const appendEntries = (container, entries) => {
    entries.forEach((entry) => {
      const card = text("article", "entry");
      card.append(text("h3", "", entry.title));
      if (entry.meta) card.append(text("p", "meta", entry.meta));
      card.append(text("p", "entry-text", entry.text));
      container.append(card);
    });
  };

  const createTwoColumn = (sectionData) => {
    const section = text("section", "section two-columns");
    const left = text("div", "column-block");
    const right = text("div", "column-block");
    left.append(text("h2", "", sectionData.leftTitle));
    right.append(text("h2", "", sectionData.rightTitle));
    appendEntries(left, sectionData.leftEntries);
    appendEntries(right, sectionData.rightEntries);
    section.append(left, right);
    return section;
  };

  const createCards = (sectionData) => {
    const section = text("section", "section");
    section.append(text("h2", "", sectionData.title));
    const cards = text("div", variant === "tech" ? "cards-grid cards-grid-tight" : "cards-grid");
    appendEntries(cards, sectionData.entries);
    section.append(cards);
    return section;
  };

  const createLinks = (sectionData) => {
    const section = text("section", "section");
    section.append(text("h2", "", sectionData.title));
    if (sectionData.intro) section.append(text("p", "section-body", sectionData.intro));
    const linksGrid = text("div", "public-links");
    shared.links.forEach((item) => {
      const anchor = link("link-card", item.label, item.url);
      anchor.target = "_blank";
      anchor.rel = "noopener noreferrer";
      anchor.append(text("strong", "", item.short), text("span", "", lang === "pt" ? item.notePt : item.noteEn));
      linksGrid.append(anchor);
    });
    section.append(linksGrid);
    return section;
  };

  const renderSections = () => {
    grid.append(createSummary());
    page.sections.forEach((sectionData) => {
      if (sectionData.type === "skills") grid.append(createSkills(sectionData));
      if (sectionData.type === "two-column") grid.append(createTwoColumn(sectionData));
      if (sectionData.type === "cards") grid.append(createCards(sectionData));
      if (sectionData.type === "links") grid.append(createLinks(sectionData));
    });
  };

  const applyMeta = () => {
    document.documentElement.lang = lang === "pt" ? "pt-BR" : "en";
    document.title = page.metaTitle;
    document.querySelector('meta[name="description"]')?.setAttribute("content", page.metaDescription);
    resumePage.dataset.variant = variant;
  };

  applyMeta();
  createToolbar();
  createHeader();
  renderSections();
})();
