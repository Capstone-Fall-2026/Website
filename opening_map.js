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
  const outline = { coast: { opacity: 0.4 }, borders: { opacity: 0.22 } };   // map lines, faint
  const lineWidth = 2, dotRadius = 3.5;
  const lineOpacity = outline.coast.opacity;   // the supplier lines are the same colour as the coastline behind them
  // Staggered: the lines set off one after another, spread over this share of the animation (0 = all at once).
  // Each one then takes the rest of the time to draw in, so the last one lands exactly as the animation ends.
  const stagger = 0.6;
  // The order they set off in: shuffled (the same way every time), so it doesn't go restaurant by restaurant
  const order = trails.map((_, i) => i);
  for (let i = order.length - 1, seed = 7; i > 0; i--) {
    seed = (seed * 9301 + 49297) % 233280;
    const j = Math.floor(seed / 233280 * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const startAt = [];
  order.forEach((t, k) => { startAt[t] = order.length > 1 ? stagger * k / (order.length - 1) : 0; });

  window.OpeningMap = function (svgElement) {
    const svg = d3.select(svgElement);
    let drawn = [], progress = 0;

    // Each line drawn as far as `progress`. The far end's dot grows in as its line sets off (not before), and
    // the Providence end's grows in as the line arrives.
    const clamp01 = (t) => Math.max(0, Math.min(1, t));
    function show(p) {
      if (p !== undefined) progress = p;
      drawn.forEach(({ path, len, from, to }, i) => {
        const p = clamp01((progress - startAt[i]) / (1 - stagger));   // this line's own progress, 0 to 1
        path.attr('stroke-dashoffset', len * (1 - p)).style('opacity', p > 0 ? 1 : 0);
        if (from) from.attr('r', dotRadius * clamp01(p / 0.06));            // over the first bit of the line
        to.attr('r', dotRadius * clamp01((p - 0.94) / 0.06));               // over the last bit
      });
    }

    function draw() {
      const W = innerWidth, H = innerHeight;
      svg.selectAll('*').remove();
      svg.attr('viewBox', `0 0 ${W} ${H}`);
      // Rhode Island fills the right half of the screen, clear of the question in the bottom left
      const proj = d3.geoMercator().fitExtent([[W * 0.46, H * 0.05], [W * 0.95, H * 0.95]],
        { type: 'MultiPoint', coordinates: [[-71.9, 41.15], [-71.1, 42.02]] });
      const mapLines = (lines, style) => svg.append('path').attr('d', lines.map((l) => {
        let d = '';
        for (let i = 0; i < l.length; i += 2) { const p = proj([l[i], l[i + 1]]); d += `${d ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`; }
        return d;
      }).join('')).attr('fill', 'none').attr('stroke', ink).attr('stroke-opacity', style.opacity)
        .attr('stroke-width', 1.2).attr('stroke-linejoin', 'round');
      mapLines(NE_HIRES.borders, outline.borders);
      mapLines(NE_HIRES.coast, outline.coast);

      // Each trail: a straight line ending at its restaurant. One from off screen starts right at the edge of
      // the screen, the way it comes from, and draws in from there with the rest.
      const onScreen = (x, y) => x >= 0 && x <= W && y >= 0 && y <= H;
      const dot = (x, y) => svg.append('circle').attr('cx', x).attr('cy', y).attr('r', dotRadius).attr('fill', ink);
      drawn = trails.map((t) => {
        let [x0, y0] = proj(t.from);
        const [x1, y1] = proj(t.to);
        const away = !onScreen(x0, y0);
        if (away) {   // walk out from the restaurant towards it until the edge of the screen
          const dx = x0 - x1, dy = y0 - y1, l = Math.hypot(dx, dy);
          let r = 0; while (r < l && onScreen(x1 + dx / l * (r + 1), y1 + dy / l * (r + 1))) r += 1;
          x0 = x1 + dx / l * r; y0 = y1 + dy / l * r;
        }
        const path = svg.append('path').attr('d', `M${x0},${y0} L${x1},${y1}`)   // a straight line
          .attr('fill', 'none').attr('stroke', ink).attr('stroke-opacity', lineOpacity)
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
