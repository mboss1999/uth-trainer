// UTH EV engine. Cards are 0..51: rank = c >> 2 (0 = deuce .. 12 = ace), suit = c & 3.
// Bets are in units of the ante (ante = blind = 1).
var POP = new Uint8Array(8192), HI = new Int8Array(8192), STR = new Uint8Array(8192);
var TOP1 = new Uint16Array(8192), TOP2 = new Uint16Array(8192), TOP3 = new Uint16Array(8192), TOP5 = new Uint16Array(8192);
(function () {
  for (var m = 0; m < 8192; m++) {
    var p = 0, h = -1;
    for (var i = 0; i < 13; i++) if (m & (1 << i)) { p++; h = i; }
    POP[m] = p; HI[m] = h;
    var s = 0;
    for (var t = 12; t >= 4; t--) { var w = 31 << (t - 4); if ((m & w) === w) { s = t + 1; break; } }
    if (!s && (m & 0x100f) === 0x100f) s = 4; // wheel, 5-high
    STR[m] = s;
    var tops = [0, 0, 0, 0, 0, 0];
    for (var k = 5; k >= 1; k--) { // keep the k highest bits of m
      var cnt = 0, out = 0;
      for (var j = 12; j >= 0 && cnt < k; j--) if (m & (1 << j)) { out |= 1 << j; cnt++; }
      tops[k] = out;
    }
    TOP1[m] = tops[1]; TOP2[m] = tops[2]; TOP3[m] = tops[3]; TOP5[m] = tops[5];
  }
})();

var CAT = 67108864; // 2^26
function finish(one, two, three, four, s0, s1, s2, s3) {
  var fs = POP[s0] >= 5 ? s0 : POP[s1] >= 5 ? s1 : POP[s2] >= 5 ? s2 : POP[s3] >= 5 ? s3 : 0;
  if (fs) { var sf = STR[fs]; return sf ? 8 * CAT + sf : 5 * CAT + TOP5[fs]; }
  if (four) { var q = HI[four]; return 7 * CAT + ((1 << q) << 13) + TOP1[one & ~(1 << q)]; }
  if (three) {
    var t = HI[three], pr = two & ~(1 << t);
    if (pr) return 6 * CAT + ((1 << t) << 13) + (1 << HI[pr]);
  }
  var st = STR[one];
  if (st) return 4 * CAT + st;
  if (three) { var t2 = HI[three]; return 3 * CAT + ((1 << t2) << 13) + TOP2[one & ~(1 << t2)]; }
  if (two) {
    var p1 = HI[two], rest = two & ~(1 << p1);
    if (rest) { var pm = (1 << p1) | (1 << HI[rest]); return 2 * CAT + (pm << 13) + TOP1[one & ~pm]; }
    return CAT + ((1 << p1) << 13) + TOP3[one & ~(1 << p1)];
  }
  return TOP5[one];
}

function evalCards(cs) {
  var one = 0, two = 0, three = 0, four = 0, s = [0, 0, 0, 0];
  for (var i = 0; i < cs.length; i++) {
    var b = 1 << (cs[i] >> 2);
    four |= three & b; three |= two & b; two |= one & b; one |= b; s[cs[i] & 3] |= b;
  }
  return finish(one, two, three, four, s[0], s[1], s[2], s[3]);
}

function catOf(v) { return Math.floor(v / CAT); }
var CAT_NAMES = ['High card', 'Pair', 'Two pair', 'Three of a kind', 'Straight', 'Flush', 'Full house', 'Four of a kind', 'Straight flush'];
function blindPay(v) {
  var c = catOf(v);
  if (c === 8) return (v - 8 * CAT) === 13 ? 500 : 50;
  return c === 7 ? 10 : c === 6 ? 3 : c === 5 ? 1.5 : c === 4 ? 1 : 0;
}

