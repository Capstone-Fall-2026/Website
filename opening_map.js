// The opening map: Rhode Island, with every trail we can trace coming in to the restaurants in Providence.
// Plain black lines with a small dot at each end; trails from out of state start at the edge of the screen.
// No labels or plate list. Used by intro.html (under "Where does your food come from?") and opening_map.html.
//
//   const map = OpeningMap(svgElement);   draws it, sized to the window (call map.draw() again on resize)
//   map.show(p);                          lines drawn in as far as p: 0 = none yet, 1 = all the way in
//
// Needs d3 and data/ne_hires.js (the detailed coastline and state borders around Rhode Island) loaded first.

(function () {
  // ============ THE DATA ============
  // Every trail we can trace, copied from the restaurant maps: [from, to] as [longitude, latitude].
  // Only the last leg into each restaurant is drawn (that's what shows on screen around Rhode Island).
  // La Gran Parada isn't here yet: its map only has placeholder suppliers so far.
  // Every line ends at the same point, the centre of Providence (downtown, by Kennedy Plaza)
  const providence = [-71.4128, 41.8240];
  const angelos = providence, chanman = providence, fl = providence;
  const trails = [
    // Angelo's
    { from: [-71.5167, 41.6967], to: angelos },   // Quality Beef, West Warwick
    { from: [-71.4373, 41.7798], to: angelos },   // Restaurant Depot, Cranston
    { from: [-71.4331, 41.8279], to: angelos },   // Del Toro, Providence
    { from: [-71.4162, 41.7001], to: angelos },   // Quality Food Co, Warwick
    { from: [-70.8145, 41.9534], to: angelos },   // Sysco, Plympton MA
    { from: [-71.8023, 42.2626], to: angelos },   // Duva, Worcester MA
    { from: [-120.98, 37.62], to: angelos },      // Stanislaus Tomatoes, Modesto CA
    { from: [-71.4211970, 41.8577090], to: angelos }, // Graziano's, 787 Charles St, Providence, RI 02904
    // Chanman
    { from: [-71.4220, 41.8010], to: chanman },   // Sunny Market, Providence
    { from: [-71.5065, 41.8217], to: chanman },   // Rhode Island Beef & Veal, Johnston
    { from: [-71.4215, 41.8335], to: chanman },   // Warwick Poultry, Providence
    // Frank & Laurie's
    { from: [-71.1717, 41.5101], to: fl },        // Wishing Stone Farm, Little Compton
    { from: [-71.2747, 41.7893], to: fl },        // Moonrose Farm, Rehoboth MA
    { from: [-71.5410, 41.8439], to: fl },        // Foggy Notion Farm, Johnston
    { from: [-71.3600, 41.6200], to: fl },        // The Ellen Marie, Narragansett Bay
    { from: [-69.3756, 44.0953], to: fl },        // Maine Garum, Waldoboro ME
    { from: [-70.9358, 41.6594], to: fl },        // Chefs' Warehouse, New Bedford MA
    { from: [13.4858, 43.5709], to: fl },         // La Calcinara, Italy
  ];

  // ============ LOOK ============
  const ink = '#14191c';
  const blue = '#2626ee', page = '#fefbf3';   // the supplier lines and dots; the page colour inside the open dots
  const outline = { coast: { opacity: 0.4 }, borders: { opacity: 0.22 } };   // map lines, faint
  const lineWidth = 2, dotRadius = 4.5;   // the dots are open, the same as the ones the arrows start from on the other maps
  const lineOpacity = outline.coast.opacity;   // the supplier lines are as faint as the coastline behind them
  const dotColour = d3.interpolateRgb(page, blue)(lineOpacity);   // the dots look just as faint, but are solid, so the ones stacked on Providence don't add up
  const random = (seed) => () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  // Timing: the lines set off one after another in a shuffled order, with uneven pauses in between, and each is
  // drawn at its own pace. The last one lands exactly as the animation ends.
  const timing = (() => {
    const rnd = random(7), order = trails.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const times = [];
    let at = 0;
    order.forEach((t, k) => {
      if (k) at += 0.35 + 1.3 * rnd() + (k % 4 === 0 ? 0.9 : 0);   // a longer pause now and then
      times[t] = { start: at, length: 2.6 + 3.4 * rnd() };
    });
    const end = Math.max(...times.map((t) => t.start + t.length));
    return times.map((t) => ({ start: t.start / end, length: t.length / end }));
  })();

  window.OpeningMap = function (svgElement) {
    const svg = d3.select(svgElement);
    let drawn = [], progress = 0;

    // Each line drawn as far as `progress`. The far end's dot grows in as its line sets off (not before), and
    // the Providence end's grows in as the line arrives.
    const clamp01 = (t) => Math.max(0, Math.min(1, t));
    function show(p) {
      if (p !== undefined) progress = p;
      drawn.forEach(({ path, len, from, to }, i) => {
        const t = clamp01((progress - timing[i].start) / timing[i].length);
        const p = t * t * (3 - 2 * t);   // this line's own progress, 0 to 1: eases off and slows at the end, like a hand
        path.attr('stroke-dashoffset', len * (1 - p)).style('opacity', p > 0 ? 1 : 0);
        if (from) from.attr('r', dotRadius * clamp01(p / 0.06));            // over the first bit of the line
        to.attr('r', dotRadius * clamp01((p - 0.94) / 0.06));               // over the last bit
      });
    }

    function draw() {
      const W = innerWidth, H = innerHeight;
      svg.selectAll('*').remove();
      svg.attr('viewBox', `0 0 ${W} ${H}`);
      // Rhode Island fills the right half of the screen, clear of the question in the bottom left, a touch above the middle
      const proj = d3.geoMercator().fitExtent([[W * 0.46, H * 0.01], [W * 0.95, H * 0.91]],
        { type: 'MultiPoint', coordinates: [[-71.9, 41.15], [-71.1, 42.02]] });
      const mapLines = (lines, style) => svg.append('path').attr('d', lines.map((l) => {
        let d = '';
        for (let i = 0; i < l.length; i += 2) { const p = proj([l[i], l[i + 1]]); d += `${d ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`; }
        return d;
      }).join('')).attr('fill', 'none').attr('stroke', ink).attr('stroke-opacity', style.opacity)
        .attr('stroke-width', 1.2).attr('stroke-linejoin', 'round');
      mapLines(NE_HIRES.borders, outline.borders);
      mapLines(NE_HIRES.coast, outline.coast);

      // Each trail: a gently bowed line ending at its restaurant. One from off screen starts right at the edge of
      // the screen, the way it comes from, and draws in from there with the rest.
      const onScreen = (x, y) => x >= 0 && x <= W && y >= 0 && y <= H;
      const lines = svg.append('g'), dots = svg.append('g');   // the dots all sit on top of the lines, so no line runs through one
      const dot = (x, y) => dots.append('circle').attr('cx', x).attr('cy', y).attr('r', dotRadius)
        .attr('fill', page).attr('stroke', dotColour).attr('stroke-width', 2);
      drawn = trails.map((t, i) => {
        let [x0, y0] = proj(t.from);
        const [x1, y1] = proj(t.to);
        const away = !onScreen(x0, y0);
        if (away) {   // walk out from the restaurant towards it until the edge of the screen
          const dx = x0 - x1, dy = y0 - y1, l = Math.hypot(dx, dy);
          let r = 0; while (r < l && onScreen(x1 + dx / l * (r + 1), y1 + dy / l * (r + 1))) r += 1;
          x0 = x1 + dx / l * r; y0 = y1 + dy / l * r;
        }
        // Bowed gently to one side, each by its own amount (the same on every visit)
        const rnd = random(101 + i * 37), l = Math.hypot(x1 - x0, y1 - y0);
        const bow = (rnd() < 0.5 ? -1 : 1) * Math.min(60, l * (0.05 + 0.06 * rnd())), k = l ? 2 * bow / l : 0;
        const cx = (x0 + x1) / 2 - (y1 - y0) * k, cy = (y0 + y1) / 2 + (x1 - x0) * k;
        const path = lines.append('path').attr('d', `M${x0},${y0} Q${cx},${cy} ${x1},${y1}`)
          .attr('fill', 'none').attr('stroke', blue).attr('stroke-opacity', lineOpacity)
          .attr('stroke-width', lineWidth).attr('stroke-linecap', 'round');
        const total = path.node().getTotalLength();
        path.attr('stroke-dasharray', `${total} ${total}`);
        return { path, len: total, from: away ? null : dot(x0, y0), to: dot(x1, y1) };
      });
      show();   // drawn as far as the animation has got
    }

    draw();
    return { draw, show };
  };
})();
