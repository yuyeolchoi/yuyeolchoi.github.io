// Draws the two benchmark panels on the Projects page as inline SVG, at each
// panel's real width so the type stays the same size on a phone and a desktop.
// Colours and faces come from the site's CSS classes (bf-*), not from this file.
(function () {
  var dataEl = document.getElementById("bench-data");
  if (!dataEl) return;
  var data = JSON.parse(dataEl.textContent);
  var NS = "http://www.w3.org/2000/svg";

  function node(parent, tag, attrs, text) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    parent.appendChild(e);
    return e;
  }
  function clear(svg) {
    var keep = svg.querySelector("desc");
    while (svg.lastChild && svg.lastChild !== keep) svg.removeChild(svg.lastChild);
    if (keep && svg.firstChild !== keep) svg.insertBefore(keep, svg.firstChild);
  }

  function drawThroughput(svg) {
    var d = data.throughput, W = Math.max(280, svg.clientWidth || svg.parentNode.clientWidth);
    var valueW = 92, barW = W - valueW, rowH = 66, top = 6, axisH = 30;
    var H = top + d.rows.length * rowH + axisH;
    clear(svg); svg.setAttribute("viewBox", "0 0 " + W + " " + H); svg.setAttribute("height", H);
    var x = function (v) { return (v / d.axis_max) * barW; };
    var ticks = [0, 100, 200, 300].filter(function (t) { return t <= d.axis_max; });
    var plotBottom = top + d.rows.length * rowH;
    ticks.forEach(function (t) {
      node(svg, "line", { x1: x(t), x2: x(t), y1: top, y2: plotBottom, class: "bf-grid" });
      node(svg, "text", { x: x(t), y: plotBottom + 20, class: "bf-tick", "text-anchor": t === 0 ? "start" : "middle" }, String(t));
    });
    d.rows.forEach(function (r, i) {
      var y = top + i * rowH;
      node(svg, "text", { x: 0, y: y + 15, class: "bf-label" }, r.label);
      node(svg, "text", { x: 0, y: y + 33, class: "bf-sub" }, r.context + " context · TTFT " + r.ttft);
      node(svg, "rect", { x: 0, y: y + 42, width: barW, height: 10, class: "bf-track" });
      node(svg, "rect", { x: 0, y: y + 42, width: x(r.min), height: 10, class: "bf-base" });
      node(svg, "rect", { x: x(r.min), y: y + 42, width: Math.max(2, x(r.max) - x(r.min)), height: 10, class: "bf-range" });
      node(svg, "text", { x: W, y: y + 52, class: "bf-num", "text-anchor": "end" }, r.min + "–" + r.max);
    });
  }

  function drawAccuracy(svg) {
    var d = data.accuracy, W = Math.max(280, svg.clientWidth || svg.parentNode.clientWidth);
    var left = 30, valueW = 52, plotR = W - valueW, top = 4, blockGap = 14, axisH = 30, bands = [];
    var x = function (v) { return left + (v / 100) * (plotR - left); };
    clear(svg);
    var grid = node(svg, "g", {}), body = node(svg, "g", {}), over = node(svg, "g", {});
    var y = top;
    d.series.forEach(function (s) {
      var name = node(body, "text", { x: 0, y: y + 15, class: "bf-label" }, s.label);
      var nx = 0 + (name.getComputedTextLength ? name.getComputedTextLength() : s.label.length * 8) + 8;
      var gain = node(body, "text", { x: nx, y: y + 15, class: "bf-num bf-gain" }, s.gain);
      var gx = nx + (gain.getComputedTextLength ? gain.getComputedTextLength() : 64) + 8;
      var pText = node(body, "text", { x: gx, y: y + 15, class: "bf-sub" }, s.p);
      var pw = pText.getComputedTextLength ? pText.getComputedTextLength() : 96;
      var line = y + 33;
      if (gx + pw > W) { pText.setAttribute("x", 0); pText.setAttribute("y", line); line += 18; }
      s.breakdown.forEach(function (b) { node(body, "text", { x: 0, y: line, class: "bf-sub" }, b); line += 18; });
      bands.push([line - 8, line + 4 + 20 + 9]);
      [["off", "Off"], ["on", "On"]].forEach(function (r, i) {
        var v = s["rag_" + r[0]], cy = line + 4 + i * 20;
        node(body, "text", { x: 0, y: cy + 4, class: "bf-sub" }, r[1]);
        node(body, "rect", { x: x(0), y: cy - 7, width: x(v.pct) - x(0), height: 14, class: "bf-bar bf-bar-" + r[0] });
        node(body, "line", { x1: x(v.lo), x2: x(v.hi), y1: cy, y2: cy, class: "bf-ci" });
        node(body, "line", { x1: x(v.lo), x2: x(v.lo), y1: cy - 4, y2: cy + 4, class: "bf-ci" });
        node(body, "line", { x1: x(v.hi), x2: x(v.hi), y1: cy - 4, y2: cy + 4, class: "bf-ci" });
        node(body, "text", { x: W, y: cy + 4, class: "bf-num" + (r[0] === "on" ? " bf-gain" : ""), "text-anchor": "end" }, v.pct.toFixed(1) + "%");
      });
      y = line + 4 + 20 + 11 + blockGap;
    });
    var plotBottom = y - blockGap;
    bands.forEach(function (b) {
      [0, 50, 75, 100].forEach(function (t) { node(grid, "line", { x1: x(t), x2: x(t), y1: b[0], y2: b[1], class: "bf-grid" }); });
      node(over, "line", { x1: x(d.chance), x2: x(d.chance), y1: b[0], y2: b[1], class: "bf-chance" });
    });
    node(grid, "line", { x1: left, x2: plotR, y1: plotBottom, y2: plotBottom, class: "bf-grid" });
    [0, 50, 75, 100].forEach(function (t) {
      node(grid, "text", { x: x(t), y: plotBottom + 18, class: "bf-tick", "text-anchor": t === 0 ? "start" : "middle" }, t + "%");
    });
    node(grid, "text", { x: x(d.chance), y: plotBottom + 18, class: "bf-sub bf-chance-label", "text-anchor": "middle" }, "Chance (" + d.chance + "%)");
    var H = plotBottom + axisH;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H); svg.setAttribute("height", H);
  }

  function marker(svg, k, x, y, c) {
    if (k === 0) node(svg, "circle", { cx: x, cy: y, r: 4.5, class: "bf-dot " + c });
    else node(svg, "rect", { x: x - 4, y: y - 4, width: 8, height: 8, class: "bf-dot " + c });
  }

  var charts = { throughput: drawThroughput, accuracy: drawAccuracy };
  var svgs = Array.prototype.slice.call(document.querySelectorAll(".bench-svg"));
  function drawAll() { svgs.forEach(function (svg) { charts[svg.getAttribute("data-chart")](svg); }); }
  var widths = new WeakMap();
  var benchObserver = new ResizeObserver(function (entries) {
    entries.forEach(function (e) {
      var w = Math.round(e.contentRect.width);
      if (widths.get(e.target) === w) return;
      widths.set(e.target, w); charts[e.target.getAttribute("data-chart")](e.target);
    });
  });
  svgs.forEach(function (svg) { benchObserver.observe(svg); });
  // A closed <details> gives the charts no width; draw them again when it opens.
  document.querySelectorAll("details.project-collapse").forEach(function (d) {
    d.addEventListener("toggle", function () { if (d.open) drawAll(); });
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawAll);
  drawAll();
})();