// Dealer enumeration over every 2-card combo of rem[0..n) with a fixed 5-card board.
// Returns [Wq, Wn, Lq, Ln, T] counts from the player's point of view.
var OUT = new Float64Array(5);
function dealerCounts(board, pv, rem, n) {
  var one = 0, two = 0, three = 0, four = 0, s0 = 0, s1 = 0, s2 = 0, s3 = 0;
  for (var i = 0; i < 5; i++) {
    var c = board[i], b = 1 << (c >> 2);
    four |= three & b; three |= two & b; two |= one & b; one |= b;
    var su = c & 3; if (su === 0) s0 |= b; else if (su === 1) s1 |= b; else if (su === 2) s2 |= b; else s3 |= b;
  }
  var Wq = 0, Wn = 0, Lq = 0, Ln = 0, T = 0;
  for (i = 0; i < n - 1; i++) {
    var ci = rem[i], bi = 1 << (ci >> 2);
    var f1 = four | (three & bi), t1 = three | (two & bi), w1 = two | (one & bi), o1 = one | bi;
    var a0 = s0, a1 = s1, a2 = s2, a3 = s3, si = ci & 3;
    if (si === 0) a0 |= bi; else if (si === 1) a1 |= bi; else if (si === 2) a2 |= bi; else a3 |= bi;
    for (var j = i + 1; j < n; j++) {
      var cj = rem[j], bj = 1 << (cj >> 2);
      var e0 = a0, e1 = a1, e2 = a2, e3 = a3, sj = cj & 3;
      if (sj === 0) e0 |= bj; else if (sj === 1) e1 |= bj; else if (sj === 2) e2 |= bj; else e3 |= bj;
      var dv = finish(o1 | bj, w1 | (o1 & bj), t1 | (w1 & bj), f1 | (t1 & bj), e0, e1, e2, e3);
      if (pv > dv) { if (dv >= CAT) Wq++; else Wn++; }
      else if (pv < dv) { if (dv >= CAT) Lq++; else Ln++; }
      else T++;
    }
  }
  OUT[0] = Wq; OUT[1] = Wn; OUT[2] = Lq; OUT[3] = Ln; OUT[4] = T;
  return OUT;
}

// EV of a completed board for play bet P is a + b*P; folding is -2.
function runoutAB(hole, board, rem, n) {
  var pv = evalCards([hole[0], hole[1], board[0], board[1], board[2], board[3], board[4]]);
  var B = blindPay(pv);
  var o = dealerCounts(board, pv, rem, n);
  var N = o[0] + o[1] + o[2] + o[3] + o[4];
  return {
    a: (o[0] * (1 + B) + o[1] * B - 2 * o[2] - o[3]) / N,
    b: (o[0] + o[1] - o[2] - o[3]) / N,
    pv: pv, win: (o[0] + o[1]) / N, lose: (o[2] + o[3]) / N, tie: o[4] / N, dnq: (o[1] + o[3]) / N
  };
}

function deckWithout(known) {
  var used = new Uint8Array(52), d = [];
  for (var i = 0; i < known.length; i++) used[known[i]] = 1;
  for (i = 0; i < 52; i++) if (!used[i]) d.push(i);
  return d;
}
function without(arr, cards) { return arr.filter(function (c) { return cards.indexOf(c) < 0; }); }

function analyzeRiver(hole, board, dead) {
  var rem = deckWithout(hole.concat(board, dead));
  var r = runoutAB(hole, board, rem, rem.length);
  return { street: 'river', exact: true, options: { bet: r.a + r.b, fold: -2 }, win: r.win, lose: r.lose, tie: r.tie, dnq: r.dnq, hand: CAT_NAMES[catOf(r.pv)] };
}

function analyzeFlop(hole, flop, dead) {
  var deck = deckWithout(hole.concat(flop, dead)), n = deck.length;
  var sum2 = 0, sumC = 0, cnt = 0, foldN = 0, win = 0, lose = 0, tie = 0;
  var rem = new Int32Array(n), board = [flop[0], flop[1], flop[2], 0, 0];
  for (var i = 0; i < n - 1; i++) for (var j = i + 1; j < n; j++) {
    board[3] = deck[i]; board[4] = deck[j];
    var m = 0; for (var k = 0; k < n; k++) if (k !== i && k !== j) rem[m++] = deck[k];
    var r = runoutAB(hole, board, rem, m);
    sum2 += r.a + 2 * r.b;
    var bet = r.a + r.b;
    if (bet >= -2) sumC += bet; else { sumC -= 2; foldN++; }
    win += r.win; lose += r.lose; tie += r.tie; cnt++;
  }
  return { street: 'flop', exact: true, options: { raise2: sum2 / cnt, check: sumC / cnt }, foldRate: foldN / cnt, win: win / cnt, lose: lose / cnt, tie: tie / cnt };
}

