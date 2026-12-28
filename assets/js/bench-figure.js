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
    var legendH = d.series.length * 22 + 10, left = 48, right = 46, top = legendH + 12, plotH = 170, bottom = 46;
    var H = top + plotH + bottom, yMin = 70, yMax = 100;
    clear(svg); svg.setAttribute("viewBox", "0 0 " + W + " " + H); svg.setAttribute("height", H);
    var px = function (i) { return left + (i / (d.stages.length - 1)) * (W - left - right); };
    var py = function (v) { return top + (1 - (v - yMin) / (yMax - yMin)) * plotH; };
    [70, 80, 90, 100].forEach(function (t) {
      node(svg, "line", { x1: left, x2: W - right, y1: py(t), y2: py(t), class: "bf-grid" });
      node(svg, "text", { x: left - 8, y: py(t) + 4, class: "bf-tick", "text-anchor": "end" }, t + "%");
    });
    d.stages.forEach(function (s, i) {
      var words = s.length > 12 ? [s.slice(0, s.indexOf(" ", 4)), s.slice(s.indexOf(" ", 4) + 1)] : [s];
      words.forEach(function (w, j) {
        node(svg, "text", { x: px(i), y: top + plotH + 22 + j * 16, class: "bf-sub", "text-anchor": i === 0 ? "start" : (i === d.stages.length - 1 ? "end" : "middle") }, w);
      });
    });
    var cls = ["bf-s1", "bf-s2"];
    d.series.forEach(function (s, k) {
      var ly = 14 + k * 22;
      marker(svg, k, 6, ly - 4, cls[k]);
      node(svg, "text", { x: 18, y: ly, class: "bf-label" }, s.label);
      var lbl = svg.lastChild, lw = lbl.getComputedTextLength ? lbl.getComputedTextLength() : s.label.length * 8;
      node(svg, "text", { x: 18 + lw + 8, y: ly, class: "bf-num bf-gain" }, s.gain);
      node(svg, "polyline", { points: s.values.map(function (v, i) { return px(i) + "," + py(v); }).join(" "), class: "bf-line " + cls[k] });
    });
    d.stages.forEach(function (_, i) {
      var vals = d.series.map(function (s) { return s.values[i]; });
      d.series.forEach(function (s, k) {
        var v = s.values[i], higher = v >= Math.max.apply(null, vals);
        marker(svg, k, px(i), py(v), cls[k]);
        var anchor = i === 0 ? "start" : (i === d.stages.length - 1 ? "end" : "middle");
        node(svg, "text", { x: px(i) + (i === 0 ? 8 : i === d.stages.length - 1 ? -8 : 0), y: py(v) + (higher ? -14 : 22), class: "bf-num bf-val", "text-anchor": anchor }, v.toFixed(1) + "%");
      });
    });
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
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawAll);
  drawAll();
})();
