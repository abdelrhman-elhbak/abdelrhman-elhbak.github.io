/* Dark-mode architecture diagrams for the portfolio cards.
   Each entry returns an inline SVG string (16:9, viewBox 800x450).
   Shared by index.html (card previews) and admin.html (live card preview). */
(function () {
  var C = {
    bg: "#0b1a2f",
    grid: "#14294a",
    node: "#112240",
    nodeAlt: "#0e1f3a",
    stroke: "#24456f",
    accent: "#64ffda",
    text: "#e6f1ff",
    mid: "#ccd6f6",
    dim: "#8892b0",
    dimmer: "#6b7f9e"
  };

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function node(x, y, w, h, title, sub, opts) {
    opts = opts || {};
    var accent = !!opts.accent;
    var stroke = accent ? C.accent : C.stroke;
    var out = "";
    out += '<g>';
    out += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="10" fill="' +
      (opts.alt ? C.nodeAlt : C.node) + '" stroke="' + stroke + '" stroke-opacity="' + (accent ? "0.55" : "1") + '"/>';
    if (accent) {
      out += '<rect x="' + x + '" y="' + y + '" width="4" height="' + h + '" rx="2" fill="' + C.accent + '" opacity="0.75"/>';
    }
    var cx = x + w / 2;
    if (sub) {
      out += '<text x="' + cx + '" y="' + (y + h / 2 - 6) + '" text-anchor="middle" fill="' + C.text +
        '" font-size="17" font-weight="600" font-family="Inter, system-ui, sans-serif">' + esc(title) + '</text>';
      out += '<text x="' + cx + '" y="' + (y + h / 2 + 16) + '" text-anchor="middle" fill="' + C.dim +
        '" font-size="12.5" font-family="JetBrains Mono, ui-monospace, monospace">' + esc(sub) + '</text>';
    } else {
      out += '<text x="' + cx + '" y="' + (y + h / 2 + 6) + '" text-anchor="middle" fill="' + C.text +
        '" font-size="17" font-weight="600" font-family="Inter, system-ui, sans-serif">' + esc(title) + '</text>';
    }
    out += '</g>';
    return out;
  }

  function arrow(x1, y1, x2, y2, opts) {
    opts = opts || {};
    var dash = opts.dashed ? ' stroke-dasharray="6 6"' : "";
    var col = opts.accent ? C.accent : C.stroke;
    var op = opts.accent ? "0.85" : "1";
    var id = "ar" + Math.random().toString(36).slice(2, 8);
    var out = '<g><defs><marker id="' + id + '" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">' +
      '<path d="M 0 0 L 10 5 L 0 10 z" fill="' + col + '" fill-opacity="' + op + '"/></marker></defs>';
    out += '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + col +
      '" stroke-opacity="' + op + '" stroke-width="1.6"' + dash + ' marker-end="url(#' + id + ')"/></g>';
    return out;
  }

  function caption(x, y, text, color, size) {
    return '<text x="' + x + '" y="' + y + '" fill="' + (color || C.dimmer) + '" font-size="' + (size || 11.5) +
      '" font-family="JetBrains Mono, ui-monospace, monospace" letter-spacing="1.6">' + esc(text) + '</text>';
  }

  function frame(inner) {
    var grid = "";
    for (var i = 1; i < 8; i++) {
      grid += '<line x1="' + (i * 100) + '" y1="0" x2="' + (i * 100) + '" y2="450" stroke="' + C.grid + '" stroke-width="1"/>';
    }
    for (var j = 1; j < 5; j++) {
      grid += '<line x1="0" y1="' + (j * 90) + '" x2="800" y2="' + (j * 90) + '" stroke="' + C.grid + '" stroke-width="1"/>';
    }
    return '<svg viewBox="0 0 800 450" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" role="img" ' +
      'xmlns="http://www.w3.org/2000/svg" style="display:block">' +
      '<rect width="800" height="450" fill="' + C.bg + '"/>' + grid +
      '<g opacity="0.9">' + inner + '</g></svg>';
  }

  var DIAGRAMS = {
    /* SmartHire: intake → n8n orchestration → scoring → database → scheduling */
    smarthire: function () {
      var s = "";
      s += caption(34, 44, "RECRUITMENT PIPELINE");
      s += node(34, 78, 168, 84, "CV intake", "upload · multi-tenant", { accent: true });
      s += node(238, 78, 168, 84, "n8n", "16 workflows");
      s += node(442, 78, 168, 84, "Screening engine", "6 weighted criteria");
      s += node(646, 78, 120, 84, "Shortlist", "ranked");
      s += arrow(202, 120, 236, 120, { accent: true });
      s += arrow(406, 120, 440, 120);
      s += arrow(610, 120, 644, 120);
      s += node(646, 250, 120, 84, "PostgreSQL", "18 tables · RLS", { accent: true });
      s += arrow(706, 164, 706, 246);
      s += node(442, 250, 168, 84, "Ranking", "weighted score");
      s += node(238, 250, 168, 84, "Scheduling", "interviews");
      s += arrow(644, 292, 612, 292);
      s += arrow(440, 292, 408, 292);
      s += node(34, 250, 168, 84, "Offer + email", "automated");
      s += arrow(236, 292, 204, 292);
      s += '<rect x="34" y="372" width="732" height="46" rx="10" fill="' + C.nodeAlt + '" stroke="' + C.stroke + '" stroke-dasharray="5 6"/>';
      s += caption(54, 400, "SUPABASE AUTH · 15 MODULES · TENANT DATA ISOLATED AT THE DATABASE", C.dim, 11.5);
      return frame(s);
    },

    /* Zawag: split Access → Excel models → Power BI */
    zawag: function () {
      var s = "";
      s += caption(34, 44, "OPERATIONS & FINANCIAL TRACKING");
      s += node(34, 74, 190, 78, "MS Access", "backend database", { accent: true });
      s += node(34, 176, 190, 78, "VBA front end", "staff machines");
      s += node(34, 278, 190, 78, "3 Excel models", "automated");
      s += arrow(129, 152, 129, 174, { accent: true });
      s += arrow(129, 254, 129, 276);
      s += node(280, 74, 486, 282, "", "", { alt: true });
      s += caption(302, 104, "REPORTING LAYER");
      s += node(302, 122, 200, 92, "Power BI", "dashboards", { accent: true });
      s += arrow(224, 113, 298, 150, { accent: true });
      s += node(528, 122, 214, 92, "Executive KPIs", "variance · targets");
      var bars = [0.45, 0.7, 0.55, 0.85, 0.62, 0.92];
      var bx = 320, by = 316;
      s += '<line x1="' + (bx - 12) + '" y1="' + by + '" x2="' + (bx + 300) + '" y2="' + by + '" stroke="' + C.stroke + '"/>';
      for (var i = 0; i < bars.length; i++) {
        var h = Math.round(bars[i] * 52);
        s += '<rect x="' + (bx + i * 48) + '" y="' + (by - h) + '" width="26" height="' + h + '" rx="3" fill="' +
          (i === bars.length - 1 ? C.accent : "#2f5c8f") + '" fill-opacity="' + (i === bars.length - 1 ? "0.9" : "0.85") + '"/>';
      }
      s += caption(302, 340, "MONTHLY KPI TREND", C.dimmer, 10.5);
      s += node(280, 382, 486, 40, "", "");
      s += caption(302, 407, "7 EMPLOYEES · 5 DEPARTMENTS · 20+ PROJECTS · AUDIT-READY TRAIL", C.dim, 11);
      return frame(s);
    },

    /* SharePoint: three lists + company code */
    sharepoint: function () {
      var s = "";
      s += caption(34, 44, "PARTNERSHIP WORKFLOW");
      s += node(34, 84, 216, 128, "Intake forms", "new partnership", { accent: true });
      s += node(292, 84, 216, 128, "Active transactions", "live agreements");
      s += node(550, 84, 216, 128, "Dual evaluations", "two-sided scoring");
      s += arrow(252, 148, 290, 148, { accent: true });
      s += arrow(510, 148, 548, 148);
      s += '<rect x="34" y="248" width="732" height="76" rx="10" fill="' + C.nodeAlt + '" stroke="' + C.stroke + '"/>';
      s += '<text x="58" y="282" fill="' + C.text + '" font-size="16" font-weight="600" font-family="Inter, system-ui, sans-serif">Company code schema</text>';
      s += '<text x="58" y="304" fill="' + C.dim + '" font-size="12.5" font-family="JetBrains Mono, ui-monospace, monospace">001 / 002 — repeat partners kept separate from first-time ones</text>';
      s += '<rect x="586" y="264" width="46" height="30" rx="6" fill="' + C.node + '" stroke="' + C.accent + '" stroke-opacity="0.6"/>';
      s += '<text x="609" y="284" text-anchor="middle" fill="' + C.accent + '" font-size="13" font-family="JetBrains Mono, ui-monospace, monospace">001</text>';
      s += '<rect x="640" y="264" width="46" height="30" rx="6" fill="' + C.node + '" stroke="' + C.accent + '" stroke-opacity="0.6"/>';
      s += '<text x="663" y="284" text-anchor="middle" fill="' + C.accent + '" font-size="13" font-family="JetBrains Mono, ui-monospace, monospace">002</text>';
      s += arrow(142, 214, 142, 246);
      s += arrow(400, 214, 400, 246);
      s += arrow(658, 214, 658, 246);
      s += caption(34, 368, "ONE CONTROLLED PATH: INTAKE → TRANSACTION → EVALUATION", C.dimmer, 11);
      return frame(s);
    },

    /* Manufacturing: raw data → prep → model → dashboard */
    manufacturing: function () {
      var s = "";
      s += caption(34, 44, "ANALYTICAL REPORTING");
      s += '<rect x="596" y="24" width="172" height="34" rx="17" fill="' + C.accent + '" fill-opacity="0.12" stroke="' + C.accent + '" stroke-opacity="0.45"/>';
      s += '<text x="682" y="46" text-anchor="middle" fill="' + C.accent + '" font-size="12.5" font-family="JetBrains Mono, ui-monospace, monospace">1ST PLACE · DEPI</text>';
      s += node(34, 92, 172, 96, "Raw operations", "data");
      s += node(240, 92, 172, 96, "Preparation", "clean · validate", { accent: true });
      s += node(446, 92, 172, 96, "KPI model", "measures · targets");
      s += node(652, 92, 114, 96, "Dashboard", "review");
      s += arrow(206, 140, 238, 140);
      s += arrow(412, 140, 444, 140, { accent: true });
      s += arrow(618, 140, 650, 140);
      s += '<rect x="34" y="240" width="732" height="160" rx="10" fill="' + C.nodeAlt + '" stroke="' + C.stroke + '"/>';
      s += caption(56, 268, "OPERATIONAL KPI REVIEW", C.dimmer, 10.5);
      var pts = [0.35, 0.52, 0.44, 0.68, 0.6, 0.78, 0.72, 0.88];
      var x0 = 60, y0 = 372, w = 680, h = 84;
      var path = "";
      for (var i = 0; i < pts.length; i++) {
        var px = x0 + (w / (pts.length - 1)) * i;
        var py = y0 - pts[i] * h;
        path += (i === 0 ? "M" : "L") + px.toFixed(1) + " " + py.toFixed(1) + " ";
      }
      s += '<line x1="' + x0 + '" y1="' + y0 + '" x2="' + (x0 + w) + '" y2="' + y0 + '" stroke="' + C.stroke + '"/>';
      s += '<path d="' + path + '" fill="none" stroke="' + C.accent + '" stroke-width="2.4" stroke-opacity="0.9"/>';
      for (var k = 0; k < pts.length; k++) {
        var qx = x0 + (w / (pts.length - 1)) * k;
        var qy = y0 - pts[k] * h;
        s += '<circle cx="' + qx.toFixed(1) + '" cy="' + qy.toFixed(1) + '" r="3.2" fill="' + C.accent + '"/>';
      }
      return frame(s);
    },

    /* Fallback for any project without a cover image or a known diagram */
    generic: function () {
      var s = "";
      s += caption(34, 44, "SYSTEM ARCHITECTURE");
      s += node(34, 110, 168, 96, "Source", "input data", { accent: true });
      s += node(238, 110, 168, 96, "Process", "transform");
      s += node(442, 110, 168, 96, "Store", "model");
      s += node(646, 110, 120, 96, "Report", "output");
      s += arrow(202, 158, 236, 158, { accent: true });
      s += arrow(406, 158, 440, 158);
      s += arrow(610, 158, 644, 158);
      s += '<rect x="34" y="252" width="732" height="70" rx="10" fill="' + C.nodeAlt + '" stroke="' + C.stroke + '" stroke-dasharray="5 6"/>';
      s += caption(56, 294, "ADD A COVER IMAGE IN /ADMIN.HTML TO REPLACE THIS DIAGRAM", C.dim, 11.5);
      return frame(s);
    }
  };

  window.PORTFOLIO_DIAGRAMS = DIAGRAMS;

  window.portfolioDiagramFor = function (key) {
    var fn = DIAGRAMS[key];
    return (fn || DIAGRAMS.generic)();
  };
})();
