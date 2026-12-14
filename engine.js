(function (root) {
'use strict';

// ---------------------------------------------------------------------------
// Pieces: positive = white, negative = black
// ---------------------------------------------------------------------------
const PAWN = 1, KNIGHT = 2, BISHOP = 3, ROOK = 4, QUEEN = 5, KING = 6, CAMEL = 7;
const LETTERS = 'pnbrqkc';
const FILES = 'abcdefghijkl';

const VARIANTS = {
  '8':  { n: 8,  back: 'rnbqkbnr',     kc: 4, rq: 0, rk: 7,  promo: [QUEEN, ROOK, BISHOP, KNIGHT] },
  '10': { n: 10, back: 'crnbqkbnrc',   kc: 5, rq: 1, rk: 8,  promo: [QUEEN, ROOK, BISHOP, KNIGHT, CAMEL] },
  '12': { n: 12, back: 'rncbnqknbcnr', kc: 6, rq: 0, rk: 11, promo: [QUEEN, ROOK, BISHOP, KNIGHT, CAMEL] }
};

const VAL = [0, 100, 300, 330, 500, 950, 0, 310];
const INF = 32000, MATE = 30000, MATE_BOUND = 29000;
const MAXPLY = 96;
const NAMES = {
  ru: { 2: 'К', 3: 'С', 4: 'Л', 5: 'Ф', 6: 'Кр', 7: 'В' },
  en: { 2: 'N', 3: 'B', 4: 'R', 5: 'Q', 6: 'K', 7: 'C' }
};

// ---------------------------------------------------------------------------
// Zobrist
// ---------------------------------------------------------------------------
let rs = 0x9e3779b9 >>> 0;
function rnd32() {
  rs ^= rs << 13; rs >>>= 0;
  rs ^= rs >>> 17;
  rs ^= rs << 5; rs >>>= 0;
  return rs | 0;
}
const ZP1 = new Int32Array(15 * 144), ZP2 = new Int32Array(15 * 144);
const ZC1 = new Int32Array(16), ZC2 = new Int32Array(16);
const ZE1 = new Int32Array(144), ZE2 = new Int32Array(144);
for (let i = 0; i < ZP1.length; i++) { ZP1[i] = rnd32(); ZP2[i] = rnd32(); }
for (let i = 0; i < 16; i++) { ZC1[i] = rnd32(); ZC2[i] = rnd32(); }
for (let i = 0; i < 144; i++) { ZE1[i] = rnd32(); ZE2[i] = rnd32(); }
const ZS1 = rnd32(), ZS2 = rnd32();

// ---------------------------------------------------------------------------
// Tables
// ---------------------------------------------------------------------------
const DIRS = [[-1, 0], [1, 0], [0, 1], [0, -1], [-1, 1], [-1, -1], [1, 1], [1, -1]];
const TABLES = {};
function tables(n) {
  if (TABLES[n]) return TABLES[n];
  const S = n * n;
  const rays = new Array(S * 8), knight = new Array(S), camel = new Array(S), king = new Array(S);
  const pawnFrom = [new Array(S), new Array(S)];
  const inb = (r, c) => r >= 0 && r < n && c >= 0 && c < n;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const s = r * n + c;
    for (let d = 0; d < 8; d++) {
      const a = [];
      let rr = r + DIRS[d][0], cc = c + DIRS[d][1];
      while (inb(rr, cc)) { a.push(rr * n + cc); rr += DIRS[d][0]; cc += DIRS[d][1]; }
      rays[s * 8 + d] = Int16Array.from(a);
    }
    const leap = (x, y) => {
      const a = [];
      for (const [p, q] of [[x, y], [y, x]]) for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const rr = r + p * sx, cc = c + q * sy;
        if (inb(rr, cc)) a.push(rr * n + cc);
      }
      return Int16Array.from(new Set(a));
    };
    knight[s] = leap(2, 1);
    camel[s] = leap(3, 1);
    const kg = [];
    for (const [dr, dc] of DIRS) if (inb(r + dr, c + dc)) kg.push((r + dr) * n + c + dc);
    king[s] = Int16Array.from(kg);
    // squares where a pawn of that colour would stand to attack s
    const wf = [], bf = [];
    for (const dc of [-1, 1]) {
      if (inb(r + 1, c + dc)) wf.push((r + 1) * n + c + dc);
      if (inb(r - 1, c + dc)) bf.push((r - 1) * n + c + dc);
    }
    pawnFrom[0][s] = Int16Array.from(wf);
    pawnFrom[1][s] = Int16Array.from(bf);
  }
  return (TABLES[n] = { rays, knight, camel, king, pawnFrom });
}

const sqName = (n, s) => FILES[s % n] + (n - ((s / n) | 0));

// ---------------------------------------------------------------------------
// Position
// ---------------------------------------------------------------------------
class Position {
  constructor(vk) {
    this.vk = String(vk);
    this.V = VARIANTS[this.vk];
    this.n = this.V.n;
    this.S = this.n * this.n;
    this.T = tables(this.n);
    this.b = new Int8Array(this.S);
    this.turn = 1; this.ep = -1; this.rights = 0;
    this.ksq = [0, 0]; this.hm = 0; this.ply = 0; this.h1 = 0; this.h2 = 0;
    const L = 4096;
    this.uM = new Int32Array(L); this.uCap = new Int8Array(L); this.uEp = new Int16Array(L);
    this.uR = new Uint8Array(L); this.uHm = new Int16Array(L);
    this.uH1 = new Int32Array(L); this.uH2 = new Int32Array(L);
    this.keys = new Int32Array(L);
    const n = this.n, V = this.V;
    this.mask = new Uint8Array(this.S).fill(15);
    this.mask[(n - 1) * n + V.kc] &= ~3; this.mask[(n - 1) * n + V.rk] &= ~1; this.mask[(n - 1) * n + V.rq] &= ~2;
    this.mask[V.kc] &= ~12; this.mask[V.rk] &= ~4; this.mask[V.rq] &= ~8;
    this.bufs = [];
    for (let i = 0; i < MAXPLY + 8; i++) this.bufs.push(new Int32Array(1024));
    this.hist = [];
    this.reset();
  }

