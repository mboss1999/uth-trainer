// Preflop EVs with known (dead) cards, from the precomputed single-card removal table.
// EV(known set D) = EV(no cards known) + 49/(50-k) * sum over c in D of [EV(c known) - EV(no cards known)].
// The 49/(50-k) factor is what a model linear in the deck's composition gives when k cards are removed.
var MODEL_RANKS = '23456789TJQKA';
function handClass(h) {
  var a = h[0] >> 2, b = h[1] >> 2, hi = Math.max(a, b), lo = Math.min(a, b);
  return a === b ? MODEL_RANKS[hi] + MODEL_RANKS[lo] : MODEL_RANKS[hi] + MODEL_RANKS[lo] + ((h[0] & 3) === (h[1] & 3) ? 's' : 'o');
}
// Maps each actual suit to the suit it has in the table's representative hand (high card suit 0, low card suit 0 if suited, else 1).
function suitMap(h) {
  var hi = h[0], lo = h[1];
  if ((h[0] >> 2) < (h[1] >> 2)) { hi = h[1]; lo = h[0]; }
  var map = [-1, -1, -1, -1];
  map[hi & 3] = 0;
  if ((lo & 3) !== (hi & 3)) map[lo & 3] = 1;
  var nxt = map.indexOf(1) >= 0 ? 2 : 1;
  for (var s = 0; s < 4; s++) if (map[s] < 0) map[s] = nxt++;
  return map;
}
function preflopModel(hole, dead, BASE, REMOV, scale) {
  var name = handClass(hole), b = BASE[name], r = REMOV[name], m = suitMap(hole), k = dead.length;
  var s = scale === undefined ? 49 / (50 - k) : scale, d4 = 0, d3 = 0, dc = 0;
  for (var i = 0; i < k; i++) { var c = dead[i], rc = (c & ~3) | m[c & 3]; d4 += r.r4[rc]; d3 += r.r3[rc]; dc += r.ch[rc]; }
  return { raise4: b[0] + s * d4 / 1e4, raise3: b[1] + s * d3 / 1e4, check: b[2] + s * dc / 1e4 };
}
