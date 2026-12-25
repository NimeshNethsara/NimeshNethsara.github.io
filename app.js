/* Portfolio client behavior: theme toggle, category filter, rich native <dialog> case study reader. */

(() => {
  const THEME_KEY = "color-scheme";
  const metaScheme = document.querySelector('meta[name="color-scheme"]');
  const themeBtn = document.querySelector("[data-theme-toggle]");

  function systemScheme() {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  function currentRenderedScheme() {
    const content = metaScheme?.getAttribute("content");
    if (content === "light" || content === "dark") return content;
    return systemScheme();
  }

  function applyStoredScheme(val) {
    if (!metaScheme) return;
    metaScheme.setAttribute("content", val === "light" || val === "dark" ? val : "light dark");
  }

  if (themeBtn && metaScheme) {
    themeBtn.addEventListener("click", () => {
      const target = currentRenderedScheme() === "dark" ? "light" : "dark";
      const sys = systemScheme();
      try {
        if (target === sys) {
          localStorage.removeItem(THEME_KEY);
          applyStoredScheme("light dark");
        } else {
          localStorage.setItem(THEME_KEY, target);
          applyStoredScheme(target);
        }
      } catch {
        applyStoredScheme(target);
      }
    });

    window.addEventListener("storage", (e) => {
      if (e.key === THEME_KEY) applyStoredScheme(e.newValue);
    });
  }

  const grid = document.querySelector("#projects-grid");
  const sitesGrid = document.querySelector("#sites-grid");
  const dialog = document.querySelector("#case-study-dialog");
  const projects = window.PORTFOLIO_PROJECTS || [];
  const sites = window.DEPLOYED_SITES || [];

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  if (sitesGrid && sites.length) {
    sites.forEach((s) => {
      const pill = el("div", "site-pill");
      pill.append(el("strong", "", s.name), el("span", "", s.sub));
      sitesGrid.appendChild(pill);
    });
  }

  function openProject(project) {
    if (!dialog) return;
    const titleEl = dialog.querySelector("#cs-title");
    const roleEl = dialog.querySelector("#cs-role");
    const catEl = dialog.querySelector("#cs-category");
    const yrEl = dialog.querySelector("#cs-year");
    const scopeEl = dialog.querySelector("#cs-scope");
    const body = dialog.querySelector("#cs-body");
    if (!titleEl || !catEl || !yrEl || !scopeEl || !body) return;

    dialog.querySelectorAll("video").forEach((v) => v.pause());

    catEl.textContent = project.category;
    yrEl.textContent = project.year;
    scopeEl.textContent = project.scope;
    titleEl.textContent = project.title;
    if (roleEl) {
      roleEl.textContent = project.role || "";
      roleEl.hidden = !project.role;
    }
    body.replaceChildren();

    // 1. At-a-glance Engineering Specs / KPI Strip
    if (Array.isArray(project.metrics) && project.metrics.length) {
      const strip = el("div", "modal-kpi-strip");
      project.metrics.forEach((m) => {
        const cell = el("div", "modal-kpi");
        cell.append(el("strong", "", m.value), el("span", "", m.label));
        strip.appendChild(cell);
      });
      body.appendChild(strip);
    }

    // 2. Media Showcase (Video, LinkedIn Embed + Fallback, PCB Gallery, or Animated GIF Preview)
    if (project.video) {
      const v = document.createElement("video");
      v.className = "modal-video";
      v.controls = true;
      v.preload = "metadata";
      if (project.poster) v.poster = project.poster;
      const src = document.createElement("source");
      src.src = project.video;
      src.type = "video/mp4";
      v.appendChild(src);
      body.appendChild(v);
    } else if (project.embedUrl) {
      const wrap = el("div", "modal-embed-wrap");
      const frame = document.createElement("iframe");
      frame.className = "modal-embed";
      frame.src = project.embedUrl;
      frame.loading = "lazy";
      frame.allowFullscreen = true;
      frame.title = `${project.shortTitle} Demo Video`;
      wrap.appendChild(frame);

      if (project.embedLinkUrl) {
        const bar = el("div", "embed-fallback-bar");
        bar.append(el("span", "", "Embed blocked by corporate network or browser privacy shield?"));
        const link = el("a", "btn btn-sm", "Open Original Demo on LinkedIn ↗");
        link.href = project.embedLinkUrl;
        link.target = "_blank";
        link.rel = "noopener";
        bar.appendChild(link);
        wrap.appendChild(bar);
      }
      body.appendChild(wrap);
    } else if (Array.isArray(project.images) && project.images.length) {
      const gal = el("div", project.images.length >= 3 ? "pcb-gallery pcb-gallery-rich" : "pcb-gallery");
      project.images.forEach((imgInfo) => {
        const fig = el("figure", imgInfo.wide ? "pcb-fig-wide" : "");
        const im = document.createElement("img");
        im.src = imgInfo.src;
        im.alt = imgInfo.caption;
        im.loading = "lazy";
        fig.append(im, el("figcaption", "", imgInfo.caption));
        gal.appendChild(fig);
      });
      body.appendChild(gal);
    } else if (project.thumb) {
      const fig = el("figure", "modal-gif-showcase");
      const im = document.createElement("img");
      im.src = project.thumb;
      im.alt = `${project.shortTitle} architecture animation`;
      im.loading = "lazy";
      fig.appendChild(im);
      if (project.previewCaption) {
        fig.appendChild(el("figcaption", "", project.previewCaption));
      }
      body.appendChild(fig);
    }

    const addSection = (heading, content, parent = body, cls = "") => {
      const sec = el("section", cls);
      sec.append(el("h2", "", heading), content);
      parent.appendChild(sec);
    };

    // 3. Problem & Solution Overview
    const topRow = el("div", "modal-two-col");
    addSection("Engineering Challenge", el("p", "", project.problem), topRow, "modal-panel");
    addSection("Solution Architecture", el("p", "", project.solution), topRow, "modal-panel");
    body.appendChild(topRow);

    // 4. High-Level Architecture Flow with System Boundaries
    if (Array.isArray(project.architecture) && project.architecture.length) {
      const flow = el("div", "arch-flow");
      project.architecture.forEach((step, idx) => {
        const node = el("div", "arch-node");
        node.append(el("strong", "", step.title), el("span", "", step.detail));
        if (step.boundary) {
          node.appendChild(el("em", "arch-boundary", step.boundary));
        }
        flow.appendChild(node);
        if (idx < project.architecture.length - 1) {
          const arrow = el("span", "arch-arrow", "→");
          arrow.setAttribute("aria-hidden", "true");
          flow.appendChild(arrow);
        }
      });
      addSection("High-Level System Boundaries", flow);
    }

    // 5. Balanced 2-Col Deep Dive: Engineering Decisions | Reliability, Edge Cases & Verification
    const detailRow = el("div", "modal-two-col");
    if (Array.isArray(project.decisions) && project.decisions.length) {
      const ul = el("ul");
      project.decisions.forEach((d) => ul.appendChild(el("li", "", d)));
      addSection("Key Engineering Decisions", ul, detailRow, "modal-panel");
    }

    if (Array.isArray(project.reliability) && project.reliability.length) {
      const ul = el("ul");
      project.reliability.forEach((r) => ul.appendChild(el("li", "", r)));
      addSection("Reliability, Edge Cases & Verification", ul, detailRow, "modal-panel");
    }
    if (detailRow.childNodes.length) body.appendChild(detailRow);

    // 6. Featured Live Flagship Deployments Showcase (when enabled on project, e.g. ANPR)
    if (project.showDeployedSites && sites.length) {
      const siteSec = el("section", "modal-panel modal-sites-showcase");
      const headRow = el("div", "modal-sites-head");
      headRow.append(
        el("h2", "", "Live Commercial Production Footprint · 10+ Premier Flagship Sites"),
        el("span", "badge badge-green", "Active 24/7 Production")
      );
      const sGrid = el("div", "modal-sites-grid");
      sites.forEach((s) => {
        const tile = el("div", "modal-site-tile");
        const nameRow = el("div", "modal-site-name");
        nameRow.append(el("span", "site-live-dot", ""), el("strong", "", s.name));
        tile.append(nameRow, el("span", "modal-site-sub", s.sub));
        sGrid.appendChild(tile);
      });
      siteSec.append(headRow, sGrid);
      body.appendChild(siteSec);
    }

    // 7. Full-Width Verified Outcomes & Impact
    if (Array.isArray(project.impact) && project.impact.length) {
      const ul = el("ul");
      project.impact.forEach((i) => ul.appendChild(el("li", "", i)));
      addSection("Verified Outcomes & Impact", ul, body, "modal-panel modal-impact-panel");
    }

    // 7. Categorized Implementation Stack (replaces duplicate card pills)
    if (Array.isArray(project.stackGroups) && project.stackGroups.length) {
      const groupsWrap = el("div", "stack-groups-grid");
      project.stackGroups.forEach((sg) => {
        const box = el("div", "stack-group-box");
        box.appendChild(el("h3", "", sg.group));
        const pills = el("ul", "pill-list");
        sg.items.forEach((t) => pills.appendChild(el("li", "", t)));
        box.appendChild(pills);
        groupsWrap.appendChild(box);
      });
      addSection("Implementation Stack", groupsWrap);
    } else if (Array.isArray(project.stack) && project.stack.length) {
      const pills = el("ul", "pill-list");
      project.stack.forEach((t) => pills.appendChild(el("li", "", t)));
      addSection("Implementation Stack", pills);
    }

    // 8. Confidentiality Notice + Prev/Next Navigation + Direct Discussion CTA
    const ipNote = el(
      "p",
      "modal-ip-note",
      "Confidentiality Notice: Sanitized architecture and engineering overview only — proprietary source code, trained weights, internal scoring formulas, and hardware schematics/BOMs/Gerbers are intentionally withheld."
    );
    body.appendChild(ipNote);

    const idx = projects.findIndex((p) => p.id === project.id);
    const footerNav = el("div", "modal-footer-nav");

    const navBtns = el("div", "modal-nav-group");
    if (idx > 0) {
      const prevProj = projects[idx - 1];
      const prevBtn = el("button", "btn btn-sm", `← ${prevProj.shortTitle}`);
      prevBtn.type = "button";
      prevBtn.addEventListener("click", () => openProject(prevProj));
      navBtns.appendChild(prevBtn);
    }
    if (idx >= 0 && idx < projects.length - 1) {
      const nextProj = projects[idx + 1];
      const nextBtn = el("button", "btn btn-sm", `${nextProj.shortTitle} →`);
      nextBtn.type = "button";
      nextBtn.addEventListener("click", () => openProject(nextProj));
      navBtns.appendChild(nextBtn);
    }

    const discussLink = el("a", "btn btn-primary btn-sm", "Discuss a Similar System");
    const mailSubj = encodeURIComponent(`Project Inquiry — Similar to ${project.shortTitle}`);
    discussLink.href = `mailto:nimeshnethsaraofficial@gmail.com?subject=${mailSubj}`;

    footerNav.append(navBtns, discussLink);
    body.appendChild(footerNav);

    if (!dialog.open) {
      dialog.showModal();
    }
    dialog.scrollTop = 0;
  }

  function renderProjects(filter = "All") {
    if (!grid) return;
    grid.replaceChildren();
    const list = filter === "All" ? projects : projects.filter((p) => p.category === filter);

    list.forEach((p) => {
      const card = el("article", "project-card");

      const bar = el("div", "project-head-bar");
      bar.append(el("span", "", p.category), el("span", "yr", p.year));
      card.appendChild(bar);

      if (p.thumb) {
        const im = document.createElement("img");
        im.className = "project-thumb";
        im.src = p.thumb;
        im.alt = p.shortTitle;
        im.loading = "lazy";
        card.appendChild(im);
      }

      const body = el("div", "project-body");
      if (p.highlight) body.appendChild(el("span", "highlight-tag", p.highlight));
      body.append(el("h3", "", p.shortTitle), el("p", "", p.summary));

      const pills = el("ul", "pill-list");
      p.stack.slice(0, 10).forEach((t) => pills.appendChild(el("li", "", t)));
      body.appendChild(pills);

      const foot = el("div", "card-foot");
      const btnText = p.video || p.embedUrl ? "Watch Demo & Details" : p.images ? "View PCB & Details" : "View Case Study";
      const openBtn = el("button", "btn btn-primary btn-sm", btnText);
      openBtn.type = "button";
      openBtn.addEventListener("click", () => openProject(p));
      foot.appendChild(openBtn);
      if (p.videoDuration) {
        foot.appendChild(el("span", "video-meta-note", `▶ ${p.videoDuration}`));
      }
      body.appendChild(foot);
      card.appendChild(body);
      grid.appendChild(card);
    });
  }

  const filterBtns = document.querySelectorAll("[data-filter]");
  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const cat = btn.getAttribute("data-filter") || "All";
      filterBtns.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      renderProjects(cat);
    });
  });

  if (dialog) {
    dialog.addEventListener("close", () => {
      dialog.querySelectorAll("video").forEach((v) => v.pause());
      dialog.returnValue = "";
    });

    if (!("closedBy" in HTMLDialogElement.prototype)) {
      const outside = (e) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      dialog.addEventListener("pointerdown", (e) => {
        pressedOutside = outside(e);
      });
      dialog.addEventListener("pointerup", (e) => {
        if (pressedOutside && outside(e)) dialog.close();
      });
    }
  }

  renderProjects("All");
})();