  clearStacks() { this.ply = 0; this.hist = []; }

  reset() {
    const n = this.n, V = this.V, b = this.b;
    b.fill(0);
    for (let c = 0; c < n; c++) {
      const t = LETTERS.indexOf(V.back[c]) + 1;
      b[c] = -t; b[n + c] = -PAWN;
      b[(n - 2) * n + c] = PAWN; b[(n - 1) * n + c] = t;
    }
    this.turn = 1; this.ep = -1; this.rights = 15; this.hm = 0;
    this.clearStacks();
    this.finishSetup();
  }

  fen() {
    const n = this.n; let out = [];
    for (let r = 0; r < n; r++) {
      let row = '', e = 0;
      for (let c = 0; c < n; c++) {
        const p = this.b[r * n + c];
        if (!p) { e++; continue; }
        if (e) { row += e; e = 0; }
        const ch = LETTERS[Math.abs(p) - 1];
        row += p > 0 ? ch.toUpperCase() : ch;
      }
      if (e) row += e;
      out.push(row);
    }
    const rt = this.rights;
    const cs = ((rt & 1) ? 'K' : '') + ((rt & 2) ? 'Q' : '') + ((rt & 4) ? 'k' : '') + ((rt & 8) ? 'q' : '') || '-';
    const ep = this.ep >= 0 ? sqName(n, this.ep) : '-';
    return out.join('/') + ' ' + (this.turn === 1 ? 'w' : 'b') + ' ' + cs + ' ' + ep + ' ' + this.hm + ' 1';
  }

  finishSetup() {
    for (let s = 0; s < this.S; s++) {
      if (this.b[s] === KING) this.ksq[0] = s;
      else if (this.b[s] === -KING) this.ksq[1] = s;
    }
    this.computeHash();
    this.keys[0] = this.h1;
  }

  computeHash() {
    let h1 = 0, h2 = 0;
    for (let s = 0; s < this.S; s++) {
      const p = this.b[s];
      if (p !== 0) { h1 ^= ZP1[(p + 7) * 144 + s]; h2 ^= ZP2[(p + 7) * 144 + s]; }
    }
    if (this.turn === -1) { h1 ^= ZS1; h2 ^= ZS2; }
    h1 ^= ZC1[this.rights]; h2 ^= ZC2[this.rights];
    if (this.ep >= 0) { h1 ^= ZE1[this.ep]; h2 ^= ZE2[this.ep]; }
    this.h1 = h1; this.h2 = h2;
  }

  setFEN(fen) {
    const n = this.n, parts = fen.trim().split(/\s+/);
    this.b.fill(0);
    const rows = parts[0].split('/');
    for (let r = 0; r < n; r++) {
      let c = 0;
      const row = rows[r];
      for (let i = 0; i < row.length; i++) {
        const ch = row[i];
        if (ch >= '0' && ch <= '9') {
          let num = ch.charCodeAt(0) - 48;
          while (i + 1 < row.length && row[i + 1] >= '0' && row[i + 1] <= '9') { num = num * 10 + (row.charCodeAt(++i) - 48); }
          c += num;
        } else {
          const lower = ch.toLowerCase();
          const t = LETTERS.indexOf(lower) + 1;
          this.b[r * n + c] = ch === lower ? -t : t;
          c++;
        }
      }
    }
    this.turn = parts[1] === 'b' ? -1 : 1;
    let rt = 0;
    const cs = parts[2] || '-';
    if (cs.includes('K')) rt |= 1; if (cs.includes('Q')) rt |= 2;
    if (cs.includes('k')) rt |= 4; if (cs.includes('q')) rt |= 8;
    this.rights = rt;
    this.ep = -1;
    if (parts[3] && parts[3] !== '-') {
      const c = FILES.indexOf(parts[3][0]), rank = parseInt(parts[3].slice(1), 10);
      this.ep = (n - rank) * n + c;
    }
    this.hm = parts[4] ? parseInt(parts[4], 10) : 0;
    this.clearStacks();
    this.finishSetup();
  }

  // ---- attacks -----------------------------------------------------------
  isAtt(sq, by) {
    const b = this.b, T = this.T;
    let lst = T.pawnFrom[by === 1 ? 0 : 1][sq];
    for (let i = 0; i < lst.length; i++) if (b[lst[i]] === by * PAWN) return true;
    lst = T.knight[sq];
    for (let i = 0; i < lst.length; i++) if (b[lst[i]] === by * KNIGHT) return true;
    lst = T.camel[sq];
    for (let i = 0; i < lst.length; i++) if (b[lst[i]] === by * CAMEL) return true;
    lst = T.king[sq];
    for (let i = 0; i < lst.length; i++) if (b[lst[i]] === by * KING) return true;
    const rk = by * ROOK, bs = by * BISHOP, qn = by * QUEEN;
    for (let d = 0; d < 4; d++) {
      const ray = T.rays[sq * 8 + d];
      for (let i = 0; i < ray.length; i++) {
        const q = b[ray[i]];
        if (q !== 0) { if (q === rk || q === qn) return true; break; }
      }
    }
    for (let d = 4; d < 8; d++) {
      const ray = T.rays[sq * 8 + d];
      for (let i = 0; i < ray.length; i++) {
        const q = b[ray[i]];
        if (q !== 0) { if (q === bs || q === qn) return true; break; }
      }
    }
    return false;
  }

