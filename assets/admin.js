/* Portfolio CMS — private admin. Everything runs in the browser; the only
   network calls go to api.github.com with the token kept in localStorage. */
(function () {
  "use strict";

  var LS = { token: "pf_token", cfg: "pf_cfg", draft: "pf_draft" };
  var cfg = { owner: "abdelrhman-elhbak", repo: "abdelrhman-elhbak.github.io", branch: "main" };
  var token = "";
  var doc = null;
  var publishedJson = "";
  var sha = null;
  var uploads = [];
  var tab = "header";
  var editingProject = null;
  var reassign = null;
  var busy = false;

  /* ---------------- tiny dom helpers ---------------- */

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function slugify(s) {
    return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  }

  function getPath(obj, path) {
    var parts = path.split(".");
    var cur = obj;
    for (var i = 0; i < parts.length; i++) {
      if (cur == null) return undefined;
      cur = cur[parts[i]];
    }
    return cur;
  }

  function setPath(obj, path, value) {
    var parts = path.split(".");
    var cur = obj;
    for (var i = 0; i < parts.length - 1; i++) {
      var k = parts[i];
      if (cur[k] == null) cur[k] = /^\d+$/.test(parts[i + 1]) ? [] : {};
      cur = cur[k];
    }
    cur[parts[parts.length - 1]] = value;
  }

  /* ---------------- status + toast ---------------- */

  function setStatus(msg, kind) {
    var box = $("#status");
    if (!msg) { box.classList.add("hidden"); box.textContent = ""; return; }
    box.className = "status" + (kind ? " " + kind : "");
    box.textContent = msg;
  }

  var toastTimer = null;
  function toast(msg, kind) {
    var t = $("#toast");
    t.textContent = msg;
    t.className = "toast is-on" + (kind ? " " + kind : "");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.className = "toast"; }, 4200);
  }

  /* ---------------- github api ---------------- */

  function api(path, opts) {
    opts = opts || {};
    var url = "https://api.github.com" + path;
    var headers = {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28"
    };
    if (token) headers.Authorization = "Bearer " + token;
    if (opts.body) headers["Content-Type"] = "application/json";
    return fetch(url, {
      method: opts.method || "GET",
      headers: headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined
    }).then(function (res) {
      return res.text().then(function (text) {
        var data = null;
        try { data = text ? JSON.parse(text) : null; } catch (e) { data = { raw: text }; }
        if (!res.ok) {
          var err = new Error((data && data.message) || ("HTTP " + res.status));
          err.status = res.status;
          err.data = data;
          throw err;
        }
        return data;
      });
    });
  }

  function contentsPath(path) {
    return "/repos/" + cfg.owner + "/" + cfg.repo + "/contents/" + path.split("/").map(encodeURIComponent).join("/");
  }

  function b64encodeUtf8(str) {
    var bytes = new TextEncoder().encode(str);
    var bin = "";
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  function b64decodeUtf8(b64) {
    var bin = atob(String(b64).replace(/\s/g, ""));
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  /* ---------------- dirty state + draft ---------------- */

  function currentJson() { return JSON.stringify(doc); }

  function isDirty() {
    return !!doc && (currentJson() !== publishedJson || uploads.length > 0);
  }

  function markDirty() {
    var d = $("#dirty");
    if (isDirty()) { d.classList.remove("hidden"); } else { d.classList.add("hidden"); }
    try {
      if (isDirty()) localStorage.setItem(LS.draft, currentJson());
      else localStorage.removeItem(LS.draft);
    } catch (e) { /* storage full or blocked — not fatal */ }
  }

  /* ---------------- field builders ---------------- */

  function fText(label, path, opts) {
    opts = opts || {};
    return '<label class="field"><span>' + esc(label) + "</span>" +
      '<input type="' + (opts.type || "text") + '" data-path="' + esc(path) + '" value="' + esc(getPath(doc, path) || "") + '"' +
      (opts.placeholder ? ' placeholder="' + esc(opts.placeholder) + '"' : "") + "></label>";
  }

  function fArea(label, path, rows, hint) {
    var val = getPath(doc, path);
    if (Array.isArray(val)) val = val.join("\n");
    return '<label class="field"><span>' + esc(label) + "</span>" +
      '<textarea rows="' + (rows || 4) + '" data-path="' + esc(path) + '" data-array="' + (Array.isArray(getPath(doc, path)) ? "1" : "0") + '">' +
      esc(val || "") + "</textarea>" +
      (hint ? '<p class="help">' + esc(hint) + "</p>" : "") + "</label>";
  }

  function fSelect(label, path, options) {
    var val = getPath(doc, path);
    return '<label class="field"><span>' + esc(label) + "</span><select data-path=\"" + esc(path) + '">' +
      options.map(function (o) {
        var v = typeof o === "string" ? o : o.value;
        var t = typeof o === "string" ? o : o.label;
        return '<option value="' + esc(v) + '"' + (String(val) === String(v) ? " selected" : "") + ">" + esc(t) + "</option>";
      }).join("") + "</select></label>";
  }

  function fToggle(label, path, hint) {
    return '<label class="toggle" style="margin:6px 0 14px"><input type="checkbox" data-path="' + esc(path) + '" data-bool="1"' +
      (getPath(doc, path) !== false ? " checked" : "") + "> " + esc(label) +
      (hint ? ' <span class="help" style="margin:0">' + esc(hint) + "</span>" : "") + "</label>";
  }

  function rowTools(list, i, total, extra) {
    return '<div class="row-tools">' + (extra || "") +
      '<button type="button" class="btn btn-icon tiny" data-act="up" data-list="' + list + '" data-i="' + i + '" title="Move up"' + (i === 0 ? " disabled" : "") + ">↑</button>" +
      '<button type="button" class="btn btn-icon tiny" data-act="down" data-list="' + list + '" data-i="' + i + '" title="Move down"' + (i === total - 1 ? " disabled" : "") + ">↓</button>" +
      '<button type="button" class="btn btn-icon tiny danger" data-act="del" data-list="' + list + '" data-i="' + i + '" title="Delete">✕</button>' +
      "</div>";
  }

  function uploadZone(kind, extraAttrs, label) {
    return '<div class="upload-zone" data-drop="' + kind + '" ' + (extraAttrs || "") + ">" +
      (label || "Drag a file here, or click to choose") +
      '<input type="file" class="hidden" data-upload="' + kind + '" ' + (extraAttrs || "") + ">" +
      "</div>";
  }

  function previewSrc(path) {
    if (!path) return "";
    for (var i = 0; i < uploads.length; i++) if (uploads[i].path === path) return uploads[i].preview;
    return path;
  }

  /* ---------------- auth ---------------- */

  function showAuth() {
    $("#auth-view").classList.remove("hidden");
    $("#app-view").classList.add("hidden");
    $("#auth-owner").value = cfg.owner;
    $("#auth-repo").value = cfg.repo;
    $("#auth-branch").value = cfg.branch;
    $("#auth-token").focus();
  }

  function connect() {
    var owner = $("#auth-owner").value.trim();
    var repo = $("#auth-repo").value.trim();
    var branch = $("#auth-branch").value.trim() || "main";
    var tok = $("#auth-token").value.trim();
    var st = $("#auth-status");

    if (!owner || !repo || !tok) { st.textContent = "Owner, repo and token are required."; return; }
    st.textContent = "Checking token…";
    token = tok;
    cfg = { owner: owner, repo: repo, branch: branch };

    api("/repos/" + owner + "/" + repo)
      .then(function (info) {
        var perms = (info && info.permissions) || {};
        if (perms.push === false) throw new Error("This token can read the repo but not write to it. Give it Contents: Read and write.");
        localStorage.setItem(LS.token, tok);
        localStorage.setItem(LS.cfg, JSON.stringify(cfg));
        st.textContent = "";
        startApp();
      })
      .catch(function (err) {
        token = "";
        st.textContent = err.status === 401
          ? "GitHub rejected that token (401). Check it was copied whole and is not expired."
          : err.status === 404
            ? "Repo not found with this token (404). Check owner/repo and that the token has access to this repository."
            : err.message;
      });
  }

  /* ---------------- load / render ---------------- */

  function loadDoc() {
    setStatus("Loading data/site.json from GitHub…");
    return api(contentsPath("data/site.json") + "?ref=" + encodeURIComponent(cfg.branch))
      .then(function (file) {
        sha = file.sha;
        var text = b64decodeUtf8(file.content || "");
        doc = JSON.parse(text);
        publishedJson = currentJson();
        return doc;
      });
  }

  function renderTabs() {
    var tabs = [
      { id: "header", label: "1 · Header & Hero" },
      { id: "sections", label: "2 · Sections & Navbar" },
      { id: "snapshot", label: "3 · KPIs & Skills" },
      { id: "projects", label: "4 · Categories & Projects" },
      { id: "experience", label: "5 · Experience & Education" },
      { id: "contact", label: "6 · Contact & Socials" }
    ];
    $("#tabs").innerHTML = tabs.map(function (t) {
      return '<button type="button" class="tab' + (tab === t.id ? " is-active" : "") + '" data-tab="' + t.id + '">' + esc(t.label) + "</button>";
    }).join("");
  }

  function render() {
    renderTabs();
    var panel = $("#panel");
    if (tab === "header") panel.innerHTML = viewHeader();
    else if (tab === "sections") panel.innerHTML = viewSections();
    else if (tab === "snapshot") panel.innerHTML = viewSnapshot();
    else if (tab === "projects") panel.innerHTML = viewProjects();
    else if (tab === "experience") panel.innerHTML = viewExperience();
    else if (tab === "contact") panel.innerHTML = viewContact();
    markDirty();
  }

  function startApp() {
    $("#auth-view").classList.add("hidden");
    $("#app-view").classList.remove("hidden");
    $("#repo-label").textContent = cfg.owner + "/" + cfg.repo + " · " + cfg.branch;

    loadDoc()
      .then(function () {
        var draft = null;
        try { draft = localStorage.getItem(LS.draft); } catch (e) { draft = null; }
        if (draft && draft !== publishedJson) {
          setStatus("You have unsaved changes from an earlier session.", "warn");
          $("#status").innerHTML = 'You have unsaved changes from an earlier session. ' +
            '<button type="button" class="btn tiny" data-act="restore-draft">Restore them</button> ' +
            '<button type="button" class="btn tiny" data-act="discard-draft">Discard</button>';
          $("#status").classList.remove("hidden");
        } else {
          setStatus("");
        }
        render();
      })
      .catch(function (err) {
        setStatus("Could not load data/site.json — " + err.message +
          "\nThe file must exist on branch " + cfg.branch + " and the token needs Contents: Read.", "err");
      });
  }

  /* ---------------- shared list actions ---------------- */

  function listArray(name) {
    if (name.indexOf(".") !== -1) return getPath(doc, name);
    return getPath(doc, name);
  }

  function moveItem(list, i, dir) {
    var arr = listArray(list);
    if (!arr) return;
    var j = i + dir;
    if (j < 0 || j >= arr.length) return;
    var tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }

  /* ---------------- tab 1: header, hero, files ---------------- */

  function viewHeader() {
    var h = doc.hero || (doc.hero = {});
    var b = doc.branding || (doc.branding = {});
    var ab = b.actionButton || (b.actionButton = {});
    var portrait = h.portrait || "";

    var ctas = (h.ctas || []).map(function (c, i, arr) {
      return '<div class="row"><div class="row-head"><span class="row-title">Button ' + (i + 1) + "</span>" +
        rowTools("hero.ctas", i, arr.length) + "</div>" +
        '<div class="grid-2">' + fText("Label", "hero.ctas." + i + ".label") + fText("Target (#section, cv, or https://…)", "hero.ctas." + i + ".target") + "</div>" +
        fSelect("Style", "hero.ctas." + i + ".style", [{ value: "primary", label: "Primary (filled)" }, { value: "ghost", label: "Secondary (outline)" }]) +
        "</div>";
    }).join("");

    return '<div class="group"><header><h2>Branding &amp; navbar</h2></header>' +
        '<div class="grid-2">' + fText("Site title (browser tab)", "branding.siteTitle") +
        fText("Logo initials", "branding.logoInitials") + "</div>" +
        fText("Logo name (next to the initials)", "branding.logoName") +
      "</div>" +

      '<div class="group"><header><h2>Hero</h2><span class="hint">the first screen</span></header>' +
        '<div class="grid-2">' + fText("Eyebrow (location)", "hero.eyebrow") + fText("Eyebrow note", "hero.eyebrowNote") + "</div>" +
        fText("Full name", "hero.name") +
        fText("Role / subtitle", "hero.role") +
        fArea("Bio paragraph", "hero.bio", 4) +
        fText("Availability badge", "hero.badge") +
        '<div class="grid-2">' + fText("“Currently” card label", "hero.currently.label") + fText("“Currently” card text", "hero.currently.title") + "</div>" +
      "</div>" +

      '<div class="group"><header><h2>Portrait photo</h2></header>' +
        '<div class="grid-2" style="align-items:start">' +
          "<div>" + (portrait ? '<img class="thumb portrait" src="' + esc(previewSrc(portrait)) + '" alt="Portrait preview">' : '<div class="empty">No photo yet</div>') + "</div>" +
          "<div>" + uploadZone("portrait", "", "Drop a portrait here, or click to choose (JPG/PNG)") +
          '<p class="help">Uploaded to <code>assets/</code> when you publish. A 4:5 crop looks best — head and shoulders.</p>' +
          fText("Portrait path", "hero.portrait") + "</div>" +
        "</div>" +
      "</div>" +

      '<div class="group"><header><h2>Hero buttons</h2><span class="hint">label + target</span></header>' +
        (ctas || '<div class="empty">No buttons yet.</div>') +
        '<button type="button" class="btn" data-act="add" data-list="hero.ctas">+ Add button</button>' +
        '<p class="help">Target <code>#work</code> scrolls to a section, <code>cv</code> uses the CV button below, or paste any https:// link.</p>' +
      "</div>" +

      '<div class="group"><header><h2>CV / top-right action button</h2></header>' +
        fToggle("Show the button in the navbar", "branding.actionButton.visible") +
        '<div class="grid-2">' + fText("Button label", "branding.actionButton.label") +
        fSelect("Type", "branding.actionButton.type", [{ value: "file", label: "Uploaded PDF file" }, { value: "url", label: "Custom external URL" }]) + "</div>" +
        (ab.type === "url"
          ? fText("Custom URL", "branding.actionButton.url", { placeholder: "https://…" })
          : '<div class="grid-2" style="align-items:start">' +
            "<div>" + uploadZone("cv", "", "Drop the CV PDF here to replace it") +
            '<p class="help">Saved as <code>assets/Abdelrhman_Elhbak_CV_Final.pdf</code>.</p></div>' +
            "<div>" + fText("File path", "branding.actionButton.path") + "</div></div>") +
      "</div>";
  }

  /* ---------------- tab 2: sections & navbar ---------------- */

  function viewSections() {
    var secKeys = [
      { key: "snapshot", label: "Snapshot" },
      { key: "work", label: "Case studies" },
      { key: "experience", label: "Experience" },
      { key: "contact", label: "Contact" }
    ];
    var secs = secKeys.map(function (s) {
      var d = getPath(doc, "sections." + s.key) || {};
      return '<div class="row"><div class="row-head"><span class="row-title">' + esc(s.label) + "</span>" +
        (d.visible === false ? '<span class="pill">hidden</span>' : '<span class="pill">visible</span>') + "</div>" +
        '<div class="grid-3">' + fText("Number", "sections." + s.key + ".number") +
        fText("Title", "sections." + s.key + ".title") +
        fToggle("Visible", "sections." + s.key + ".visible") + "</div>" +
        fArea("Subtitle", "sections." + s.key + ".subtitle", 2) + "</div>";
    }).join("");

    var links = (getPath(doc, "branding.navLinks") || []).map(function (l, i, arr) {
      return '<div class="row"><div class="row-head"><span class="row-title">Link ' + (i + 1) + "</span>" +
        rowTools("branding.navLinks", i, arr.length) + "</div>" +
        '<div class="grid-2">' + fText("Label", "branding.navLinks." + i + ".label") +
        fText("Target", "branding.navLinks." + i + ".href", { placeholder: "#snapshot" }) + "</div></div>";
    }).join("");

    var custom = (doc.customSections || []).map(function (cs, i, arr) {
      var cards = (cs.cards || []).map(function (c, ci, carr) {
        return '<div class="row"><div class="row-head"><span class="row-title">Card ' + (ci + 1) + "</span>" +
          rowTools("customSections." + i + ".cards", ci, carr.length) + "</div>" +
          '<div class="grid-2">' + fText("Title", "customSections." + i + ".cards." + ci + ".title") +
          fText("Link (optional)", "customSections." + i + ".cards." + ci + ".link", { placeholder: "https://…" }) + "</div>" +
          fArea("Description", "customSections." + i + ".cards." + ci + ".description", 2) +
          (c.image ? '<img class="thumb" style="max-width:220px" src="' + esc(previewSrc(c.image)) + '" alt="">' : "") +
          uploadZone("custom", 'data-i="' + i + '" data-ci="' + ci + '"', "Add an image (optional)") +
          "</div>";
      }).join("");

      return '<div class="group"><header><h2>' + esc(cs.title || "Custom section") + "</h2>" +
        '<div class="row-tools">' +
        '<button type="button" class="btn btn-icon tiny" data-act="up" data-list="customSections" data-i="' + i + '"' + (i === 0 ? " disabled" : "") + ">↑</button>" +
        '<button type="button" class="btn btn-icon tiny" data-act="down" data-list="customSections" data-i="' + i + '"' + (i === arr.length - 1 ? " disabled" : "") + ">↓</button>" +
        '<button type="button" class="btn btn-icon tiny danger" data-act="del" data-list="customSections" data-i="' + i + '">✕</button></div></header>' +
        '<div class="grid-2">' + fText("Section title", "customSections." + i + ".title") +
        fText("Section number (optional)", "customSections." + i + ".number") + "</div>" +
        fArea("Subtitle", "customSections." + i + ".subtitle", 2) +
        '<div class="divider"></div>' + (cards || '<div class="empty">No cards yet.</div>') +
        '<button type="button" class="btn" data-act="add" data-list="customSections.' + i + '.cards">+ Add card</button>' +
        "</div>";
    }).join("");

    return '<div class="group"><header><h2>Sections</h2><span class="hint">number, heading, subtitle, visibility</span></header>' + secs + "</div>" +
      '<div class="group"><header><h2>Navbar links</h2></header>' + (links || '<div class="empty">No links.</div>') +
      '<button type="button" class="btn" data-act="add" data-list="branding.navLinks">+ Add link</button>' +
      '<p class="help">A link to a hidden section is hidden automatically on the site.</p></div>' +
      '<div class="group"><header><h2>Custom sections</h2><span class="hint">hidden automatically when empty</span></header>' +
      (custom || '<div class="empty">No custom sections yet.</div>') +
      '<button type="button" class="btn" data-act="add-custom-section">+ Add new section</button></div>';
  }

  /* ---------------- tab 3: KPIs, skills, work style ---------------- */

  function viewSnapshot() {
    var s = doc.snapshot || (doc.snapshot = {});

    var kpis = (s.kpis || []).map(function (k, i, arr) {
      return '<div class="row"><div class="row-head"><span class="row-title">KPI ' + (i + 1) + "</span>" +
        rowTools("snapshot.kpis", i, arr.length) + "</div>" +
        '<div class="grid-3">' + fText("Label", "snapshot.kpis." + i + ".label") +
        fText("Value", "snapshot.kpis." + i + ".value") +
        fText("Accent word (optional)", "snapshot.kpis." + i + ".accent") + "</div>" +
        fText("Sublabel", "snapshot.kpis." + i + ".sublabel") + "</div>";
    }).join("");

    var stack = (s.techStack || []).map(function (t, i, arr) {
      return '<div class="row"><div class="row-head"><span class="row-title">Item ' + (i + 1) + "</span>" +
        rowTools("snapshot.techStack", i, arr.length) + "</div>" +
        '<div class="grid-3">' + fText("Category", "snapshot.techStack." + i + ".category") +
        fText("Name", "snapshot.techStack." + i + ".name") +
        fText("Note", "snapshot.techStack." + i + ".note") + "</div></div>";
    }).join("");

    var how = (s.howIWork || []).map(function (w, i, arr) {
      return '<div class="row"><div class="row-head"><span class="row-title">Principle ' + (i + 1) + "</span>" +
        rowTools("snapshot.howIWork", i, arr.length) + "</div>" +
        fText("Lead phrase", "snapshot.howIWork." + i + ".title") +
        fText("Rest of the sentence", "snapshot.howIWork." + i + ".text") + "</div>";
    }).join("");

    var bi = s.biPreview || (s.biPreview = {});

    return '<div class="group"><header><h2>KPI cards</h2><span class="hint">' + (s.kpis || []).length + " cards</span></header>" +
        (kpis || '<div class="empty">No KPI cards.</div>') +
        '<button type="button" class="btn" data-act="add" data-list="snapshot.kpis">+ Add KPI card</button></div>' +

      '<div class="group"><header><h2>Tech stack</h2></header>' +
        (stack || '<div class="empty">No stack items.</div>') +
        '<button type="button" class="btn" data-act="add" data-list="snapshot.techStack">+ Add stack item</button></div>' +

      '<div class="group"><header><h2>“Also” tags</h2><span class="hint">one per line</span></header>' +
        fArea("Skills shown after the stack", "snapshot.alsoSkills", 5, "Each line becomes a tag in the “Also” line.") + "</div>" +

      '<div class="group"><header><h2>How I work</h2></header>' +
        (how || '<div class="empty">No principles.</div>') +
        '<button type="button" class="btn" data-act="add" data-list="snapshot.howIWork">+ Add principle</button></div>' +

      '<div class="group"><header><h2>Live BI Preview</h2><span class="hint">interactive sample dashboard</span></header>' +
        fToggle("Show the widget in the Snapshot section", "snapshot.biPreview.enabled") +
        fText("Widget title", "snapshot.biPreview.title") +
        fArea("Intro line", "snapshot.biPreview.intro", 2) +
        fArea("Footnote", "snapshot.biPreview.note", 2) + "</div>";
  }

  /* ---------------- tab 4: categories & projects ---------------- */

  function projectUsage(cat) {
    return (doc.projects || []).filter(function (p) { return p.category === cat; }).length;
  }

  function viewProjects() {
    if (editingProject !== null && doc.projects && doc.projects[editingProject]) return viewProjectForm(editingProject);

    var cats = (doc.categories || []).map(function (c, i, arr) {
      var used = projectUsage(c);
      return '<div class="row"><div class="row-head">' +
        '<input type="text" data-path="categories.' + i + '" value="' + esc(c) + '" style="max-width:280px">' +
        '<div class="row-tools"><span class="pill">' + used + " project" + (used === 1 ? "" : "s") + "</span>" +
        '<button type="button" class="btn btn-icon tiny" data-act="up" data-list="categories" data-i="' + i + '"' + (i === 0 ? " disabled" : "") + ">↑</button>" +
        '<button type="button" class="btn btn-icon tiny" data-act="down" data-list="categories" data-i="' + i + '"' + (i === arr.length - 1 ? " disabled" : "") + ">↓</button>" +
        '<button type="button" class="btn btn-icon tiny danger" data-act="del-category" data-i="' + i + '">✕</button>' +
        "</div></div></div>";
    }).join("");

    var reassignBox = "";
    if (reassign) {
      var other = (doc.categories || []).filter(function (_, i) { return i !== reassign.index; });
      reassignBox = '<div class="row" style="border-color:rgba(255,212,121,.4)">' +
        '<p style="margin:0 0 10px;color:var(--warn);font-size:13px">' +
        esc(doc.categories[reassign.index]) + " is used by " + projectUsage(doc.categories[reassign.index]) +
        " project(s). Choose where they should move, then delete the category.</p>" +
        fSelect("Move projects to", "categories.__target", other.length ? other : ["— none —"]) +
        '<div style="display:flex;gap:8px"><button type="button" class="btn primary" data-act="confirm-del-category">Move &amp; delete</button>' +
        '<button type="button" class="btn" data-act="cancel-del-category">Cancel</button></div></div>';
    }

    var list = (doc.projects || []).map(function (p, i, arr) {
      return '<div class="row"><div class="row-head" style="margin-bottom:0">' +
        '<div><div style="font-weight:600;color:var(--txt)">' + esc(p.title || "Untitled project") + "</div>" +
        '<div class="help">' + esc(p.category || "no category") + (p.date ? " · " + esc(p.date) : "") + "</div></div>" +
        '<div class="row-tools">' +
        '<label class="toggle" title="Featured"><input type="checkbox" data-act="toggle-featured" data-i="' + i + '"' + (p.featured ? " checked" : "") + "> Featured</label>" +
        '<button type="button" class="btn tiny" data-act="edit-project" data-i="' + i + '">Edit</button>' +
        '<button type="button" class="btn btn-icon tiny" data-act="dup-project" data-i="' + i + '" title="Duplicate">⧉</button>' +
        '<button type="button" class="btn btn-icon tiny" data-act="up" data-list="projects" data-i="' + i + '"' + (i === 0 ? " disabled" : "") + ">↑</button>" +
        '<button type="button" class="btn btn-icon tiny" data-act="down" data-list="projects" data-i="' + i + '"' + (i === arr.length - 1 ? " disabled" : "") + ">↓</button>" +
        '<button type="button" class="btn btn-icon tiny danger" data-act="del" data-list="projects" data-i="' + i + '">✕</button>' +
        "</div></div></div>";
    }).join("");

    return '<div class="group"><header><h2>Categories</h2><span class="hint">drive the public filter tabs</span></header>' +
        (cats || '<div class="empty">No categories.</div>') + reassignBox +
        '<div style="display:flex;gap:8px;margin-top:10px"><input type="text" id="new-cat" placeholder="New category name" style="max-width:280px">' +
        '<button type="button" class="btn" data-act="add-category">+ Add Category</button></div>' +
        '<p class="help">A category with no projects is hidden from the public filter bar.</p></div>' +

      '<div class="group"><header><h2>Projects</h2><span class="hint">' + (doc.projects || []).length + " total</span></header>" +
        (list || '<div class="empty">No projects yet.</div>') +
        '<button type="button" class="btn primary" data-act="new-project" style="margin-top:10px">+ Add project</button></div>';
  }

  function viewProjectForm(i) {
    var p = doc.projects[i];
    var cats = (doc.categories || []).map(function (c) { return { value: c, label: c }; });
    var imgs = (p.images || []);
    var gallery = imgs.map(function (src, gi) {
      return '<div class="gallery-item">' +
        '<img class="thumb" src="' + esc(previewSrc(src)) + '" alt="">' +
        (p.cover === src ? '<span class="cover-flag">cover</span>' : "") +
        '<button type="button" class="rm" data-act="rm-image" data-i="' + i + '" data-gi="' + gi + '" title="Remove">✕</button>' +
        (p.cover === src ? "" : '<button type="button" class="btn tiny" style="width:100%;margin-top:4px" data-act="set-cover" data-i="' + i + '" data-gi="' + gi + '">Set cover</button>') +
        "</div>";
    }).join("");

    var diagramOptions = ["smarthire", "zawag", "sharepoint", "manufacturing", "generic"].map(function (d) {
      return { value: d, label: d === "generic" ? "generic (fallback)" : d };
    });

    return '<div class="group"><header><h2>' + (p.title ? "Edit project" : "New project") + "</h2>" +
        '<button type="button" class="btn" data-act="back-to-projects">← Back to list</button></header>' +
        '<div class="grid-2">' + fText("Title", "projects." + i + ".title") +
        fSelect("Category", "projects." + i + ".category", cats) + "</div>" +
        '<div style="display:flex;gap:8px;align-items:center;margin-bottom:12px">' +
        '<input type="text" id="inline-cat" placeholder="New category" style="max-width:220px">' +
        '<button type="button" class="btn tiny" data-act="inline-add-category" data-i="' + i + '">+ New category</button></div>' +
        '<div class="grid-2">' + fText("Year / date", "projects." + i + ".date") +
        fText("GitHub URL", "projects." + i + ".github", { placeholder: "https://github.com/…" }) + "</div>" +
        fText("Live demo URL", "projects." + i + ".demo", { placeholder: "https://… (optional)" }) +
        fToggle("Featured (shown first under All)", "projects." + i + ".featured") +
        fArea("Short summary", "projects." + i + ".summary", 3) +
        '<div class="grid-2">' + fArea("Metric pills", "projects." + i + ".metrics", 4, "One per line.") +
        fArea("Tech tags", "projects." + i + ".tech", 4, "One per line.") + "</div>" +
        fArea("Problem", "projects." + i + ".problem", 3) +
        fArea("Architecture bullets", "projects." + i + ".architecture", 5, "One per line.") +
        fArea("Impact", "projects." + i + ".impact", 3) +
        "</div>" +

      '<div class="group"><header><h2>Images</h2><span class="hint">uploaded to assets/projects/</span></header>' +
        '<div class="grid-2" style="align-items:start"><div>' +
        uploadZone("project-images", 'data-i="' + i + '"', "Drag screenshots here, or click to choose") +
        '<p class="help">The first uploaded image becomes the cover unless you pick another.</p></div>' +
        "<div>" + (gallery ? '<div class="gallery-grid">' + gallery + "</div>" : '<div class="empty">No images — the SVG diagram is used.</div>') + "</div></div>" +
        '<div class="divider"></div>' +
        '<div class="grid-2">' + fSelect("Cover image", "projects." + i + ".cover", [{ value: "", label: "— none (use diagram) —" }].concat(imgs.map(function (src) { return { value: src, label: src.split("/").pop() }; }))) +
        fSelect("Fallback diagram", "projects." + i + ".diagram", diagramOptions) + "</div>" +
      "</div>" +

      '<div class="group"><header><h2>Live card preview</h2></header>' + miniCard(p) + "</div>";
  }

  function miniCard(p) {
    var cover = p.cover ? '<img class="thumb" src="' + esc(previewSrc(p.cover)) + '" alt="">'
      : '<div class="thumb" style="display:block;overflow:hidden">' +
        (window.portfolioDiagramFor ? window.portfolioDiagramFor(p.diagram) : "") + "</div>";
    return '<div class="mini-card">' + cover +
      '<div class="body">' +
      '<div style="display:flex;justify-content:space-between;gap:10px"><span class="tag">' + esc(p.category || "project") + "</span>" +
      '<span class="pill">' + esc(p.date || "") + "</span></div>" +
      "<h4>" + esc(p.title || "Untitled project") + "</h4>" +
      "<p>" + esc(p.summary || "") + "</p>" +
      ((p.metrics || []).length ? '<div class="pill-list">' + p.metrics.slice(0, 3).map(function (m) { return '<span class="pill">' + esc(m) + "</span>"; }).join("") + "</div>" : "") +
      "</div></div>";
  }

  /* ---------------- tab 5: experience & education ---------------- */

  function viewExperience() {
    var jobs = (doc.experience || []).map(function (j, i, arr) {
      return '<div class="row"><div class="row-head"><span class="row-title">Role ' + (i + 1) + "</span>" +
        rowTools("experience", i, arr.length) + "</div>" +
        '<div class="grid-2">' + fText("Role", "experience." + i + ".role") +
        fText("Company", "experience." + i + ".company") + "</div>" +
        '<div class="grid-2">' + fText("Dates", "experience." + i + ".dates") +
        fText("Location / tag", "experience." + i + ".tag") + "</div>" +
        fArea("Bullets", "experience." + i + ".bullets", 4, "One bullet per line.") + "</div>";
    }).join("");

    var edu = (doc.education || []).map(function (e, i, arr) {
      return '<div class="row"><div class="row-head"><span class="row-title">Item ' + (i + 1) + "</span>" +
        rowTools("education", i, arr.length) + "</div>" +
        fText("Title", "education." + i + ".title") +
        '<div class="grid-2">' + fText("Issuer / details", "education." + i + ".issuer") +
        fText("Date", "education." + i + ".date") + "</div>" +
        '<div class="grid-2" style="align-items:start">' +
        "<div>" + (e.image ? '<img class="thumb" style="max-width:220px" src="' + esc(previewSrc(e.image)) + '" alt="">' : '<div class="empty">No credential image</div>') + "</div>" +
        "<div>" + uploadZone("credential", 'data-i="' + i + '"', "Upload a credential image (optional)") +
        '<p class="help">Shown as a “View credential” link in the Experience section.</p></div></div></div>';
    }).join("");

    return '<div class="group"><header><h2>Experience</h2><span class="hint">' + (doc.experience || []).length + " roles</span></header>" +
        (jobs || '<div class="empty">No roles yet.</div>') +
        '<button type="button" class="btn" data-act="add" data-list="experience">+ Add role</button></div>' +
      '<div class="group"><header><h2>Education &amp; certifications</h2></header>' +
        (edu || '<div class="empty">Nothing yet.</div>') +
        '<button type="button" class="btn" data-act="add" data-list="education">+ Add item</button></div>';
  }

  /* ---------------- tab 6: contact & socials ---------------- */

  function viewContact() {
    var c = doc.contact || (doc.contact = {});
    var socials = (c.socials || []).map(function (s, i, arr) {
      return '<div class="row"><div class="row-head"><span class="row-title">' + esc(s.label || "Link") + "</span>" +
        rowTools("contact.socials", i, arr.length) + "</div>" +
        '<div class="grid-2">' + fText("Label", "contact.socials." + i + ".label") +
        fSelect("Icon", "contact.socials." + i + ".icon", ["linkedin", "github", "mail", "whatsapp", "x", "youtube", "globe", "link"]) + "</div>" +
        fText("URL", "contact.socials." + i + ".url", { placeholder: "https://…" }) + "</div>";
    }).join("");

    return '<div class="group"><header><h2>Contact section</h2></header>' +
        fText("Heading", "contact.heading") +
        fArea("Intro text", "contact.intro", 3) +
        '<div class="grid-2">' + fText("Email", "contact.email", { type: "text" }) +
        fText("Location / reply note", "contact.note") + "</div>" +
        fText("Footer copyright", "contact.footer") + "</div>" +
      '<div class="group"><header><h2>Social links</h2><span class="hint">also used in the hero</span></header>' +
        (socials || '<div class="empty">No social links.</div>') +
        '<button type="button" class="btn" data-act="add" data-list="contact.socials">+ Add social link</button>' +
        '<p class="help">The first four appear as icons under the hero; all of them appear as buttons in Contact.</p></div>';
  }

  /* ---------------- add-item templates ---------------- */

  function blankProject() {
    return {
      id: "project-" + Date.now(),
      title: "New project",
      category: (doc.categories && doc.categories[0]) || "General",
      date: String(new Date().getFullYear()),
      featured: false,
      summary: "",
      metrics: [],
      tech: [],
      problem: "",
      architecture: [],
      impact: "",
      github: "",
      demo: "",
      cover: "",
      diagram: "generic",
      images: []
    };
  }

  function blankFor(list) {
    if (list === "hero.ctas") return { label: "New button", target: "#contact", style: "ghost" };
    if (list === "branding.navLinks") return { label: "New link", href: "#contact" };
    if (list === "snapshot.kpis") return { label: "Label", value: "0", accent: "", sublabel: "What it means" };
    if (list === "snapshot.techStack") return { category: "Category", name: "Tool", note: "" };
    if (list === "snapshot.howIWork") return { title: "Lead phrase.", text: "The rest of the sentence." };
    if (list === "projects") return blankProject();
    if (list === "experience") return { role: "Role", company: "Company", dates: "2026 — Present", tag: "Location", bullets: [] };
    if (list === "education") return { title: "Certification", issuer: "Issuer", date: "2026", image: "" };
    if (list === "contact.socials") return { label: "New link", url: "https://", icon: "link" };
    if (/\.cards$/.test(list)) return { title: "New card", description: "", image: "", link: "" };
    return {};
  }

  /* ---------------- uploads ---------------- */

  function extOf(name) {
    var m = /\.([a-z0-9]+)$/i.exec(name || "");
    return m ? m[1].toLowerCase() : "png";
  }

  function queueUpload(path, file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        var dataUrl = String(reader.result);
        var base64 = dataUrl.split(",")[1] || "";
        uploads = uploads.filter(function (u) { return u.path !== path; });
        uploads.push({ path: path, base64: base64, preview: dataUrl, mime: file.type || "" });
        resolve(dataUrl);
      };
      reader.onerror = function () { reject(new Error("Could not read " + file.name)); };
      reader.readAsDataURL(file);
    });
  }

  function handleFiles(input) {
    var kind = input.getAttribute("data-upload");
    var files = Array.prototype.slice.call(input.files || []);
    if (!files.length) return;
    var i = parseInt(input.getAttribute("data-i"), 10);
    var ci = parseInt(input.getAttribute("data-ci"), 10);
    var jobs = [];

    files.forEach(function (file, n) {
      var ext = extOf(file.name);
      if (kind === "portrait") {
        jobs.push(queueUpload("assets/portrait-" + Date.now() + "." + ext, file).then(function () {
          doc.hero.portrait = uploads[uploads.length - 1].path;
        }));
      } else if (kind === "cv") {
        jobs.push(queueUpload("assets/Abdelrhman_Elhbak_CV_Final.pdf", file).then(function () {
          doc.branding.actionButton.path = "assets/Abdelrhman_Elhbak_CV_Final.pdf";
          doc.branding.actionButton.type = "file";
        }));
      } else if (kind === "credential") {
        jobs.push(queueUpload("assets/credentials/credential-" + Date.now() + "-" + n + "." + ext, file).then(function () {
          doc.education[i].image = uploads[uploads.length - 1].path;
        }));
      } else if (kind === "custom") {
        jobs.push(queueUpload("assets/custom/" + Date.now() + "-" + n + "." + ext, file).then(function () {
          doc.customSections[i].cards[ci].image = uploads[uploads.length - 1].path;
        }));
      } else if (kind === "project-images") {
        var p = doc.projects[i];
        var slug = p.id || slugify(p.title) || "project";
        var idx = (p.images || []).length + 1 + n;
        var path = "assets/projects/" + slug + "-" + idx + "." + ext;
        jobs.push(queueUpload(path, file).then(function () {
          p.images = p.images || [];
          p.images.push(path);
          if (!p.cover) p.cover = path;
        }));
      }
    });

    Promise.all(jobs)
      .then(function () {
        input.value = "";
        render();
        toast("Added — publish to make it live.", "ok");
      })
      .catch(function (err) { toast(err.message, "err"); });
  }

  /* ---------------- publishing ---------------- */

  function putFile(path, base64, message, retried) {
    return api(contentsPath(path), {
      method: "PUT",
      body: { message: message, content: base64, branch: cfg.branch }
    }).catch(function (err) {
      var needsSha = err.status === 422 || /sha/i.test(err.message || "");
      if (needsSha && !retried) {
        return api(contentsPath(path) + "?ref=" + encodeURIComponent(cfg.branch))
          .then(function (cur) {
            return api(contentsPath(path), {
              method: "PUT",
              body: { message: message, content: base64, branch: cfg.branch, sha: cur.sha }
            });
          });
      }
      throw err;
    });
  }

  function explain(err) {
    if (err.status === 401) return "GitHub rejected the token (401). It may be expired or revoked — log out and reconnect with a new one.";
    if (err.status === 403) return "The token is not allowed to write here (403). Give it Contents: Read and write on this repository.";
    if (err.status === 404) return "Not found (404). Check that the repository and branch still exist and the token can see them.";
    if (err.status === 409) return "Conflict (409): someone else changed data/site.json while you were editing. Reload to pick up their version, then reapply your edits.";
    if (err.status === 422) return "GitHub rejected the content (422): " + (err.message || "invalid payload") + ".";
    return err.message || "Unknown error.";
  }

  function publish() {
    if (busy) return;
    if (!doc) { toast("Nothing loaded yet.", "err"); return; }
    busy = true;
    var btn = $("#btn-publish");
    btn.disabled = true;
    var lines = [];

    function step(msg) { lines.push(msg); setStatus(lines.join("\n")); }

    step("Publishing…");

    var chain = Promise.resolve();

    uploads.slice().forEach(function (u) {
      chain = chain.then(function () {
        step("Uploading " + u.path + "…");
        return putFile(u.path, u.base64, "Upload " + u.path).then(function () {
          lines[lines.length - 1] = "Uploaded " + u.path;
        });
      });
    });

    chain
      .then(function () {
        step("Reading the current data/site.json…");
        return api(contentsPath("data/site.json") + "?ref=" + encodeURIComponent(cfg.branch));
      })
      .then(function (file) {
        sha = file.sha;
        step("Committing data/site.json…");
        var body = {
          message: "Update site content from /admin.html",
          content: b64encodeUtf8(JSON.stringify(doc, null, 2)),
          branch: cfg.branch,
          sha: sha
        };
        return api(contentsPath("data/site.json"), { method: "PUT", body: body }).catch(function (err) {
          if (err.status === 409 || err.status === 422) {
            step("Someone else changed the file — refetching and retrying once…");
            return api(contentsPath("data/site.json") + "?ref=" + encodeURIComponent(cfg.branch)).then(function (fresh) {
              body.sha = fresh.sha;
              return api(contentsPath("data/site.json"), { method: "PUT", body: body });
            });
          }
          throw err;
        });
      })
      .then(function (res) {
        sha = res && res.content ? res.content.sha : sha;
        publishedJson = currentJson();
        uploads = [];
        try { localStorage.removeItem(LS.draft); } catch (e) {}
        markDirty();
        lines.push("");
        lines.push("Published! Live on GitHub Pages in ~30–60 seconds.");
        lines.push("https://" + cfg.owner + ".github.io/");
        setStatus(lines.join("\n"), "ok");
        toast("Published — the site updates in under a minute.", "ok");
      })
      .catch(function (err) {
        lines.push("");
        lines.push("Publish failed: " + explain(err));
        setStatus(lines.join("\n"), "err");
        toast("Publish failed — see the message above.", "err");
      })
      .then(function () {
        busy = false;
        btn.disabled = false;
      });
  }

  /* ---------------- events ---------------- */

  document.addEventListener("input", function (e) {
    var el = e.target;
    if (!el || !el.dataset || !el.dataset.path || !doc) return;
    if (el.dataset.path.indexOf("categories.__target") === 0) return;
    var val;
    if (el.type === "checkbox") val = el.checked;
    else if (el.dataset.array === "1") {
      val = el.value.split("\n").map(function (s) { return s.trim(); }).filter(Boolean);
    } else val = el.value;
    setPath(doc, el.dataset.path, val);
    markDirty();
  });

  document.addEventListener("change", function (e) {
    var el = e.target;
    if (el && el.getAttribute && el.getAttribute("data-upload")) { handleFiles(el); return; }
    if (el && el.dataset && el.dataset.path && el.type === "checkbox") {
      setPath(doc, el.dataset.path, el.checked);
      markDirty();
      if (el.dataset.path.indexOf("visible") !== -1) render();
    }
  });

  document.addEventListener("click", function (e) {
    var drop = e.target.closest ? e.target.closest("[data-drop]") : null;
    if (drop) {
      var inp = drop.querySelector("input[type=file]");
      if (inp && e.target !== inp) { inp.click(); return; }
    }

    var tabBtn = e.target.closest ? e.target.closest("[data-tab]") : null;
    if (tabBtn) {
      tab = tabBtn.getAttribute("data-tab");
      editingProject = null;
      reassign = null;
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    var btn = e.target.closest ? e.target.closest("[data-act]") : null;
    if (!btn || !doc) return;
    var act = btn.getAttribute("data-act");
    var list = btn.getAttribute("data-list");
    var i = parseInt(btn.getAttribute("data-i"), 10);

    if (act === "up" || act === "down") { moveItem(list, i, act === "up" ? -1 : 1); render(); return; }
    if (act === "del") {
      var arr = getPath(doc, list);
      if (arr && confirm("Delete this item?")) { arr.splice(i, 1); render(); }
      return;
    }
    if (act === "add") {
      var target = getPath(doc, list);
      if (!Array.isArray(target)) { setPath(doc, list, []); target = getPath(doc, list); }
      target.push(blankFor(list));
      render();
      return;
    }
    if (act === "add-custom-section") {
      doc.customSections = doc.customSections || [];
      doc.customSections.push({ title: "New section", number: "", subtitle: "", cards: [] });
      render();
      return;
    }
    if (act === "add-category") {
      var inp2 = $("#new-cat");
      var name = inp2 ? inp2.value.trim() : "";
      if (!name) { toast("Type a category name first.", "err"); return; }
      if (doc.categories.indexOf(name) !== -1) { toast("That category already exists.", "err"); return; }
      doc.categories.push(name);
      render();
      toast("Category added.", "ok");
      return;
    }
    if (act === "del-category") {
      var cat = doc.categories[i];
      var used = projectUsage(cat);
      if (used > 0) { reassign = { index: i }; render(); return; }
      if (confirm("Delete the category “" + cat + "”?")) { doc.categories.splice(i, 1); render(); }
      return;
    }
    if (act === "confirm-del-category") {
      var from = doc.categories[reassign.index];
      var sel = document.querySelector('[data-path="categories.__target"]');
      var to = sel ? sel.value : null;
      if (!to) { toast("Pick a category to move the projects to.", "err"); return; }
      doc.projects.forEach(function (p) { if (p.category === from) p.category = to; });
      doc.categories.splice(reassign.index, 1);
      reassign = null;
      render();
      toast("Projects moved and category deleted.", "ok");
      return;
    }
    if (act === "cancel-del-category") { reassign = null; render(); return; }
    if (act === "new-project") {
      doc.projects.push(blankProject());
      editingProject = doc.projects.length - 1;
      render();
      return;
    }
    if (act === "edit-project") { editingProject = i; render(); window.scrollTo({ top: 0 }); return; }
    if (act === "back-to-projects") { editingProject = null; render(); return; }
    if (act === "dup-project") {
      var copy = JSON.parse(JSON.stringify(doc.projects[i]));
      copy.title = (copy.title || "Project") + " (copy)";
      copy.id = (copy.id || "project") + "-copy-" + Date.now();
      copy.featured = false;
      doc.projects.splice(i + 1, 0, copy);
      render();
      return;
    }
    if (act === "toggle-featured") {
      doc.projects[i].featured = btn.checked;
      markDirty();
      return;
    }
    if (act === "inline-add-category") {
      var inp3 = $("#inline-cat");
      var nm = inp3 ? inp3.value.trim() : "";
      if (!nm) return;
      if (doc.categories.indexOf(nm) === -1) doc.categories.push(nm);
      doc.projects[i].category = nm;
      render();
      toast("Category added and selected.", "ok");
      return;
    }
    if (act === "rm-image") {
      var gi = parseInt(btn.getAttribute("data-gi"), 10);
      var proj = doc.projects[i];
      var removed = proj.images.splice(gi, 1)[0];
      if (proj.cover === removed) proj.cover = proj.images[0] || "";
      render();
      return;
    }
    if (act === "set-cover") {
      var gi2 = parseInt(btn.getAttribute("data-gi"), 10);
      doc.projects[i].cover = doc.projects[i].images[gi2];
      render();
      return;
    }
    if (act === "restore-draft") {
      try {
        var d = localStorage.getItem(LS.draft);
        if (d) { doc = JSON.parse(d); setStatus("Draft restored — review, then publish.", "warn"); render(); }
      } catch (err) { toast("Could not restore the draft.", "err"); }
      return;
    }
    if (act === "discard-draft") {
      try { localStorage.removeItem(LS.draft); } catch (e) {}
      setStatus("");
      return;
    }
  });

  document.addEventListener("dragover", function (e) {
    var zone = e.target.closest ? e.target.closest("[data-drop]") : null;
    if (!zone) return;
    e.preventDefault();
    zone.classList.add("is-over");
  });

  document.addEventListener("dragleave", function (e) {
    var zone = e.target.closest ? e.target.closest("[data-drop]") : null;
    if (zone) zone.classList.remove("is-over");
  });

  document.addEventListener("drop", function (e) {
    var zone = e.target.closest ? e.target.closest("[data-drop]") : null;
    if (!zone) return;
    e.preventDefault();
    zone.classList.remove("is-over");
    var input = zone.querySelector("input[type=file]");
    if (!input || !e.dataTransfer || !e.dataTransfer.files.length) return;
    input.files = e.dataTransfer.files;
    handleFiles(input);
  });

  window.addEventListener("beforeunload", function (e) {
    if (isDirty()) { e.preventDefault(); e.returnValue = ""; }
  });

  /* ---------------- boot ---------------- */

  function boot() {
    $("#auth-connect").addEventListener("click", connect);
    $("#auth-token").addEventListener("keydown", function (e) { if (e.key === "Enter") connect(); });

    $("#btn-publish").addEventListener("click", publish);
    $("#btn-logout").addEventListener("click", function () {
      if (isDirty() && !confirm("You have unsaved changes. Log out anyway?")) return;
      token = "";
      localStorage.removeItem(LS.token);
      localStorage.removeItem(LS.draft);
      uploads = [];
      doc = null;
      showAuth();
    });
    $("#btn-reload").addEventListener("click", function () {
      if (isDirty() && !confirm("Reload and lose unsaved changes?")) return;
      startApp();
    });
    $("#btn-view").addEventListener("click", function () {
      window.open("https://" + cfg.owner + ".github.io/", "_blank", "noopener");
    });

    try { cfg = JSON.parse(localStorage.getItem(LS.cfg) || "null") || cfg; } catch (e) {}
    token = localStorage.getItem(LS.token) || "";
    if (token) startApp();
    else showAuth();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