// Monte Carlo preflop. Samples flops, then R runouts per flop; dealer hands are enumerated exactly.
// The flop decision is cross-fitted (chosen on one half of the runouts, valued on the other) to avoid optimistic bias.
// pool[0..2] must hold the flop; pool[3..n) the rest of the live deck (shuffled in place).
var REM = new Int32Array(52), BOARD = [0, 0, 0, 0, 0];
function flopSample(hole, pool, n, R, rnd, acc) {
  BOARD[0] = pool[0]; BOARD[1] = pool[1]; BOARD[2] = pool[2];
  var A = [0, 0, 0], Bh = [0, 0, 0], s4 = 0, s3 = 0, half = R >> 1, k, x, t;
  for (var r = 0; r < R; r++) {
    for (k = 3; k < 5; k++) { x = k + Math.floor(rnd() * (n - k)); t = pool[k]; pool[k] = pool[x]; pool[x] = t; }
    BOARD[3] = pool[3]; BOARD[4] = pool[4];
    for (k = 5; k < n; k++) REM[k - 5] = pool[k];
    var o = runoutAB(hole, BOARD, REM, n - 5);
    var h = r < half ? A : Bh;
    h[0] += o.a + 2 * o.b; h[1] += Math.max(o.a + o.b, -2); h[2]++;
    s4 += o.a + 4 * o.b; s3 += o.a + 3 * o.b;
  }
  var r2A = A[0] / A[2], chA = A[1] / A[2], r2B = Bh[0] / Bh[2], chB = Bh[1] / Bh[2];
  // Cross-fitted value (slightly pessimistic) averaged with the plain max (slightly optimistic).
  var cross = 0.5 * ((r2A >= chA ? r2B : chB) + (r2B >= chB ? r2A : chA));
  var naive = Math.max((A[0] + Bh[0]) / R, (A[1] + Bh[1]) / R);
  var val = 0.5 * (cross + naive);
  var e4 = s4 / R, e3 = s3 / R, d = e4 - val;
  acc.F++; acc.s4 += e4; acc.s3 += e3; acc.sC += val; acc.sD += d; acc.sDD += d * d;
}
function newAcc() { return { F: 0, s4: 0, s3: 0, sC: 0, sD: 0, sDD: 0 }; }
function preflopSample(hole, dead, F, R, rnd) {
  rnd = rnd || Math.random;
  var pool = deckWithout(hole.concat(dead)), n = pool.length, acc = newAcc();
  for (var f = 0; f < F; f++) {
    for (var k = 0; k < 3; k++) { var x = k + Math.floor(rnd() * (n - k)); var t = pool[k]; pool[k] = pool[x]; pool[x] = t; }
    flopSample(hole, pool, n, R, rnd, acc);
  }
  return acc;
}
// Every flop with index in [from, to) of the lexicographic flop list.
function preflopEnum(hole, dead, R, from, to) {
  var deck = deckWithout(hole.concat(dead)), n = deck.length, acc = newAcc(), idx = 0;
  for (var a = 0; a < n - 2; a++) for (var b = a + 1; b < n - 1; b++) for (var c = b + 1; c < n; c++, idx++) {
    if (idx < from || idx >= to) continue;
    var pool = [deck[a], deck[b], deck[c]];
    for (var k = 0; k < n; k++) if (k !== a && k !== b && k !== c) pool.push(deck[k]);
    flopSample(hole, pool, n, R, Math.random, acc);
  }
  return acc;
}
function mergeAcc(list) {
  var m = { F: 0, s4: 0, s3: 0, sC: 0, sD: 0, sDD: 0 };
  list.forEach(function (a) { for (var k in m) m[k] += a[k]; });
  return m;
}
function summarizeAcc(a) {
  var md = a.sD / a.F, v = Math.max(0, a.sDD / a.F - md * md);
  return { street: 'preflop', exact: false, samples: a.F, options: { raise4: a.s4 / a.F, raise3: a.s3 / a.F, check: a.sC / a.F }, se: Math.sqrt(v / a.F) };
}

if (typeof self !== 'undefined' && typeof window === 'undefined') {
  self.onmessage = function (e) {
    var m = e.data, res;
    if (m.type === 'river') res = analyzeRiver(m.hole, m.board, m.dead);
    else if (m.type === 'flop') res = analyzeFlop(m.hole, m.board, m.dead);
    else if (m.type === 'preflop') res = preflopSample(m.hole, m.dead, m.F, m.R);
    else if (m.type === 'preflopEnum') res = preflopEnum(m.hole, m.dead, m.R, m.from, m.to);
    self.postMessage({ id: m.id, res: res });
  };
}