  inCheck() { return this.isAtt(this.ksq[this.turn === 1 ? 0 : 1], -this.turn); }
  movedKingAttacked() { return this.isAtt(this.ksq[this.turn === 1 ? 1 : 0], this.turn); }

  // ---- move generation ---------------------------------------------------
  gen(buf, capsOnly) {
    const b = this.b, n = this.n, us = this.turn, T = this.T, S = this.S, V = this.V;
    let k = 0;
    const dr = -us, startRow = us === 1 ? n - 2 : 1, promoRow = us === 1 ? 0 : n - 1;
    const promos = V.promo;
    for (let s = 0; s < S; s++) {
      const p = b[s] * us;
      if (p <= 0) continue;
      if (p === PAWN) {
        const r = (s / n) | 0, c = s - r * n, f = s + dr * n;
        if (b[f] === 0) {
          if (r + dr === promoRow) {
            for (let i = 0; i < promos.length; i++) {
              if (!capsOnly || promos[i] === QUEEN) buf[k++] = s | (f << 8) | (promos[i] << 16);
            }
          } else if (!capsOnly) {
            buf[k++] = s | (f << 8);
            if (r === startRow && b[f + dr * n] === 0) buf[k++] = s | ((f + dr * n) << 8) | (1 << 20);
          }
        }
        for (let dc = -1; dc <= 1; dc += 2) {
          const cc = c + dc;
          if (cc < 0 || cc >= n) continue;
          const t = f + dc, q = b[t];
          if (q * us < 0) {
            if (r + dr === promoRow) {
              for (let i = 0; i < promos.length; i++) buf[k++] = s | (t << 8) | (promos[i] << 16);
            } else buf[k++] = s | (t << 8);
          } else if (q === 0 && t === this.ep) {
            buf[k++] = s | (t << 8) | (2 << 20);
          }
        }
      } else if (p === KNIGHT || p === CAMEL || p === KING) {
        const lst = p === KNIGHT ? T.knight[s] : p === CAMEL ? T.camel[s] : T.king[s];
        for (let i = 0; i < lst.length; i++) {
          const t = lst[i], q = b[t];
          if (q === 0) { if (!capsOnly) buf[k++] = s | (t << 8); }
          else if (q * us < 0) buf[k++] = s | (t << 8);
        }
      } else {
        const d0 = p === BISHOP ? 4 : 0, d1 = p === ROOK ? 4 : 8;
        for (let d = d0; d < d1; d++) {
          const ray = T.rays[s * 8 + d];
          for (let i = 0; i < ray.length; i++) {
            const t = ray[i], q = b[t];
            if (q === 0) { if (!capsOnly) buf[k++] = s | (t << 8); }
            else { if (q * us < 0) buf[k++] = s | (t << 8); break; }
          }
        }
      }
    }
    if (!capsOnly) {
      const kbit = us === 1 ? 1 : 4, qbit = us === 1 ? 2 : 8;
      if (this.rights & (kbit | qbit)) {
        const hr = us === 1 ? n - 1 : 0, ks = hr * n + V.kc;
        if (b[ks] === us * KING && !this.isAtt(ks, -us)) {
          if ((this.rights & kbit) && b[hr * n + V.rk] === us * ROOK) {
            let ok = true;
            for (let c = V.kc + 1; c < V.rk; c++) if (b[hr * n + c] !== 0) { ok = false; break; }
            if (ok && !this.isAtt(hr * n + V.kc + 1, -us) && !this.isAtt(hr * n + V.kc + 2, -us))
              buf[k++] = ks | ((hr * n + V.kc + 2) << 8) | (3 << 20);
          }
          if ((this.rights & qbit) && b[hr * n + V.rq] === us * ROOK) {
            let ok = true;
            for (let c = V.rq + 1; c < V.kc; c++) if (b[hr * n + c] !== 0) { ok = false; break; }
            if (ok && !this.isAtt(hr * n + V.kc - 1, -us) && !this.isAtt(hr * n + V.kc - 2, -us))
              buf[k++] = ks | ((hr * n + V.kc - 2) << 8) | (4 << 20);
          }
        }
      }
    }
    return k;
  }

