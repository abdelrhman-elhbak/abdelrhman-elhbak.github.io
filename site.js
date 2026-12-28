/* Public site renderer — everything on the page comes from data/site.json.
   No dependencies. */
(function () {
  "use strict";

  var DATA_URL = "data/site.json";
  var state = { doc: null, category: "All", showAll: false };

  /* ---------------- helpers ---------------- */

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function slugify(s) {
    return String(s || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
  }

  function $(id) {
    return document.getElementById(id);
  }

  function isVisible(key) {
    var s = state.doc.sections && state.doc.sections[key];
    return !s || s.visible !== false;
  }

  var ICONS = {
    linkedin:
      '<path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9h4v12H3V9Zm7 0h3.8v1.7h.05a4.16 4.16 0 0 1 3.75-2.06c4 0 4.4 2.63 4.4 6.05V21h-4v-5.5c0-1.31-.02-3-1.83-3-1.84 0-2.12 1.43-2.12 2.9V21h-4V9Z"/>',
    github:
      '<path d="M12 2C6.48 2 2 6.58 2 12.25c0 4.53 2.87 8.37 6.84 9.73.5.1.68-.22.68-.49v-1.7c-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.9-.63.07-.62.07-.62 1 .07 1.53 1.05 1.53 1.05.89 1.56 2.34 1.11 2.91.85.09-.66.35-1.11.63-1.37-2.22-.26-4.56-1.14-4.56-5.06 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.7 0 0 .84-.28 2.75 1.05a9.3 9.3 0 0 1 5 0c1.91-1.33 2.75-1.05 2.75-1.05.55 1.4.2 2.44.1 2.7.64.72 1.03 1.63 1.03 2.75 0 3.93-2.35 4.8-4.58 5.05.36.32.68.94.68 1.9v2.82c0 .27.18.6.69.49A10.14 10.14 0 0 0 22 12.25C22 6.58 17.52 2 12 2Z"/>',
    mail:
      '<path d="M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm1.2 2L12 12.6 19.8 7H4.2Z"/>',
    whatsapp:
      '<path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 2a8 8 0 1 1-4.2 14.8l-.4-.2-2.6.7.7-2.5-.2-.4A8 8 0 0 1 12 4Zm-3.3 4c-.2 0-.5.1-.7.4-.3.3-.8.9-.8 1.8 0 1 .7 1.9.8 2 .1.2 1.3 2.1 3.2 2.9 1.6.7 1.9.5 2.3.5.4 0 1.2-.5 1.4-1 .2-.5.2-.9.1-1 0-.1-.2-.2-.4-.3l-1.3-.6c-.2-.1-.4-.1-.5.1l-.6.8c-.1.2-.3.2-.5.1-.2-.1-.8-.3-1.5-1-.6-.5-1-1.1-1.1-1.3-.1-.2 0-.3.1-.4l.4-.5c.1-.2.1-.3 0-.5l-.6-1.4c-.1-.3-.3-.3-.4-.3Z"/>',
    x: '<path d="M17.5 3h3.2l-7 8 8.2 10h-6.4l-5-6.1L4.7 21H1.5l7.5-8.6L1.1 3h6.6l4.5 5.6L17.5 3Zm-1.1 16h1.8L7.7 4.8H5.8L16.4 19Z"/>',
    youtube:
      '<path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12c0 1.6.1 3.2.4 4.8a2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8c.3-1.6.4-3.2.4-4.8s-.1-3.2-.4-4.8ZM10 15.2V8.8L15.5 12 10 15.2Z"/>',
    globe:
      '<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm6.9 9h-3a15 15 0 0 0-1.1-5.1A8 8 0 0 1 18.9 11ZM12 4.2c.8 1 1.6 3.2 1.8 6.8h-3.6c.2-3.6 1-5.8 1.8-6.8ZM5.1 11a8 8 0 0 1 4.1-5.1A15 15 0 0 0 8.1 11h-3Zm0 2h3c.1 1.9.5 3.7 1.1 5.1A8 8 0 0 1 5.1 13Zm6.9 6.8c-.8-1-1.6-3.2-1.8-6.8h3.6c-.2 3.6-1 5.8-1.8 6.8Zm2.8-.9c.6-1.4 1-3.2 1.1-5.1h3a8 8 0 0 1-4.1 5.1Z"/>',
    link:
      '<path d="M10.6 13.4a1 1 0 0 1 0-1.4l3.5-3.5a2 2 0 0 1 2.8 2.8l-1.6 1.6 1.4 1.4 1.6-1.6a4 4 0 0 0-5.7-5.7L9.2 10.5a1 1 0 0 0 0 1.4l1.4 1.5Zm2.8-2.8a1 1 0 0 1 0 1.4l-3.5 3.5a2 2 0 0 1-2.8-2.8l1.6-1.6-1.4-1.4-1.6 1.6a4 4 0 0 0 5.7 5.7l3.4-3.5a1 1 0 0 0 0-1.4l-1.4-1.5Z"/>'
  };

  function iconSvg(name, cls) {
    var path = ICONS[name] || ICONS.link;
    return (
      '<svg class="' + (cls || "h-5 w-5") + '" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' + path + "</svg>"
    );
  }

  function mailIcon(cls) {
    return (
      '<svg class="' + (cls || "h-4 w-4") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">' +
      '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    );
  }

  function downloadIcon(cls) {
    return (
      '<svg class="' + (cls || "h-4 w-4") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' +
      '<path d="M12 3v12m0 0 4-4m-4 4-4-4M4 19h16" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    );
  }

  function arrowIcon() {
    return '<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }

  /* ---------------- shared bits ---------------- */

  function cvTarget() {
    var ab = (state.doc.branding && state.doc.branding.actionButton) || {};
    if (ab.type === "url" && ab.url) return ab.url;
    return ab.path || "assets/Abdelrhman_Elhbak_CV_Final.pdf";
  }

  function resolveTarget(target) {
    if (!target) return "#top";
    if (target === "cv") return cvTarget();
    return target;
  }

  function socials() {
    return (state.doc.contact && Array.isArray(state.doc.contact.socials) ? state.doc.contact.socials : []).filter(function (s) {
      return s && s.url;
    });
  }

  function sectionHead(key) {
    var s = (state.doc.sections && state.doc.sections[key]) || {};
    var num = s.number ? '<span class="section-num">' + esc(s.number) + "</span>" : "";
    var sub = s.subtitle
      ? '<p class="mt-3 max-w-2xl text-sm leading-relaxed text-txt-dim">' + esc(s.subtitle) + "</p>"
      : "";
    return (
      '<div class="flex items-center gap-4">' + num +
      '<h2 class="section-title">' + esc(s.title || "") + "</h2>" +
      '<span class="section-rule hidden sm:block" aria-hidden="true"></span></div>' + sub
    );
  }

  /* ---------------- nav ---------------- */

  function renderNav() {
    var b = state.doc.branding || {};
    var links = (b.navLinks || []).filter(function (l) {
      if (!l || !l.label) return false;
      var key = (l.href || "").replace("#", "");
      if (["snapshot", "work", "experience", "contact"].indexOf(key) !== -1 && !isVisible(key)) return false;
      if (key.indexOf("custom-") === 0) {
        var idx = parseInt(key.replace("custom-", ""), 10);
        var cs = (state.doc.customSections || [])[idx];
        if (!cs || !(cs.cards || []).length) return false;
      }
      return true;
    });

    var navLinks = links
      .map(function (l, i) {
        var key = (l.href || "").replace("#", "");
        var sec = state.doc.sections && state.doc.sections[key];
        var num = sec && sec.number ? '<span class="hidden text-accent/70 sm:inline">' + esc(sec.number) + "</span> " : "";
        var hideOnMobile = i > 2 ? " hidden sm:block" : "";
        return (
          '<a href="' + esc(l.href || "#top") + '" class="rounded-md px-2.5 py-2 font-mono text-[11px] uppercase tracking-[0.14em] text-txt-dim transition hover:text-accent sm:text-xs' +
          hideOnMobile + '">' + num + esc(l.label) + "</a>"
        );
      })
      .join("");

    var ab = b.actionButton || {};
    var action = "";
    if (ab.visible !== false && ab.label) {
      var isFile = ab.type !== "url";
      action =
        '<a href="' + esc(isFile ? ab.path || cvTarget() : ab.url || "#") + '"' +
        (isFile ? ' download="' + esc((ab.path || "").split("/").pop() || "CV.pdf") + '"' : ' target="_blank" rel="noopener noreferrer"') +
        ' class="ml-2 rounded-md border border-accent/50 px-3 py-2 font-mono text-[11px] uppercase tracking-[0.14em] text-accent transition hover:bg-accent/10">' +
        esc(ab.label) + "</a>";
    }

    $("site-header").innerHTML =
      '<div class="wrap flex h-16 items-center justify-between gap-4">' +
        '<a href="#top" class="group flex items-center gap-2.5" aria-label="' + esc(b.logoName || "Home") + ', back to top">' +
          '<span class="grid h-9 w-9 place-items-center rounded-lg border border-accent/40 bg-accent/10 font-mono text-sm font-medium text-accent transition group-hover:bg-accent/20">' +
            esc(b.logoInitials || "AE") + "</span>" +
          '<span class="hidden font-mono text-xs uppercase tracking-[0.18em] text-txt-dim sm:block">' + esc(b.logoName || "") + "</span>" +
        "</a>" +
        '<nav class="flex items-center gap-1 sm:gap-2" aria-label="Sections">' + navLinks + action + "</nav>" +
      "</div>";
  }

  /* ---------------- hero ---------------- */

  function renderHero() {
    var h = state.doc.hero || {};
    var el = $("hero");
    if (h.visible === false) { el.innerHTML = ""; return; }

    var ctas = (h.ctas || [])
      .map(function (c) {
        var href = resolveTarget(c.target);
        var isCv = c.target === "cv";
        var cls = c.style === "primary" ? "btn-primary" : "btn-ghost";
        var icon = isCv ? downloadIcon() : "";
        return (
          '<a href="' + esc(href) + '" class="' + cls + '"' +
          (isCv ? ' download="' + esc((cvTarget() || "").split("/").pop() || "CV.pdf") + '"' : "") +
          (c.target && c.target.indexOf("http") === 0 ? ' target="_blank" rel="noopener noreferrer"' : "") +
          ">" + icon + esc(c.label) + (c.target === "#work" ? arrowIcon() : "") + "</a>"
        );
      })
      .join("");

    var heroIcons = socials()
      .slice(0, 4)
      .map(function (s) {
        return '<a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer" class="link-quiet" aria-label="' + esc(s.label) + '">' + iconSvg(s.icon) + "</a>";
      })
      .join("");

    if (state.doc.contact && state.doc.contact.email) {
      heroIcons += '<a href="mailto:' + esc(state.doc.contact.email) + '" class="link-quiet" aria-label="Email">' + mailIcon("h-5 w-5") + "</a>";
    }

    var eyebrow = h.eyebrow
      ? '<span>' + esc(h.eyebrow) + "</span>" +
        (h.eyebrowNote ? '<span class="hidden text-line sm:inline">/</span><span class="text-txt-dim">' + esc(h.eyebrowNote) + "</span>" : "")
      : "";

    var portrait = h.portrait || "profile.jpg";
    var currently = h.currently || {};

    el.innerHTML =
      "<div>" +
        '<p class="eyebrow flex flex-wrap items-center gap-x-3 gap-y-1">' + eyebrow + "</p>" +
        '<h1 class="mt-5 text-[2.6rem] font-bold leading-[1.05] tracking-tight text-txt-bright sm:text-6xl lg:text-[4.1rem]">' +
          esc(h.name || "") + "</h1>" +
        '<h2 class="mt-4 max-w-xl text-lg font-medium text-txt-mid sm:text-xl">' +
          esc(h.role || "") + "</h2>" +
        '<p class="mt-6 max-w-xl text-base leading-relaxed text-txt-dim">' + esc(h.bio || "") + "</p>" +
        '<div class="mt-9 flex flex-wrap items-center gap-3">' + ctas + "</div>" +
        (heroIcons ? '<div class="mt-8 flex items-center gap-4">' + heroIcons + "</div>" : "") +
        (h.badge
          ? '<p class="mt-6 inline-flex max-w-xl items-start gap-2 rounded-lg border border-line/70 bg-ink-card/50 px-3.5 py-2 font-mono text-[11px] leading-relaxed tracking-wide text-txt-dim">' +
            '<span class="mt-[5px] inline-flex h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true"></span>' +
            '<span id="hero-badge">' + esc(h.badge) + "</span></p>"
          : "") +
      "</div>" +
      '<div class="relative mx-auto w-full max-w-[340px] sm:max-w-[380px] lg:max-w-none">' +
        '<div class="pointer-events-none absolute -inset-6 -z-10 rounded-[2rem] bg-accent/10 blur-3xl" aria-hidden="true"></div>' +
        '<figure class="relative overflow-hidden rounded-2xl border border-line bg-ink-card shadow-card">' +
          '<img src="' + esc(portrait) + '" width="900" height="1120" alt="Portrait of ' + esc(h.name || "Abdelrhman Elhbak") + '" ' +
            'class="aspect-[4/5] w-full object-cover object-[50%_28%] grayscale-[0.15] transition duration-700 ease-soft hover:grayscale-0" fetchpriority="high">' +
          '<div class="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/5 to-transparent" aria-hidden="true"></div>' +
          (currently.title
            ? '<div class="pointer-events-none absolute inset-x-0 bottom-0 p-4"><div class="flex items-end justify-between gap-3"><div>' +
              '<p class="font-mono text-[10px] uppercase tracking-[0.2em] text-accent">' + esc(currently.label || "Currently") + "</p>" +
              '<p class="mt-1 text-sm font-medium text-txt-bright">' + esc(currently.title) + "</p></div>" +
              '<span class="mb-1 inline-flex h-2 w-2 shrink-0 rounded-full bg-accent shadow-[0_0_0_4px_rgba(100,255,218,0.15)]" aria-hidden="true"></span>' +
              "</div></div>"
            : "") +
        "</figure>" +
      "</div>";
  }

  /* ---------------- snapshot ---------------- */

  function renderSnapshot() {
    var el = $("snapshot");
    if (!isVisible("snapshot")) { el.innerHTML = ""; el.classList.add("hidden"); return; }
    el.classList.remove("hidden");

    var s = state.doc.snapshot || {};
    var kpis = (s.kpis || [])
      .map(function (k) {
        return (
          '<div class="card card-hover col-span-1 p-5 lg:col-span-3">' +
            '<p class="font-mono text-[10px] uppercase tracking-[0.18em] text-txt-dimmer">' + esc(k.label || "") + "</p>" +
            '<p class="mt-3 text-3xl font-semibold tracking-tight text-txt-bright sm:text-4xl">' + esc(k.value || "") +
              (k.accent ? ' <span class="text-base font-medium text-accent">' + esc(k.accent) + "</span>" : "") + "</p>" +
            '<p class="mt-2 text-sm text-txt-dim">' + esc(k.sublabel || "") + "</p>" +
          "</div>"
        );
      })
      .join("");

    var stack = (s.techStack || [])
      .map(function (t) {
        return (
          '<li class="group rounded-xl border border-line/70 bg-ink-card2/60 p-3.5 transition hover:border-accent/40 hover:bg-accent/[0.04]">' +
            '<span class="block font-mono text-[10px] uppercase tracking-[0.14em] text-txt-dimmer">' + esc(t.category || "") + "</span>" +
            '<span class="mt-1 block text-sm font-medium text-txt-bright">' + esc(t.name || "") + "</span>" +
            (t.note ? '<span class="mt-0.5 block text-[11px] text-txt-dim">' + esc(t.note) + "</span>" : "") +
          "</li>"
        );
      })
      .join("");

    var also = (s.alsoSkills || []).filter(Boolean);
    var how = (s.howIWork || [])
      .map(function (w) {
        return (
          "<li class=\"flex gap-3\"><span class=\"mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent/80\" aria-hidden=\"true\"></span>" +
          "<span><span class=\"text-txt-mid\">" + esc(w.title || "") + "</span> " + esc(w.text || "") + "</span></li>"
        );
      })
      .join("");

    var bi = s.biPreview || {};
    var biCard = bi.enabled === false ? "" :
      '<div id="bi-widget" class="card col-span-2 p-6 lg:col-span-12 lg:p-7">' +
        '<div class="flex flex-wrap items-baseline justify-between gap-2">' +
          '<h3 class="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">' + esc(bi.title || "Live BI Preview") + "</h3>" +
          '<span class="chip !border-accent/40 !text-accent/90">Interactive Sample Data</span>' +
        "</div>" +
        (bi.intro ? '<p class="mt-2 text-sm leading-relaxed text-txt-dim">' + esc(bi.intro) + "</p>" : "") +
        '<div id="bi-pills" class="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filter the sample dashboard"></div>' +
        '<div id="bi-body" class="bi-body mt-5">' +
          '<div id="bi-kpis" class="grid grid-cols-1 gap-3 sm:grid-cols-3"></div>' +
          '<div class="mt-4 grid gap-4 lg:grid-cols-2">' +
            '<div class="rounded-xl border border-line/70 bg-ink-card2/50 p-4">' +
              '<p class="font-mono text-[10px] uppercase tracking-[0.16em] text-txt-dimmer">Monthly volume</p>' +
              '<div id="bi-bars" class="mt-3"></div></div>' +
            '<div class="rounded-xl border border-line/70 bg-ink-card2/50 p-4">' +
              '<p class="font-mono text-[10px] uppercase tracking-[0.16em] text-txt-dimmer" id="bi-trend-label">KPIs delivered per cycle</p>' +
              '<div id="bi-area" class="mt-3"></div></div>' +
          "</div>" +
        "</div>" +
        (bi.note ? '<p class="mt-4 text-[11px] leading-relaxed text-txt-dimmer">' + esc(bi.note) + "</p>" : "") +
      "</div>";

    el.innerHTML =
      sectionHead("snapshot") +
      '<div class="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-12">' +
        kpis +
        '<div class="card col-span-2 p-6 lg:col-span-8 lg:p-7">' +
          '<div class="flex flex-wrap items-baseline justify-between gap-2">' +
            '<h3 class="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">Core Tech Stack</h3>' +
            '<span class="font-mono text-[11px] text-txt-dimmer">daily driver</span></div>' +
          '<ul class="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">' + stack + "</ul>" +
          (also.length
            ? '<div class="mt-5 flex flex-wrap items-center gap-2 border-t border-line/60 pt-4">' +
              '<span class="font-mono text-[10px] uppercase tracking-[0.16em] text-txt-dimmer">Also</span>' +
              '<span class="text-[12px] leading-relaxed text-txt-dim">' + also.map(esc).join(" · ") + "</span></div>"
            : "") +
        "</div>" +
        '<div class="card col-span-2 p-6 lg:col-span-4 lg:p-7">' +
          '<h3 class="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">How I work</h3>' +
          '<ul class="mt-5 space-y-4 text-sm leading-relaxed text-txt-dim">' + how + "</ul>" +
        "</div>" +
        biCard +
      "</div>";

    if (bi.enabled !== false) initBI();
  }

  /* ---------------- work ---------------- */

  function projects() {
    return (state.doc.projects || []).map(function (p, i) {
      return Object.assign({ id: p.id || slugify(p.title) || "project-" + i, _i: i }, p);
    });
  }

  function countFor(cat) {
    if (cat === "All") return projects().length;
    return projects().filter(function (p) { return p.category === cat; }).length;
  }

  function renderWork() {
    var el = $("work");
    if (!isVisible("work")) { el.innerHTML = ""; el.classList.add("hidden"); return; }
    el.classList.remove("hidden");

    var cats = ["All"].concat((state.doc.categories || []).filter(Boolean));
    var tabs = cats
      .map(function (cat) {
        var n = countFor(cat);
        if (cat !== "All" && n === 0) return "";
        var active = state.category === cat;
        return (
          '<button type="button" role="tab" aria-selected="' + (active ? "true" : "false") + '" data-cat="' + esc(cat) +
          '" class="filter-pill' + (active ? " is-active" : "") + '">' + esc(cat) +
          '<span class="filter-count">' + n + "</span></button>"
        );
      })
      .join("");

    el.innerHTML =
      sectionHead("work") +
      '<div id="filter-tabs" class="mt-7 flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter case studies by category">' + tabs + "</div>" +
      '<div id="projects-grid" class="mt-6 grid gap-5 sm:grid-cols-2"></div>' +
      '<div id="show-all-wrap" class="mt-8 hidden text-center"></div>';

    Array.prototype.forEach.call(el.querySelectorAll("[data-cat]"), function (btn) {
      btn.addEventListener("click", function () {
        state.category = btn.getAttribute("data-cat");
        state.showAll = false;
        renderWork();
      });
    });

    renderGrid();
  }

  function visibleProjects() {
    var list = projects();
    if (state.category === "All") {
      var featured = list.filter(function (p) { return p.featured; });
      var rest = list.filter(function (p) { return !p.featured; });
      list = featured.concat(rest);
      if (!state.showAll && list.length > 6) list = list.slice(0, 6);
    } else {
      list = list.filter(function (p) { return p.category === state.category; });
    }
    return list;
  }

  function previewFor(p) {
    if (p.cover) {
      return '<img src="' + esc(p.cover) + '" alt="' + esc(p.title) + ' preview" loading="lazy" class="h-full w-full object-cover transition duration-700 ease-soft group-hover:scale-[1.03]">';
    }
    var svg = window.portfolioDiagramFor ? window.portfolioDiagramFor(p.diagram) : "";
    return '<div class="h-full w-full [&>svg]:h-full [&>svg]:w-full">' + svg + "</div>";
  }

  function cardHtml(p) {
    var metrics = (p.metrics || []).slice(0, 3);
    var links = p.github
      ? '<a href="' + esc(p.github) + '" target="_blank" rel="noopener noreferrer" class="btn-ghost !px-4 !py-2 !text-xs">GitHub</a>'
      : '<a href="mailto:' + esc((state.doc.contact && state.doc.contact.email) || "") + "?subject=" +
        encodeURIComponent("Walkthrough request — " + (p.title || "project")) +
        '" class="btn-ghost !px-4 !py-2 !text-xs">Ask for a walkthrough</a>';

    return (
      '<article class="case-card reveal in group !p-0 overflow-hidden" data-id="' + esc(p.id) + '">' +
        '<div class="relative aspect-video w-full overflow-hidden border-b border-line/70 bg-ink-card2">' + previewFor(p) +
          '<div class="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-card/70 via-transparent to-transparent"></div></div>' +
        '<div class="flex flex-1 flex-col p-6">' +
          '<div class="flex items-start justify-between gap-4">' +
            '<p class="font-mono text-[10px] uppercase tracking-[0.18em] text-accent">' + esc(p.category || "Project") + "</p>" +
            (p.date ? '<span class="chip">' + esc(p.date) + "</span>" : "") + "</div>" +
          '<h3 class="mt-4 text-lg font-semibold leading-snug text-txt-bright">' + esc(p.title) + "</h3>" +
          '<p class="mt-3 text-sm leading-relaxed text-txt-dim">' + esc(p.summary || "") + "</p>" +
          (metrics.length ? '<div class="mt-4 flex flex-wrap gap-2">' + metrics.map(function (m) { return '<span class="chip">' + esc(m) + "</span>"; }).join("") + "</div>" : "") +
          '<div class="mt-auto flex flex-wrap items-center gap-3 border-t border-line/60 pt-4">' +
            '<button type="button" class="btn-primary !px-4 !py-2 !text-xs" data-open="' + esc(p.id) + '">Read case study <span class="case-arrow" aria-hidden="true">→</span></button>' +
            links + "</div>" +
        "</div></article>"
    );
  }

  function renderGrid() {
    var grid = $("projects-grid");
    var wrap = $("show-all-wrap");
    if (!grid) return;

    grid.innerHTML = visibleProjects().map(cardHtml).join("");

    Array.prototype.forEach.call(grid.querySelectorAll("[data-open]"), function (btn) {
      btn.addEventListener("click", function () { openCase(btn.getAttribute("data-open")); });
    });

    if (!wrap) return;
    var total = projects().length;
    if (state.category === "All" && total > 6) {
      wrap.innerHTML = '<button type="button" id="toggle-all" class="btn-ghost !px-5 !py-2.5 !text-xs">' +
        (state.showAll ? "Show featured only" : "Show all projects (" + total + ")") + "</button>";
      wrap.classList.remove("hidden");
      $("toggle-all").addEventListener("click", function () {
        state.showAll = !state.showAll;
        renderGrid();
      });
    } else {
      wrap.innerHTML = "";
      wrap.classList.add("hidden");
    }
  }

  /* ---------------- experience + education ---------------- */

  function renderExperience() {
    var el = $("experience");
    if (!isVisible("experience")) { el.innerHTML = ""; el.classList.add("hidden"); return; }
    el.classList.remove("hidden");

    var jobs = (state.doc.experience || [])
      .map(function (j) {
        var bullets = (j.bullets || [])
          .filter(Boolean)
          .map(function (b) {
            return '<li class="pl-5 relative before:absolute before:left-0 before:top-[0.6em] before:h-1 before:w-1 before:rounded-full before:bg-accent/70">' + esc(b) + "</li>";
          })
          .join("");
        return (
          '<li class="tl-item reveal in">' +
            '<div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">' +
              '<h3 class="text-base font-semibold text-txt-bright">' + esc(j.role || "") +
                (j.company ? ' <span class="text-txt-dimmer">·</span> ' + esc(j.company) : "") + "</h3>" +
              (j.dates ? '<span class="font-mono text-[11px] text-accent">' + esc(j.dates) + "</span>" : "") + "</div>" +
            (j.tag ? '<p class="mt-1 font-mono text-[11px] uppercase tracking-[0.12em] text-txt-dimmer">' + esc(j.tag) + "</p>" : "") +
            (bullets ? '<ul class="mt-3 space-y-2 text-sm leading-relaxed text-txt-dim">' + bullets + "</ul>" : "") +
          "</li>"
        );
      })
      .join("");

    var edu = (state.doc.education || [])
      .map(function (e, i) {
        var btn = e.image
          ? '<button type="button" class="mt-2 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-accent/90 transition hover:text-accent" data-credential="' + i + '">View credential ↗</button>'
          : "";
        return (
          '<li class="' + (i ? "border-t border-line/60 pt-4" : "") + '">' +
            '<p class="font-medium text-txt-bright">' + esc(e.title || "") + "</p>" +
            (e.issuer ? '<p class="mt-0.5 text-txt-dim">' + esc(e.issuer) + "</p>" : "") +
            (e.date ? '<p class="mt-1 font-mono text-[11px] text-txt-dimmer">' + esc(e.date) + "</p>" : "") +
            btn +
          "</li>"
        );
      })
      .join("");

    var aside = edu
      ? '<aside class="lg:pt-1"><div class="card p-6">' +
        '<h3 class="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">Education &amp; certifications</h3>' +
        '<ul class="mt-5 space-y-4 text-sm leading-relaxed">' + edu + "</ul></div></aside>"
      : "";

    el.innerHTML =
      sectionHead("experience") +
      '<div class="mt-10 grid gap-10 ' + (edu ? "lg:grid-cols-[1fr_320px] lg:gap-14" : "") + '">' +
        "<ol>" + jobs + "</ol>" + aside +
      "</div>";

    Array.prototype.forEach.call(el.querySelectorAll("[data-credential]"), function (b) {
      b.addEventListener("click", function () {
        var item = (state.doc.education || [])[parseInt(b.getAttribute("data-credential"), 10)];
        if (item && item.image) openLightbox([item.image], 0);
      });
    });
  }

  /* ---------------- custom sections ---------------- */

  function renderCustomSections() {
    var host = $("custom-sections");
    var list = (state.doc.customSections || []).filter(function (s) {
      return s && (s.cards || []).length;
    });
    host.innerHTML = list
      .map(function (s, i) {
        var cards = s.cards
          .map(function (c) {
            return (
              '<article class="card card-hover flex h-full flex-col overflow-hidden">' +
                (c.image
                  ? '<div class="aspect-video w-full overflow-hidden border-b border-line/70 bg-ink-card2">' +
                    '<img src="' + esc(c.image) + '" alt="" loading="lazy" class="h-full w-full object-cover"></div>'
                  : "") +
                '<div class="flex flex-1 flex-col p-6">' +
                  '<h3 class="text-lg font-semibold leading-snug text-txt-bright">' + esc(c.title || "") + "</h3>" +
                  (c.description ? '<p class="mt-3 text-sm leading-relaxed text-txt-dim">' + esc(c.description) + "</p>" : "") +
                  (c.link
                    ? '<div class="mt-auto pt-4"><a href="' + esc(c.link) + '" target="_blank" rel="noopener noreferrer" class="btn-ghost !px-4 !py-2 !text-xs">Open ↗</a></div>'
                    : "") +
                "</div></article>"
            );
          })
          .join("");
        return (
          '<section id="custom-' + i + '" class="wrap scroll-mt-24 pb-20 sm:pb-28">' +
            '<div class="flex items-center gap-4">' +
              (s.number ? '<span class="section-num">' + esc(s.number) + "</span>" : "") +
              '<h2 class="section-title">' + esc(s.title || "More") + "</h2>" +
              '<span class="section-rule hidden sm:block" aria-hidden="true"></span></div>' +
            (s.subtitle ? '<p class="mt-3 max-w-2xl text-sm leading-relaxed text-txt-dim">' + esc(s.subtitle) + "</p>" : "") +
            '<div class="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">' + cards + "</div>" +
          "</section>"
        );
      })
      .join("");
  }

  /* ---------------- contact + footer ---------------- */

  function renderContact() {
    var el = $("contact");
    var c = state.doc.contact || {};
    var footer = $("site-footer");

    if (!isVisible("contact")) { el.innerHTML = ""; el.classList.add("hidden"); }
    else {
      el.classList.remove("hidden");
      var socialBtns = socials()
        .map(function (s) {
          return '<a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer" class="btn-ghost">' + esc(s.label) + "</a>";
        })
        .join("");

      el.innerHTML =
        '<div class="card relative overflow-hidden p-8 text-center sm:p-14">' +
          '<div class="pointer-events-none absolute -top-24 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-accent/10 blur-3xl" aria-hidden="true"></div>' +
          (state.doc.sections && state.doc.sections.contact && state.doc.sections.contact.number
            ? '<span class="section-num">' + esc(state.doc.sections.contact.number) + "</span>" : "") +
          '<h2 class="mt-3 text-3xl font-semibold tracking-tight text-txt-bright sm:text-4xl">' + esc(c.heading || "Let's talk") + "</h2>" +
          (c.intro ? '<p class="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-txt-dim sm:text-base">' + esc(c.intro) + "</p>" : "") +
          '<div class="mt-8 flex flex-wrap items-center justify-center gap-3">' +
            (c.email ? '<a href="mailto:' + esc(c.email) + '" class="btn-primary">' + mailIcon() + esc(c.email) + "</a>" : "") +
            socialBtns +
          "</div>" +
          (c.note ? '<p class="mt-6 font-mono text-[11px] tracking-wide text-txt-dimmer">' + esc(c.note) + "</p>" : "") +
        "</div>";
    }

    footer.innerHTML =
      '<div class="wrap flex flex-col items-center justify-between gap-3 py-8 sm:flex-row">' +
        '<p class="font-mono text-[11px] tracking-wide text-txt-dimmer">' + esc(c.footer || "") + "</p>" +
        '<p class="font-mono text-[11px] tracking-wide text-txt-dimmer"><a href="#top" class="transition hover:text-accent">Back to top ↑</a></p>' +
      "</div>";
  }

  /* ---------------- case study dialog ---------------- */

  function openCase(id) {
    var p = projects().filter(function (x) { return x.id === id; })[0];
    var dlg = $("case-dialog");
    if (!p || !dlg) return;

    var arch = (p.architecture || []).filter(Boolean).map(function (b) { return "<li>" + esc(b) + "</li>"; }).join("");
    var tech = (p.tech || []).map(function (t) { return '<span class="chip">' + esc(t) + "</span>"; }).join("");
    var metrics = (p.metrics || []).map(function (m) { return '<span class="chip !border-accent/40 !text-accent/90">' + esc(m) + "</span>"; }).join("");
    var imgs = (p.images || []).filter(Boolean);

    var gallery = imgs.length
      ? "<h4>Gallery</h4><div class=\"mt-3 grid grid-cols-3 gap-2\">" +
        imgs.map(function (src, i) {
          return '<button type="button" class="group relative overflow-hidden rounded-lg border border-line/80 bg-ink-card2" data-shot="' + i + '" aria-label="Open image ' + (i + 1) + '">' +
            '<img src="' + esc(src) + '" alt="" loading="lazy" class="aspect-video w-full object-cover transition duration-500 group-hover:scale-105"></button>';
        }).join("") + "</div>"
      : "";

    var links = "";
    if (p.github) links += '<a href="' + esc(p.github) + '" target="_blank" rel="noopener noreferrer" class="btn-ghost !px-4 !py-2 !text-xs">GitHub repository ↗</a>';
    if (p.demo) links += '<a href="' + esc(p.demo) + '" target="_blank" rel="noopener noreferrer" class="btn-ghost !px-4 !py-2 !text-xs">Live demo ↗</a>';
    if (!p.github && !p.demo) {
      links += '<a href="mailto:' + esc((state.doc.contact && state.doc.contact.email) || "") + "?subject=" +
        encodeURIComponent("Walkthrough request — " + (p.title || "project")) +
        '" class="btn-ghost !px-4 !py-2 !text-xs">Request a walkthrough</a>';
    }

    dlg.innerHTML =
      '<div class="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-line/70 bg-ink-card/95 px-6 py-4 backdrop-blur">' +
        "<div><p class=\"font-mono text-[10px] uppercase tracking-[0.18em] text-accent\">Case study · " + esc(p.category || "Project") + "</p>" +
        '<h3 class="mt-1 text-lg font-semibold text-txt-bright">' + esc(p.title) + "</h3></div>" +
        '<button type="button" class="rounded-md border border-line px-2.5 py-1 text-xs text-txt-dim transition hover:border-accent/50 hover:text-accent" data-close-dialog aria-label="Close">Close ✕</button>' +
      "</div>" +
      '<div class="cs-body px-6 pb-7 pt-1">' +
        (metrics ? '<div class="mt-5 flex flex-wrap gap-2">' + metrics + "</div>" : "") +
        "<h4>The problem</h4><p class=\"text-sm leading-relaxed text-txt-mid\">" + esc(p.problem || "") + "</p>" +
        "<h4>Architecture &amp; tools</h4><ul>" + arch + "</ul>" +
        "<h4>Impact</h4><p class=\"text-sm leading-relaxed text-txt-mid\">" + esc(p.impact || "") + "</p>" +
        (tech ? "<h4>Tech stack</h4><div class=\"mt-2 flex flex-wrap gap-2\">" + tech + "</div>" : "") +
        gallery +
        "<h4>Links</h4><div class=\"mt-3 flex flex-wrap gap-3\">" + links + "</div>" +
      "</div>";

    dlg.querySelector("[data-close-dialog]").addEventListener("click", function () { dlg.close(); });
    Array.prototype.forEach.call(dlg.querySelectorAll("[data-shot]"), function (b) {
      b.addEventListener("click", function () {
        openLightbox(imgs, parseInt(b.getAttribute("data-shot"), 10) || 0);
      });
    });
    if (typeof dlg.showModal === "function") dlg.showModal();
  }

  /* ---------------- lightbox ---------------- */

  var lb = { el: null, imgs: [], i: 0 };

  function buildLightbox() {
    // A native <dialog> so it lands in the top layer, above an open case-study dialog.
    var el = document.createElement("dialog");
    el.className = "lightbox";
    el.setAttribute("aria-label", "Image viewer");
    el.innerHTML =
      '<button type="button" class="lb-close" data-lb-close aria-label="Close image viewer">✕</button>' +
      '<button type="button" class="lb-nav lb-prev" data-lb-prev aria-label="Previous image">‹</button>' +
      '<img class="lb-img" alt="">' +
      '<button type="button" class="lb-nav lb-next" data-lb-next aria-label="Next image">›</button>' +
      '<p class="lb-count" aria-live="polite"></p>';
    document.body.appendChild(el);

    el.addEventListener("click", function (e) { if (e.target === el) closeLightbox(); });
    el.querySelector("[data-lb-close]").addEventListener("click", closeLightbox);
    el.querySelector("[data-lb-prev]").addEventListener("click", function (e) { e.stopPropagation(); step(-1); });
    el.querySelector("[data-lb-next]").addEventListener("click", function (e) { e.stopPropagation(); step(1); });
    el.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "ArrowRight") step(1);
    });
    return el;
  }

  function openLightbox(imgs, index) {
    if (!lb.el) lb.el = buildLightbox();
    lb.imgs = imgs.filter(Boolean);
    lb.i = index || 0;
    paintLightbox();
    if (!lb.el.open) lb.el.showModal();
  }

  function paintLightbox() {
    var img = lb.el.querySelector(".lb-img");
    img.src = lb.imgs[lb.i];
    img.alt = "Image " + (lb.i + 1);
    lb.el.querySelector(".lb-count").textContent = lb.imgs.length > 1 ? lb.i + 1 + " / " + lb.imgs.length : "";
    var multi = lb.imgs.length > 1;
    lb.el.querySelector("[data-lb-prev]").style.display = multi ? "" : "none";
    lb.el.querySelector("[data-lb-next]").style.display = multi ? "" : "none";
  }

  function step(d) {
    if (lb.imgs.length < 2) return;
    lb.i = (lb.i + d + lb.imgs.length) % lb.imgs.length;
    paintLightbox();
  }

  function closeLightbox() {
    if (!lb.el) return;
    if (lb.el.open) lb.el.close();
    document.body.classList.remove("no-scroll");
  }

  /* ---------------- Live BI Preview ---------------- */

  var BI = {
    filters: [
      { id: "all", label: "All departments" },
      { id: "partnerships", label: "Partnerships" },
      { id: "operations", label: "Operations" },
      { id: "finance", label: "Finance" }
    ],
    data: {
      all: {
        kpis: [
          { label: "Projects tracked", value: "20", unit: "+", note: "across 5 departments" },
          { label: "On-time reporting", value: "96", unit: "%", note: "vs 84% baseline" },
          { label: "Data accuracy", value: "99.2", unit: "%", note: "after reconciliation" }
        ],
        months: [{ m: "Jul", v: 42 }, { m: "Aug", v: 55 }, { m: "Sep", v: 48 }, { m: "Oct", v: 68 }, { m: "Nov", v: 61 }, { m: "Dec", v: 82 }],
        trend: [0.32, 0.41, 0.38, 0.55, 0.5, 0.66, 0.72, 0.86],
        trendLabel: "KPIs delivered per cycle"
      },
      partnerships: {
        kpis: [
          { label: "Partnerships", value: "9", unit: "", note: "2 repeat, coded 001/002" },
          { label: "On-time reporting", value: "97", unit: "%", note: "intake to evaluation" },
          { label: "Data accuracy", value: "99.4", unit: "%", note: "dual evaluation checks" }
        ],
        months: [{ m: "Jul", v: 3 }, { m: "Aug", v: 5 }, { m: "Sep", v: 4 }, { m: "Oct", v: 7 }, { m: "Nov", v: 6 }, { m: "Dec", v: 9 }],
        trend: [0.28, 0.36, 0.33, 0.5, 0.46, 0.6, 0.68, 0.8],
        trendLabel: "Active partnerships per month"
      },
      operations: {
        kpis: [
          { label: "Field activities", value: "1.4", unit: "k", note: "calls, visits, follow-ups" },
          { label: "On-time reporting", value: "94", unit: "%", note: "weekly cycle" },
          { label: "Data accuracy", value: "98.8", unit: "%", note: "audit-ready trail" }
        ],
        months: [{ m: "Jul", v: 18 }, { m: "Aug", v: 24 }, { m: "Sep", v: 21 }, { m: "Oct", v: 29 }, { m: "Nov", v: 26 }, { m: "Dec", v: 34 }],
        trend: [0.3, 0.45, 0.4, 0.58, 0.54, 0.7, 0.66, 0.9],
        trendLabel: "Activities logged per week"
      },
      finance: {
        kpis: [
          { label: "Reconciled records", value: "3.2", unit: "k", note: "monthly close" },
          { label: "On-time reporting", value: "98", unit: "%", note: "variance flagged" },
          { label: "Manual time saved", value: "15", unit: "%", note: "automated workflows" }
        ],
        months: [{ m: "Jul", v: 26 }, { m: "Aug", v: 31 }, { m: "Sep", v: 29 }, { m: "Oct", v: 38 }, { m: "Nov", v: 41 }, { m: "Dec", v: 46 }],
        trend: [0.4, 0.44, 0.5, 0.48, 0.62, 0.66, 0.74, 0.82],
        trendLabel: "Reconciled records per close"
      }
    }
  };

  function barChart(months) {
    var max = Math.max.apply(null, months.map(function (d) { return d.v; })) || 1;
    var w = 520, h = 190, pad = 34;
    var bw = (w - pad * 2) / months.length;
    var bars = months.map(function (d, i) {
      var bh = Math.round(((h - pad - 24) * d.v) / max);
      var x = pad + i * bw + bw * 0.18;
      var y = h - pad - bh;
      var last = i === months.length - 1;
      return (
        '<g><rect x="' + x.toFixed(1) + '" y="' + y + '" width="' + (bw * 0.64).toFixed(1) + '" height="' + bh +
        '" rx="4" fill="' + (last ? "#64ffda" : "#2f5c8f") + '" fill-opacity="' + (last ? "0.95" : "0.9") + '"></rect>' +
        '<text x="' + (x + bw * 0.32).toFixed(1) + '" y="' + (h - pad + 18) + '" text-anchor="middle" fill="#8892b0" font-size="11" font-family="JetBrains Mono, monospace">' + esc(d.m) + "</text>" +
        '<text x="' + (x + bw * 0.32).toFixed(1) + '" y="' + (y - 8) + '" text-anchor="middle" fill="#ccd6f6" font-size="11" font-family="JetBrains Mono, monospace">' + d.v + "</text></g>"
      );
    }).join("");
    return '<svg viewBox="0 0 ' + w + " " + h + '" width="100%" role="img" aria-label="Monthly volume bar chart" class="overflow-visible">' +
      '<line x1="' + pad + '" y1="' + (h - pad) + '" x2="' + (w - pad / 2) + '" y2="' + (h - pad) + '" stroke="#1f3a5f"></line>' + bars + "</svg>";
  }

  function areaChart(points, label) {
    var w = 520, h = 190, pad = 26, n = points.length;
    var coords = points.map(function (v, i) {
      return [pad + ((w - pad * 2) / (n - 1)) * i, h - pad - v * (h - pad * 2)];
    });
    var line = coords.map(function (c, i) { return (i ? "L" : "M") + c[0].toFixed(1) + " " + c[1].toFixed(1); }).join(" ");
    var area = line + " L" + coords[n - 1][0].toFixed(1) + " " + (h - pad) + " L" + coords[0][0].toFixed(1) + " " + (h - pad) + " Z";
    var dots = coords.map(function (c) { return '<circle cx="' + c[0].toFixed(1) + '" cy="' + c[1].toFixed(1) + '" r="3" fill="#64ffda"></circle>'; }).join("");
    return '<svg viewBox="0 0 ' + w + " " + h + '" width="100%" role="img" aria-label="' + esc(label) + '" class="overflow-visible">' +
      '<defs><linearGradient id="biArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#64ffda" stop-opacity="0.28"></stop>' +
      '<stop offset="100%" stop-color="#64ffda" stop-opacity="0"></stop></linearGradient></defs>' +
      '<line x1="' + pad + '" y1="' + (h - pad) + '" x2="' + (w - pad) + '" y2="' + (h - pad) + '" stroke="#1f3a5f"></line>' +
      '<path d="' + area + '" fill="url(#biArea)"></path>' +
      '<path d="' + line + '" fill="none" stroke="#64ffda" stroke-width="2.4"></path>' + dots + "</svg>";
  }

  function initBI() {
    var root = $("bi-widget");
    if (!root) return;
    var current = "all";

    function paint() {
      var d = BI.data[current];
      root.querySelector("#bi-pills").innerHTML = BI.filters.map(function (f) {
        var on = f.id === current;
        return '<button type="button" class="bi-pill' + (on ? " is-active" : "") + '" data-bi="' + f.id + '" aria-pressed="' + (on ? "true" : "false") + '">' + esc(f.label) + "</button>";
      }).join("");

      root.querySelector("#bi-kpis").innerHTML = d.kpis.map(function (k) {
        return '<div class="bi-kpi">' +
          '<p class="font-mono text-[10px] uppercase tracking-[0.16em] text-txt-dimmer">' + esc(k.label) + "</p>" +
          '<p class="mt-2 text-2xl font-semibold tracking-tight text-txt-bright">' + esc(k.value) + '<span class="text-sm font-medium text-accent">' + esc(k.unit) + "</span></p>" +
          '<p class="mt-1 text-[11px] text-txt-dim">' + esc(k.note) + "</p></div>";
      }).join("");

      root.querySelector("#bi-bars").innerHTML = barChart(d.months);
      root.querySelector("#bi-area").innerHTML = areaChart(d.trend, d.trendLabel);
      root.querySelector("#bi-trend-label").textContent = d.trendLabel;

      Array.prototype.forEach.call(root.querySelectorAll("[data-bi]"), function (b) {
        b.addEventListener("click", function () {
          current = b.getAttribute("data-bi");
          var body = root.querySelector("#bi-body");
          body.classList.add("is-updating");
          window.setTimeout(function () { paint(); body.classList.remove("is-updating"); }, 120);
        });
      });
    }
    paint();
  }

  /* ---------------- boot ---------------- */

  function renderAll() {
    document.title = (state.doc.branding && state.doc.branding.siteTitle) || document.title;
    renderNav();
    renderHero();
    renderSnapshot();
    renderWork();
    renderExperience();
    renderCustomSections();
    renderContact();
  }

  function boot() {
    fetch(DATA_URL + "?v=" + Date.now(), { cache: "no-store" })
      .then(function (r) {
        if (!r.ok) throw new Error("site.json " + r.status);
        return r.json();
      })
      .then(function (doc) {
        state.doc = doc || {};
        renderAll();
      })
      .catch(function (err) {
        var box = $("load-error");
        if (box) box.classList.remove("hidden");
        if (window.console && console.warn) console.warn("[portfolio] site.json:", err.message);
      });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