  // ---- make / unmake -----------------------------------------------------
  make(m) {
    const n = this.n, b = this.b, us = this.turn, ply = this.ply;
    const from = m & 255, to = (m >> 8) & 255, promo = (m >> 16) & 15, flag = (m >> 20) & 15;
    const piece = b[from];
    let cap = b[to];
    this.uM[ply] = m; this.uEp[ply] = this.ep; this.uR[ply] = this.rights; this.uHm[ply] = this.hm;
    this.uH1[ply] = this.h1; this.uH2[ply] = this.h2;
    let h1 = this.h1, h2 = this.h2;
    if (this.ep >= 0) { h1 ^= ZE1[this.ep]; h2 ^= ZE2[this.ep]; }
    h1 ^= ZC1[this.rights]; h2 ^= ZC2[this.rights];
    h1 ^= ZP1[(piece + 7) * 144 + from]; h2 ^= ZP2[(piece + 7) * 144 + from];
    b[from] = 0;
    if (flag === 2) {
      const capSq = ((from / n) | 0) * n + (to % n);
      cap = b[capSq]; b[capSq] = 0;
      h1 ^= ZP1[(cap + 7) * 144 + capSq]; h2 ^= ZP2[(cap + 7) * 144 + capSq];
    } else if (cap !== 0) {
      h1 ^= ZP1[(cap + 7) * 144 + to]; h2 ^= ZP2[(cap + 7) * 144 + to];
    }
    this.uCap[ply] = cap;
    const placed = promo ? promo * us : piece;
    b[to] = placed;
    h1 ^= ZP1[(placed + 7) * 144 + to]; h2 ^= ZP2[(placed + 7) * 144 + to];
    if (flag === 3 || flag === 4) {
      const hr = us === 1 ? n - 1 : 0, V = this.V;
      const rf = hr * n + (flag === 3 ? V.rk : V.rq), rt = hr * n + (flag === 3 ? V.kc + 1 : V.kc - 1);
      const rook = b[rf];
      b[rf] = 0; b[rt] = rook;
      h1 ^= ZP1[(rook + 7) * 144 + rf] ^ ZP1[(rook + 7) * 144 + rt];
      h2 ^= ZP2[(rook + 7) * 144 + rf] ^ ZP2[(rook + 7) * 144 + rt];
    }
    if (piece === KING || piece === -KING) this.ksq[us === 1 ? 0 : 1] = to;
    this.rights &= this.mask[from] & this.mask[to];
    this.ep = flag === 1 ? (from + to) >> 1 : -1;
    this.hm = (piece === PAWN || piece === -PAWN || cap !== 0) ? 0 : this.hm + 1;
    this.turn = -us;
    h1 ^= ZS1; h2 ^= ZS2;
    if (this.ep >= 0) { h1 ^= ZE1[this.ep]; h2 ^= ZE2[this.ep]; }
    h1 ^= ZC1[this.rights]; h2 ^= ZC2[this.rights];
    this.h1 = h1; this.h2 = h2;
    this.ply = ply + 1;
    this.keys[ply + 1] = h1;
  }

  unmake() {
    const n = this.n, b = this.b, ply = --this.ply;
    const m = this.uM[ply];
    const from = m & 255, to = (m >> 8) & 255, promo = (m >> 16) & 15, flag = (m >> 20) & 15;
    const us = -this.turn;
    this.turn = us;
    const moved = promo ? us * PAWN : b[to];
    b[from] = moved;
    const cap = this.uCap[ply];
    if (flag === 2) {
      b[to] = 0;
      b[((from / n) | 0) * n + (to % n)] = cap;
    } else b[to] = cap;
    if (flag === 3 || flag === 4) {
      const hr = us === 1 ? n - 1 : 0, V = this.V;
      const rf = hr * n + (flag === 3 ? V.rk : V.rq), rt = hr * n + (flag === 3 ? V.kc + 1 : V.kc - 1);
      b[rf] = b[rt]; b[rt] = 0;
    }
    if (moved === KING || moved === -KING) this.ksq[us === 1 ? 0 : 1] = from;
    this.ep = this.uEp[ply]; this.rights = this.uR[ply]; this.hm = this.uHm[ply];
    this.h1 = this.uH1[ply]; this.h2 = this.uH2[ply];
  }

  makeNull() {
    const ply = this.ply;
    this.uM[ply] = 0; this.uEp[ply] = this.ep; this.uR[ply] = this.rights; this.uHm[ply] = this.hm;
    this.uH1[ply] = this.h1; this.uH2[ply] = this.h2;
    if (this.ep >= 0) { this.h1 ^= ZE1[this.ep]; this.h2 ^= ZE2[this.ep]; }
    this.ep = -1; this.turn = -this.turn; this.h1 ^= ZS1; this.h2 ^= ZS2;
    this.hm++;
    this.ply = ply + 1;
    this.keys[ply + 1] = this.h1;
  }
  unmakeNull() {
    const ply = --this.ply;
    this.turn = -this.turn;
    this.ep = this.uEp[ply]; this.rights = this.uR[ply]; this.hm = this.uHm[ply];
    this.h1 = this.uH1[ply]; this.h2 = this.uH2[ply];
  }

  // ---- legal moves / game state -------------------------------------------
  legal() {
    const tmp = new Int32Array(1024), cnt = this.gen(tmp, false), out = [];
    for (let i = 0; i < cnt; i++) {
      this.make(tmp[i]);
      if (!this.movedKingAttacked()) out.push(tmp[i]);
      this.unmake();
    }
    return out;
  }

  perft(d) {
    if (d === 0) return 1;
    const buf = this.bufs[this.ply], cnt = this.gen(buf, false);
    let total = 0;
    for (let i = 0; i < cnt; i++) {
      this.make(buf[i]);
      if (!this.movedKingAttacked()) total += d === 1 ? 1 : this.perft(d - 1);
      this.unmake();
    }
    return total;
  }

  repCount() {
    const h = this.h1, lim = Math.max(0, this.ply - this.hm);
    let cnt = 0;
    for (let i = this.ply - 2; i >= lim; i -= 2) if (this.keys[i] === h) cnt++;
    return cnt;
  }

  insufficient() {
    let minors = 0;
    for (let s = 0; s < this.S; s++) {
      const t = Math.abs(this.b[s]);
      if (t === 0 || t === KING) continue;
      if (t === KNIGHT || t === BISHOP || t === CAMEL) { if (++minors > 1) return false; }
      else return false;
    }
    return true;
  }

  // result of the current position: null if the game goes on
  status() {
    const legal = this.legal();
    if (legal.length === 0) {
      return this.inCheck() ? { over: true, kind: 'mate', winner: -this.turn } : { over: true, kind: 'stalemate', winner: 0 };
    }
    if (this.insufficient()) return { over: true, kind: 'material', winner: 0 };
    if (this.hm >= 100) return { over: true, kind: 'fifty', winner: 0 };
    if (this.repCount() >= 2) return { over: true, kind: 'repetition', winner: 0 };
    return { over: false, check: this.inCheck(), legal };
  }

  play(m) { this.make(m); this.hist.push(m); }
  undo() { if (this.hist.length) { this.unmake(); this.hist.pop(); } }

  // ---- notation ------------------------------------------------------------
  coord(m) {
    const n = this.n;
    return sqName(n, m & 255) + sqName(n, (m >> 8) & 255) + (((m >> 16) & 15) ? LETTERS[((m >> 16) & 15) - 1] : '');
  }

  san(m, lang) {
    lang = lang || 'ru';
    const n = this.n, from = m & 255, to = (m >> 8) & 255, promo = (m >> 16) & 15, flag = (m >> 20) & 15;
    const piece = Math.abs(this.b[from]);
    const names = NAMES[lang];
    let s;
    if (flag === 3) s = '0-0';
    else if (flag === 4) s = '0-0-0';
    else {
      const capture = this.b[to] !== 0 || flag === 2;
      if (piece === PAWN) {
        s = (capture ? FILES[from % n] + 'x' : '') + sqName(n, to);
        if (promo) s += '=' + names[promo];
      } else {
        let dis = '';
        const others = this.legal().filter(x => x !== m && ((x >> 8) & 255) === to && Math.abs(this.b[x & 255]) === piece);
        if (others.length) {
          const sameFile = others.some(x => (x & 255) % n === from % n);
          const sameRank = others.some(x => ((x & 255) / n | 0) === ((from / n) | 0));
          dis = !sameFile ? FILES[from % n] : (!sameRank ? String(n - ((from / n) | 0)) : sqName(n, from));
        }
        s = names[piece] + dis + (capture ? 'x' : '') + sqName(n, to);
      }
    }
    this.make(m);
    const chk = this.inCheck();
    const any = this.legal().length > 0;
    this.unmake();
    return s + (chk ? (any ? '+' : '#') : '');
  }
}

// ---------------------------------------------------------------------------
// Search
// ---------------------------------------------------------------------------
const LMR = new Uint8Array(64 * 64);
for (let d = 1; d < 64; d++) for (let i = 1; i < 64; i++) LMR[d * 64 + i] = Math.max(0, Math.floor(0.6 + Math.log(d) * Math.log(i) / 2.2));

class Searcher {
  constructor(pos, opts) {
    opts = opts || {};
    this.pos = pos;
    const bits = opts.ttBits || 20;
    this.ttMask = (1 << bits) - 1;
    const size = 1 << bits;
    this.tH1 = new Int32Array(size); this.tH2 = new Int32Array(size);
    this.tS = new Int16Array(size); this.tD = new Int8Array(size);
    this.tF = new Uint8Array(size); this.tM = new Int32Array(size);
    this.histTab = new Int32Array(15 * 144);
    this.killers = new Int32Array(MAXPLY * 2 + 4);
    this.scores = [];
    for (let i = 0; i < MAXPLY + 8; i++) this.scores.push(new Float64Array(1024));
    this.fWc = new Int8Array(12); this.fBc = new Int8Array(12); this.fWm = new Int8Array(12); this.fBm = new Int8Array(12);
    this.val = VAL.slice();
    this.val[CAMEL] = opts.camelVal || 310;
    this.noise = 0; this.seed = 0;
    // opening non-pawn material, used as a game-phase reference
    const p0 = new Position(pos.vk);
    this.npm0 = this.npmOf(p0);
  }

  clear() { this.tH1.fill(0); this.tH2.fill(0); this.tD.fill(-1); this.histTab.fill(0); this.killers.fill(0); }

  npmOf(p) {
    let t = 0;
    for (let s = 0; s < p.S; s++) {
      const a = Math.abs(p.b[s]);
      if (a > PAWN && a !== KING) t += this.val[a];
    }
    return t;
  }

  evaluate() {
    const pos = this.pos, b = pos.b, n = pos.n, S = pos.S, val = this.val;
    const wC = this.fWc, bC = this.fBc, wMax = this.fWm, bMin = this.fBm;
    wC.fill(0); bC.fill(0); wMax.fill(-1); bMin.fill(99);
    let wk = -1, bk = -1;
    // pass 1: pawn structure per file, king squares
    for (let s = 0; s < S; s++) {
      const p = b[s];
      if (p === 0) continue;
      if (p === PAWN) { const r = (s / n) | 0, c = s - r * n; wC[c]++; if (r > wMax[c]) wMax[c] = r; }
      else if (p === -PAWN) { const r = (s / n) | 0, c = s - r * n; bC[c]++; if (r < bMin[c]) bMin[c] = r; }
      else if (p === KING) wk = s; else if (p === -KING) bk = s;
    }
    let score = 0, npm = 0, wb = 0, bb = 0;
    const wkr = wk >= 0 ? (wk / n) | 0 : 0, wkc = wk >= 0 ? wk - wkr * n : 0;
    const bkr = bk >= 0 ? (bk / n) | 0 : 0, bkc = bk >= 0 ? bk - bkr * n : 0;
    let tropW = 0, tropB = 0;   // pressure of white pieces on the black king / vice versa
    const R = pos.T.rays;
    for (let s = 0; s < S; s++) {
      const p = b[s];
      if (p === 0) continue;
      const t = p > 0 ? p : -p, side = p > 0 ? 1 : -1;
      if (t === KING) continue;
      const r = (s / n) | 0, c = s - r * n;
      const cent = Math.min(r, n - 1 - r, c, n - 1 - c);
      const own = side === 1 ? wC : bC, opp = side === 1 ? bC : wC;
      const ekr = side === 1 ? bkr : wkr, ekc = side === 1 ? bkc : wkc;
      const kd = Math.max(Math.abs(r - ekr), Math.abs(c - ekc));
      let v = val[t];
      switch (t) {
        case PAWN: {
          const adv = side === 1 ? n - 2 - r : r - 1;
          v += adv * 5 + Math.min(c, n - 1 - c, 3) * 2;
          // structure
          if (own[c] > 1) v -= 8;
          const iso = (c === 0 || own[c - 1] === 0) && (c === n - 1 || own[c + 1] === 0);
          if (iso) v -= 9;
          // passed pawn
          let passed;
          if (side === 1) passed = bMin[c] > r && (c === 0 || bMin[c - 1] > r) && (c === n - 1 || bMin[c + 1] > r);
          else passed = wMax[c] < r && (c === 0 || wMax[c - 1] < r) && (c === n - 1 || wMax[c + 1] < r);
          if (passed) v += adv * adv * 2 + 8;
          break;
        }
        case KNIGHT: {
          // four knights: strong centre, weak rim; defended outposts
          v += Math.min(cent, 5) * 9 - (cent === 0 ? 14 : 0);
          const fr = side === 1 ? r + 1 : r - 1;
          if (cent >= 2 && fr >= 0 && fr < n && ((c > 0 && b[fr * n + c - 1] === side) || (c < n - 1 && b[fr * n + c + 1] === side))) v += 9;
          npm += val[t];
          if (kd <= 5) { if (side === 1) tropW += 5 * (6 - kd); else tropB += 5 * (6 - kd); }
          break;
        }
        case BISHOP: {
          v += Math.min(cent, 4) * 3; npm += val[t]; if (side === 1) wb++; else bb++;
          let mob = 0;
          for (let d = 4; d < 8; d++) {
            const ray = R[s * 8 + d];
            for (let i = 0; i < ray.length; i++) { const q = b[ray[i]]; if (q === 0) mob++; else { if ((q > 0) !== (side > 0)) mob++; break; } }
          }
          v += (Math.min(mob, 16) - 6) * 3;
          if (kd <= 6) { if (side === 1) tropW += 4 * (7 - kd); else tropB += 4 * (7 - kd); }
          break;
        }
        case CAMEL: v += Math.min(cent, 5) * 4; npm += val[t]; if (kd <= 5) { if (side === 1) tropW += 4 * (6 - kd); else tropB += 4 * (6 - kd); } break;
        case ROOK: {
          npm += val[t];
          if (own[c] === 0) v += opp[c] === 0 ? 24 : 12;
          if ((side === 1 && r === 1) || (side === -1 && r === n - 2)) v += 14;
          let mob = 0;
          for (let d = 0; d < 4; d++) {
            const ray = R[s * 8 + d];
            for (let i = 0; i < ray.length; i++) { const q = b[ray[i]]; if (q === 0) mob++; else { if ((q > 0) !== (side > 0)) mob++; break; } }
          }
          v += (Math.min(mob, 18) - 8) * 2;
          // rook on a file leading to the enemy king
          if (own[c] === 0 && Math.abs(c - ekc) <= 1) { if (side === 1) tropW += 14; else tropB += 14; }
          break;
        }
        case QUEEN: v += Math.min(cent, 4) * 2; npm += val[t]; if (kd <= 6) { if (side === 1) tropW += 6 * (7 - kd); else tropB += 6 * (7 - kd); } break;
      }
      score += side * v;
    }
    if (wb >= 2) score += 25;
    if (bb >= 2) score -= 25;
    const phase = Math.min(1, npm / this.npm0);
    // king: shield, open files, pressure; endgame centralisation
    const kingTerm = (ks, side, kr, kc, trop) => {
      const home = side === 1 ? n - 1 : 0;
      const away = Math.abs(kr - home);
      const cent = Math.min(kr, n - 1 - kr, kc, n - 1 - kc);
      const own = side === 1 ? wC : bC, opp = side === 1 ? bC : wC;
      const ownP = side === 1 ? 1 : -1;
      let mg = -14 * away + (Math.abs(kc - pos.V.kc) >= 2 ? 10 : 0);
      for (let f = Math.max(0, kc - 1); f <= Math.min(n - 1, kc + 1); f++) {
        const fr1 = kr - side, fr2 = kr - 2 * side;
        let sh = 0;
        if (fr1 >= 0 && fr1 < n && b[fr1 * n + f] === ownP) sh = 12;
        else if (fr2 >= 0 && fr2 < n && b[fr2 * n + f] === ownP) sh = 6;
        mg += sh;
        if (own[f] === 0) mg -= opp[f] === 0 ? 18 : 10;
      }
      mg -= trop * 0.9;
      const eg = Math.min(cent, 4) * 8;
      return phase * mg + (1 - phase) * eg;
    };
    if (wk >= 0) score += kingTerm(wk, 1, wkr, wkc, tropB);
    if (bk >= 0) score -= kingTerm(bk, -1, bkr, bkc, tropW);
    if (this.noise) {
      const h = Math.imul(pos.h1 ^ this.seed, 0x45d9f3b);
      score += ((h >>> 8) % (2 * this.noise + 1)) - this.noise;
    }
    return (pos.turn === 1 ? score : -score) + 8;
  }

  hasPieces(us) {
    const b = this.pos.b, S = this.pos.S;
    for (let s = 0; s < S; s++) {
      const p = b[s] * us;
      if (p > PAWN && p !== KING) return true;
    }
    return false;
  }

  orderScore(m, ttMove, ply) {
    if (m === ttMove) return 1e8;
    const b = this.pos.b, from = m & 255, to = (m >> 8) & 255, promo = (m >> 16) & 15, flag = (m >> 20) & 15;
    const piece = b[from], victim = b[to];
    let s;
    if (flag === 2) s = 1e6 + 1000 - 1;
    else if (victim !== 0) s = 1e6 + this.val[Math.abs(victim)] * 10 - Math.abs(piece);
    else if (m === this.killers[ply * 2]) s = 9e5;
    else if (m === this.killers[ply * 2 + 1]) s = 8e5;
    else s = this.histTab[(piece + 7) * 144 + to];
    if (promo) s += 2e6 + this.val[promo];
    return s;
  }

  qsearch(alpha, beta, ply) {
    if ((++this.nodes & 2047) === 0 && this.depthDone >= 1 && Date.now() > this.deadline) this.stop = true;
    if (this.stop) return 0;
    const pos = this.pos;
    const stand = this.evaluate();
    if (stand >= beta) return beta;
    if (stand > alpha) alpha = stand;
    if (ply >= MAXPLY - 2) return alpha;
    const buf = pos.bufs[ply], sc = this.scores[ply], cnt = pos.gen(buf, true);
    for (let i = 0; i < cnt; i++) sc[i] = this.orderScore(buf[i], 0, ply);
    for (let i = 0; i < cnt; i++) {
      let bi = i, bs = sc[i];
      for (let j = i + 1; j < cnt; j++) if (sc[j] > bs) { bs = sc[j]; bi = j; }
      if (bi !== i) { const tm = buf[i]; buf[i] = buf[bi]; buf[bi] = tm; sc[bi] = sc[i]; sc[i] = bs; }
      const m = buf[i];
      const to = (m >> 8) & 255, promo = (m >> 16) & 15;
      const victim = Math.abs(pos.b[to]);
      if (!promo && stand + (victim ? this.val[victim] : 100) + 150 < alpha) continue;
      pos.make(m);
      if (pos.movedKingAttacked()) { pos.unmake(); continue; }
      const s = -this.qsearch(-beta, -alpha, ply + 1);
      pos.unmake();
      if (this.stop) return 0;
      if (s >= beta) return beta;
      if (s > alpha) alpha = s;
    }
    return alpha;
  }

  negamax(depth, alpha, beta, ply, nullOk) {
    if ((++this.nodes & 2047) === 0 && this.depthDone >= 1 && Date.now() > this.deadline) this.stop = true;
    if (this.stop) return 0;
    const pos = this.pos;
    if (ply > 0) {
      if (pos.hm >= 100) return 0;
      if (pos.repCount() >= 1) return 0;
    }
    const us = pos.turn;
    const inCheck = pos.isAtt(pos.ksq[us === 1 ? 0 : 1], -us);
    if (inCheck && ply < MAXPLY - 8) depth++;
    if (depth <= 0 || ply >= MAXPLY - 4) return this.qsearch(alpha, beta, ply);

    const alphaOrig = alpha;
    const idx = pos.h1 & this.ttMask;
    let ttMove = 0;
    if (this.tH1[idx] === pos.h1 && this.tH2[idx] === pos.h2 && this.tD[idx] >= 0) {
      ttMove = this.tM[idx];
      if (this.tD[idx] >= depth && ply > 0) {
        let s = this.tS[idx];
        if (s > MATE_BOUND) s -= ply; else if (s < -MATE_BOUND) s += ply;
        const fl = this.tF[idx];
        if (fl === 0) return s;
        if (fl === 1 && s > alpha) alpha = s;
        else if (fl === 2 && s < beta) beta = s;
        if (alpha >= beta) return s;
      }
    }

    const pvNode = beta - alpha > 1;
    let stat = 0;
    if (!inCheck && ply > 0 && !pvNode && Math.abs(beta) < MATE_BOUND) {
      stat = this.evaluate();
      // reverse futility: static eval far above beta at shallow depth
      if (depth <= 3 && stat - 120 * depth >= beta && this.hasPieces(us)) return stat - 120 * depth;
    }
    if (nullOk && !inCheck && depth >= 3 && ply > 0 && this.hasPieces(us)) {
      pos.makeNull();
      const R = 3 + (depth >= 7 ? 1 : 0);
      const s = -this.negamax(depth - R, -beta, -beta + 1, ply + 1, false);
      pos.unmakeNull();
      if (this.stop) return 0;
      if (s >= beta) return s >= MATE_BOUND ? beta : s;
    }

    const buf = pos.bufs[ply], sc = this.scores[ply], cnt = pos.gen(buf, false);
    for (let i = 0; i < cnt; i++) sc[i] = this.orderScore(buf[i], ttMove, ply);
    let best = -INF, bestMove = 0, legal = 0;
    for (let i = 0; i < cnt; i++) {
      let bi = i, bs = sc[i];
      for (let j = i + 1; j < cnt; j++) if (sc[j] > bs) { bs = sc[j]; bi = j; }
      if (bi !== i) { const tm = buf[i]; buf[i] = buf[bi]; buf[bi] = tm; sc[bi] = sc[i]; sc[i] = bs; }
      const m = buf[i];
      const promo = (m >> 16) & 15;
      if (ply === 0 && this.excl && this.excl.indexOf(m) >= 0) continue;
      const quiet = pos.b[(m >> 8) & 255] === 0 && !promo && ((m >> 20) & 15) !== 2;
      // futility / late-move pruning of quiet moves at shallow depth (never while a mate is in sight)
      if (quiet && legal > 0 && !inCheck && !pvNode && ply > 0 && depth <= 3 && best > -MATE_BOUND) {
        if (legal >= 6 + depth * depth * 2) continue;
        if (depth <= 2 && stat + 140 * depth + 60 <= alpha && stat !== 0) continue;
      }
      pos.make(m);
      if (pos.movedKingAttacked()) { pos.unmake(); continue; }
      legal++;
      const isCap = pos.uCap[pos.ply - 1] !== 0;
      let score;
      if (legal === 1) score = -this.negamax(depth - 1, -beta, -alpha, ply + 1, true);
      else {
        let red = 0;
        if (depth >= 3 && legal >= 4 && !inCheck && !isCap && !promo && !pos.isAtt(pos.ksq[us === 1 ? 1 : 0], us)) {
          red = LMR[Math.min(depth, 63) * 64 + Math.min(legal, 63)];
          if (pvNode && red > 0) red--;
          if (red > depth - 2) red = depth - 2;
          if (red < 0) red = 0;
        }
        score = -this.negamax(depth - 1 - red, -alpha - 1, -alpha, ply + 1, true);
        if (score > alpha && red > 0) score = -this.negamax(depth - 1, -alpha - 1, -alpha, ply + 1, true);
        if (score > alpha && score < beta) score = -this.negamax(depth - 1, -beta, -alpha, ply + 1, true);
      }
      pos.unmake();
      if (this.stop) return 0;
      if (score > best) {
        best = score; bestMove = m;
        if (ply === 0) { this.rootBest = m; this.rootScore = score; }
        if (score > alpha) {
          alpha = score;
          if (alpha >= beta) {
            if (!isCap && !promo) {
              if (this.killers[ply * 2] !== m) { this.killers[ply * 2 + 1] = this.killers[ply * 2]; this.killers[ply * 2] = m; }
              const hi = (pos.b[(m >> 8) & 255] + 7) * 144 + ((m >> 8) & 255);
              this.histTab[hi] = Math.min(this.histTab[hi] + depth * depth, 800000);
            }
            break;
          }
        }
      }
    }
    if (legal === 0) return inCheck ? -MATE + ply : 0;
    let store = best;
    if (store > MATE_BOUND) store += ply; else if (store < -MATE_BOUND) store -= ply;
    this.tH1[idx] = pos.h1; this.tH2[idx] = pos.h2; this.tS[idx] = store; this.tD[idx] = depth;
    this.tF[idx] = best <= alphaOrig ? 2 : (best >= beta ? 1 : 0);
    this.tM[idx] = bestMove;
    return best;
  }

  // opts: timeMs, maxDepth, noise, seed
  think(opts) {
    opts = opts || {};
    const pos = this.pos;
    const legal = pos.legal();
    if (!legal.length) return null;
    this.noise = opts.noise || 0; this.seed = opts.seed || 0;
    if (legal.length === 1 && !opts.full) return { move: legal[0], score: 0, depth: 0, nodes: 0 };
    this.deadline = Date.now() + (opts.timeMs || 1000);
    const maxDepth = opts.maxDepth || 64;
    this.stop = false; this.nodes = 0; this.depthDone = 0;
    let bestMove = legal[0], bestScore = 0, reached = 0;
    for (let d = 1; d <= maxDepth; d++) {
      this.rootBest = 0;
      const s = this.negamax(d, -INF, INF, 0, false);
      if (this.stop) {
        if (this.rootBest) { bestMove = this.rootBest; bestScore = this.rootScore; }
        break;
      }
      bestMove = this.rootBest || bestMove; bestScore = s; reached = d;
      this.depthDone = d;
      if (Math.abs(s) > MATE_BOUND && d >= 2) break;
      if (Date.now() > this.deadline) break;
    }
    return { move: bestMove, score: bestScore, depth: reached, nodes: this.nodes };
  }

  // k best root moves, each with score and principal variation (coords + san)
  multi(opts, k) {
    const out = [], excl = [], pos = this.pos;
    const total = pos.legal().length;
    const per = Object.assign({}, opts, { full: true, timeMs: Math.max(60, Math.floor((opts.timeMs || 1000) / Math.max(1, k))) });
    for (let i = 0; i < k && i < total; i++) {
      this.excl = excl.length ? excl.slice() : null;
      const r = this.think(per);
      this.excl = null;
      if (!r || !r.move) break;
      out.push({ move: r.move, score: r.score, depth: r.depth, pv: this.pvSan(r.move, 8) });
      excl.push(r.move);
    }
    this.excl = null;
    return out;
  }

  pvSan(first, maxLen) {
    const pos = this.pos, out = [], made = [];
    let m = first;
    for (let i = 0; i < (maxLen || 8) && m; i++) {
      if (!pos.legal().includes(m)) break;
      out.push([pos.san(m, 'en'), pos.san(m, 'ru'), pos.coord(m)]);
      pos.make(m); made.push(m);
      const idx = pos.h1 & this.ttMask;
      m = (this.tH1[idx] === pos.h1 && this.tH2[idx] === pos.h2 && this.tD[idx] >= 0) ? this.tM[idx] : 0;
    }
    for (let i = 0; i < made.length; i++) pos.unmake();
    return out;
  }

  // principal variation read from the transposition table
  pv(maxLen) {
    const pos = this.pos, out = [], made = [];
    for (let i = 0; i < (maxLen || 8); i++) {
      const idx = pos.h1 & this.ttMask;
      if (!(this.tH1[idx] === pos.h1 && this.tH2[idx] === pos.h2 && this.tD[idx] >= 0)) break;
      const m = this.tM[idx];
      if (!m || !pos.legal().includes(m)) break;
      out.push(pos.san(m, 'en'));
      pos.make(m); made.push(m);
    }
    for (let i = 0; i < made.length; i++) pos.unmake();
    return out;
  }
}

const api = { Position, Searcher, VARIANTS, VAL, PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING, CAMEL, LETTERS, FILES, MATE, MATE_BOUND, sqName };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else root.CamelEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
