// Finds Expert levels: many safe moves at every step, one that is right. It is the game's rules (engine.js) in C, because
// it has to try hundreds of boards per second. tools/make-expert.js runs it and checks every result with engine.js again.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <time.h>
typedef unsigned char u8; typedef unsigned int u32; typedef unsigned long long u64;
enum { P, R, N, B, Q, K }; // hero and piece types
static const char *LET = "PRNBQK"; static const int WORTH[] = {1, 5, 3, 4, 9, 99};
#define SQ(r, c) (((r) + 2) * 12 + (c) + 2)
#define ROW(q) ((q) / 12 - 2)
#define COL(q) ((q) % 12 - 2)
static const int DIR[8] = {-12, 1, 12, -1, -13, -11, 13, 11}; // orthogonal, then diagonal, in engine.js order
static int KN[8]; static const int CLOCK[8] = {-12, -11, 1, 13, 12, 11, -1, -13};
enum { GREEN, BLUE, PURPLE };
#define ME 8
#define MP 5
#define MS 9
#define MC 3
typedef struct { u8 at, form, have, pm, pick, won, e[ME], ps[MP], pl[MP], st[MS], ns, cg; } S; // 0 = gone
typedef struct { int h, w, exit, mate, stone, promo, hunt, ne, np, nl, nc; u8 et[ME], pk[MP], pt[MP], lt[2], lq[2], ct[MC], cq[MC]; u8 open[192]; S s0; } L;
static struct { int glass, nobait, still, noburn, nopush, nocage, nopromo, noform; } off; // jobs switched off
static int burnt, baited, checks_, multi;

static inline int solid(const L *l, const S *s, int q) {
  for (int i = 0; i < l->ne; i++) if (s->e[i] == q) return 1; for (int i = 0; i < s->ns; i++) if (s->st[i] == q) return 1;
  for (int i = 0; i < l->np; i++) if (s->ps[i] == q) return 1; for (int i = 0; i < l->nc; i++) if ((s->cg >> i & 1) && l->cq[i] == q) return 1;
  for (int i = 0; i < l->nl; i++) if (l->lq[i] == q) return 1; return 0;
}
static inline int stops(const L *l, const S *s, int q) { if (off.glass >= 0 && s->ps[off.glass] == q) return 0; return solid(l, s, q); }
static int sees(const L *l, const S *s, int t, int from, int q, int up, int me) {
  int r = ROW(q) - ROW(from), c = COL(q) - COL(from), ar = abs(r), ac = abs(c); if (!r && !c) return 0;
  if (t == P) return ac == 1 && r == (up ? -1 : 1); if (t == N) return ar + ac == 3 && ar && ac; if (t == K) return ar < 2 && ac < 2;
  if (!((t != B && (!r || !c)) || (t != R && ar == ac))) return 0;
  int d = (r > 0 ? 12 : r < 0 ? -12 : 0) + (c > 0) - (c < 0);
  for (int x = from + d; x != q; x += d) if (!l->open[x] || stops(l, s, x) || (me && s->at == x)) return 0; return 1;
}
static int covered(const L *l, const S *s, int q) {
  if (s->at && sees(l, s, s->form, s->at, q, 1, 0)) return 1;
  for (int i = 0; i < l->np; i++) if (l->pk[i] == BLUE && s->ps[i] && sees(l, s, l->pt[i], s->ps[i], q, 1, 1)) return 1;
  for (int i = 0; i < l->nl; i++) if (sees(l, s, l->lt[i], l->lq[i], q, 1, 1)) return 1; return 0;
}
static S landed(const L *l, const S *s, int e, int q) { S n = *s; if (n.at == q) n.at = 0; for (int i = 0; i < l->np; i++) if (n.ps[i] == q) n.ps[i] = 0; n.e[e] = q; return n; }
static int strictL(const L *l) { if (l->mate || l->nl || l->hunt >= 0) return 1; for (int i = 0; i < l->np; i++) if (l->pk[i] == BLUE) return 1; return 0; }
static int kingOf(const L *l, const S *s) { for (int i = 0; i < l->ne; i++) if (l->et[i] == K && s->e[i]) return i; return -1; }
static int legal(const L *l, const S *s, int e, int q, int strict) {
  int k = !strict ? -1 : l->et[e] == K ? e : l->mate ? kingOf(l, s) : -1; if (k < 0) return 1; S n = landed(l, s, e, q); return !covered(l, &n, k == e ? q : s->e[k]);
}
static int attacked(const L *l, const S *s, int q, int strict) { for (int i = 0; i < l->ne; i++) if (s->e[i] && sees(l, s, l->et[i], s->e[i], q, 0, 0) && legal(l, s, i, q, strict)) return 1; return 0; }
static void settle(const L *l, S *n) {
  for (int hit = l->nl > 0; hit;) { hit = 0; u32 dead = 0; for (int i = 0; i < l->ne; i++) if (n->e[i] && !(l->et[i] == K && l->mate)) for (int j = 0; j < l->nl; j++) if (sees(l, n, l->lt[j], l->lq[j], n->e[i], 1, 1)) dead |= 1u << i;
    for (int i = 0; i < l->ne; i++) if (dead >> i & 1) { n->e[i] = 0; hit = 1; burnt = 1; } }
}
static int kings(const L *l, const S *s, int t, int q) { if (t != K || !l->mate) return 0; int k = kingOf(l, s); return k >= 0 && abs(ROW(s->e[k]) - ROW(q)) < 2 && abs(COL(s->e[k]) - COL(q)) < 2; }
static int chase(const L *l, const S *s, int e) { // engine.js chaseFrom
  static int far[192], todo[192]; memset(far, 0, sizeof far); int a = 0, b = 0; far[s->at] = 1; todo[b++] = s->at;
  while (a < b) { int x = todo[a++]; for (int i = 0; i < 8; i++) { int z = x + DIR[i]; if (l->open[z] && !far[z] && (z == s->e[e] || !solid(l, s, z))) { far[z] = far[x] + 1; todo[b++] = z; } } }
  int best = 0, bf = 0; double bn = 0;
  for (int i = 0; i < 8; i++) { int q = s->e[e] + DIR[i]; if (!l->open[q] || solid(l, s, q) || q == s->at) continue; S n = landed(l, s, e, q); if (covered(l, &n, q)) continue;
    int f = far[q] ? far[q] : 100; double d = hypot(ROW(q) - ROW(s->at), COL(q) - COL(s->at)); if (!best || f < bf || (f == bf && d < bn)) best = q, bf = f, bn = d; }
  int fe = far[s->e[e]] ? far[s->e[e]] : 100; return best && (bf < fe || covered(l, s, s->e[e])) ? best : 0;
}
static int greenAt(const L *l, const S *s, int q) { for (int i = 0; i < l->np; i++) if (s->ps[i] == q && l->pk[i] == GREEN) return 1; return 0; }
// Red's answer to a check: first legal reply. Returns the number of replies.
static int answer(const L *l, S *n) {
  int k = kingOf(l, n), ord[ME], m = 0, count = 0; S first; ord[m++] = k;
  for (int w = 0; w < 100; w++) for (int i = 0; i < l->ne; i++) if (i != k && n->e[i] && WORTH[l->et[i]] == w) ord[m++] = i;
  for (int j = 0; j < m; j++) { int e = ord[j], t = l->et[e], from = n->e[e];
#define TRY(q) do { S z = landed(l, n, e, q); if (!covered(l, &z, e == k ? (q) : z.e[k])) { if (!count++) first = z; } } while (0)
#define FREE(q) (l->open[q] && !solid(l, n, q) && (q) != n->at)
    if (t == P) { int a = from + 12; if (FREE(a)) TRY(a); if (greenAt(l, n, from + 11)) TRY(from + 11); if (greenAt(l, n, from + 13)) TRY(from + 13); }
    else if (t == K || t == N) for (int i = 0; i < 8; i++) { int q = from + (t == K ? CLOCK[i] : KN[i]); if (l->open[q] && (FREE(q) || greenAt(l, n, q))) TRY(q); }
    else for (int i = t == B ? 4 : 0; i < (t == R ? 4 : 8); i++) for (int q = from + DIR[i]; l->open[q]; q += DIR[i]) { if (FREE(q) || greenAt(l, n, q)) TRY(q); if (stops(l, n, q) || q == n->at) break; } }
  if (count) *n = first; return count;
}
typedef struct { S s; float w; u8 who, to, c; } Mv; // w: how natural the move looks
static int dist[6][192];
static int hdist(const S *s) { int d = 99; for (int t = 0; t < 6; t++) if (((s->have >> t & 1) || t == s->form) && dist[t][s->at] < d) d = dist[t][s->at]; return d > 9 ? 9 : d; }
// Everything the player can do without being captured. A pawn at the top becomes four positions.
static int nexts(const L *l, const S *s, Mv *out) {
  int n = 0, strict = strictL(l), told = l->hunt >= 0 && s->e[l->hunt] ? -1 : 0, h0 = hdist(s);
  for (int who = -1; who < l->np; who++) {
    if (who >= 0 && (!s->ps[who] || s->pl[who] == 0 || off.still == who)) continue;
    int t = who < 0 ? s->form : l->pt[who], from = who < 0 ? s->at : s->ps[who], fights = who < 0 || l->pk[who] == BLUE, to[40], kind[40], push[40], m = 0;
#define MINE(q) ({ int z_ = 0; for (int i_ = 0; i_ < l->np; i_++) if (s->ps[i_] == (q)) z_ = 1; for (int i_ = 0; i_ < l->nl; i_++) if (l->lq[i_] == (q)) z_ = 1; z_ || (who >= 0 && (q) == s->at); })
#define FOE(q) ({ int z_ = -1; for (int i_ = 0; i_ < l->ne; i_++) if (s->e[i_] == (q)) z_ = i_; z_; })
#define CAGE(q) ({ int z_ = -1; for (int i_ = 0; i_ < l->nc; i_++) if ((s->cg >> i_ & 1) && l->cq[i_] == (q)) z_ = i_; z_; })
#define STAT(q) ({ int z_ = -1; for (int i_ = 0; i_ < s->ns; i_++) if (s->st[i_] == (q)) z_ = i_; z_; })
#define MAY(q) (!kings(l, s, t, q) && (who < 0 || ((q) != l->exit && CAGE(q) < 0 && (fights || FOE(q) < 0))))
#define ADD(q, k, p) (to[m] = q, kind[m] = k, push[m++] = p)
#define ENTER(q) (FOE(q) >= 0 ? 1 : CAGE(q) >= 0 ? 2 : 0)
    if (t == P) { int a = from - 12, b = from - 24; if (l->open[a] && FOE(a) < 0 && STAT(a) < 0 && !MINE(a)) { ADD(a, ENTER(a), 0); if (!s->pm && !solid(l, s, a) && l->open[b] && !solid(l, s, b) && !MINE(b)) ADD(b, 0, 0); }
      for (int i = 0; i < 2; i++) { int q = from - 13 + 2 * i; if (FOE(q) >= 0) ADD(q, 1, 0); } }
    else { int slide = t != N && t != K; for (int i = t == B ? 4 : 0; i < (t == R ? 4 : 8); i++) { int d = t == N ? KN[i] : DIR[i];
        for (int q = from + d; l->open[q] && !MINE(q); q += d) { if (STAT(q) >= 0) { int z = q + d; if (fights && (t == R || t == Q) && !off.nopush && l->open[z] && !solid(l, s, z) && z != l->exit && z != s->at) ADD(q, 3, z); break; }
          if (MAY(q)) ADD(q, ENTER(q), 0); if (!slide || solid(l, s, q)) break; } } }
    for (int i = 0; i < m; i++) { S x = *s; int q = to[i]; burnt = baited = 0; float w = 0; int rep = 0;
      if (who < 0) { x.at = q; if (t == P) x.pm = 1; } else { x.ps[who] = q; if (x.pl[who] != 255) x.pl[who]--; }
      if (kind[i] == 1) { x.e[FOE(q)] = 0; w += 1.3; if (l->stone) { if (x.ns == MS) continue; x.st[x.ns++] = from; } } if (kind[i] == 3) x.st[STAT(q)] = push[i], w += .6;
      if (kind[i] == 2) { int g = CAGE(q); x.cg &= ~(1 << g); x.have |= 1 << l->ct[g]; w += 1.3; }
      if (who < 0 && l->promo && t == P && ROW(q) == 0) x.pick = 1, w += 1; else if (!l->mate) x.won = x.at == l->exit;
      settle(l, &x);
      if (attacked(l, &x, x.at, strict)) continue; int bad = 0; for (int j = 0; j < l->np && !bad; j++) if (l->pk[j] == BLUE && x.ps[j] && attacked(l, &x, x.ps[j], strict)) bad = 1; if (bad) continue;
      int stepped = 0;
      if (l->mate) { int k = kingOf(l, &x); if (k >= 0 && covered(l, &x, x.e[k])) { w += 1; int c = answer(l, &x); if (!c) x.won = 1; rep = c; settle(l, &x); goto done; } }
      if (!x.won) for (int j = 0; j < l->np; j++) if (l->pk[j] == GREEN && x.ps[j]) { int by = -1; for (int e = 0; e < l->ne; e++) if (x.e[e] && sees(l, &x, l->et[e], x.e[e], x.ps[j], 0, 0) && legal(l, &x, e, x.ps[j], strict) && (by < 0 || WORTH[l->et[e]] < WORTH[l->et[by]])) by = e;
          if (by >= 0) { baited = 1 + j; x = landed(l, &x, by, x.ps[j]); if (l->et[by] == K) stepped = 1; settle(l, &x); w += .5; break; } }
      if (l->hunt >= 0 && x.e[l->hunt] && !x.won && !stepped) { int e = l->hunt; if (told < 0) told = chase(l, s, e); int go = 0; if (told && !solid(l, &x, told) && told != x.at) { S z = landed(l, &x, e, told); if (!covered(l, &z, told)) go = told; }
        if (!go && covered(l, &x, x.e[e])) for (int c = 0; c < 8 && !go; c++) { int z = x.e[e] + CLOCK[c]; if (l->open[z] && !solid(l, &x, z) && z != x.at) { S y = landed(l, &x, e, z); if (!covered(l, &y, z)) go = z; } }
        if (go) x.e[e] = go; }
      settle(l, &x);
      done:
      if (off.nobait >= 0 && baited == 1 + off.nobait) continue; if (off.noburn && burnt) continue; if (off.nopromo && x.pick) continue;
      if (!l->mate && who < 0) w += (h0 - hdist(&x)) * .9; if (x.won) w = 9;
      if (x.pick) { x.pick = 0; for (int f = 1; f < 5; f++) { if (f == off.noform) continue; S y = x; y.form = f; y.have = (y.have & ~1) | 1 << f; out[n].s = y; out[n].who = who + 1; out[n].to = q; out[n].c = 0; out[n++].w = w + (f == Q ? 1.5 : 0); } }
      else out[n].s = x, out[n].who = who + 1, out[n].to = q, out[n].c = rep, out[n++].w = w; }
  }
  for (int t = 0; t < 6; t++) if (t != s->form && (s->have >> t & 1) && !kings(l, s, t, s->at) && !(off.nocage >= 0 && l->ct[off.nocage] == t)) { S x = *s; x.form = t; out[n].s = x; out[n].who = 100 + t; out[n].to = s->at; out[n].c = 0; out[n++].w = .2 + (l->mate ? 0 : (fmin(9, dist[s->form][s->at]) - fmin(9, dist[t][s->at])) * .5); }
  return n;
}
#define CAP 1600000
#define HN (1 << 22)
#define EDGES 30000000
static int cap = 60000, deep = 12, big; // big: long plans on a large map
typedef struct { S s; int from, k; int e0, ne; } Nd; static Nd nd[CAP + 300]; static int hash[HN], stamp[HN], now_, cnt; static int ed[EDGES]; static float ew[EDGES]; static int ned;
static int put(const S *s, int from, int k) { u32 h = 2166136261u; const u8 *p = (const u8 *)s; for (size_t i = 0; i < sizeof(S); i++) h = (h ^ p[i]) * 16777619u; h ^= h >> 15;
  for (h &= HN - 1;; h = (h + 1) & (HN - 1)) { if (stamp[h] != now_) { stamp[h] = now_; hash[h] = cnt; nd[cnt].s = *s; nd[cnt].from = from; nd[cnt].k = k; nd[cnt].ne = 0; return cnt++; } if (!memcmp(&nd[hash[h]].s, s, sizeof(S))) return hash[h]; } }
static int over; // too many positions
// Shortest win up to depth max, or 0. With keep, positions and moves up to that length plus extra stay in nd/ed.
static int search(const L *l, int max, int extra, int keep) {
  static Mv mv[400]; now_++; cnt = 0; ned = 0; over = 0; put(&l->s0, -1, 0); int found = 0;
  for (int i = 0; i < cnt; i++) { int k = nd[i].k; nd[i].e0 = ned; if (nd[i].s.won) { if (!found) { found = k; if (!keep) return found; } continue; } if (k >= (found ? found + extra : max)) continue;
    if (cnt > cap || ned > EDGES - 1000) { over = 1; return found; } int m = nexts(l, &nd[i].s, mv);
    for (int j = 0; j < m; j++) { int c = cnt, x = put(&mv[j].s, i, k + 1); if (x == i) continue; if (keep) { int dup = 0; for (int a = nd[i].e0; a < ned; a++) if (ed[a] == x) { dup = 1; if (mv[j].w > ew[a]) ew[a] = mv[j].w; } if (!dup) ed[ned] = x, ew[ned++] = mv[j].w; } else if (x == c && mv[j].s.won) return k + 1; }
    nd[i].ne = ned - nd[i].e0; }
  return found;
}
// The difficulty. think: over all steps, log2(safe moves / moves that make progress); steps with fewer than four safe moves
// count for nothing, a person sees those at once. rigid: share of neighbouring moves that can't be swapped. weave: how often the plan
// goes on with another piece. away: steps where the right move looks wrong. ideas: kinds of special pieces that are needed.
typedef struct { int S, ways, cmin, ones, bad, idle, big, states, away, weave, ideas, narrow, weak; double cavg, gavg, pavg, bits, v, think, rigid, D; } Res;
static int d_[CAP + 300]; static double pr[2][CAP + 300]; static u8 plan[80][4]; static int npath, loose, wantF = -1;
static void fill(const L *l) { for (int t = 0; t < 6; t++) { for (int q = 0; q < 192; q++) dist[t][q] = 99; if (l->mate) continue; if (t == P) { for (int q = 0; q < 192; q++) if (l->open[q]) dist[P][q] = ROW(q) + 2; continue; }
    int todo[192], a = 0, b = 0; dist[t][l->exit] = 0; todo[b++] = l->exit; while (a < b) { int x = todo[a++]; for (int i = t == B ? 4 : 0; i < (t == R ? 4 : 8); i++) { int d = t == N ? KN[i] : DIR[i]; for (int q = x + d; l->open[q]; q += d) { if (dist[t][q] == 99 && q != l->exit) dist[t][q] = dist[t][x] + 1, todo[b++] = q; if (t == N || t == K) break; } } } } }
static void clear(void) { off.glass = off.nobait = off.still = off.nocage = off.noform = -1; off.noburn = off.nopush = off.nopromo = 0; }
static int without(const L *l, int S) { int r = search(l, S + 1, 0, 0); return over ? 0 : r; }
static int decoy; // the finale may have one piece that only looks useful
static int rating; // rating a finished level: always check everything
static int wantS = 7; static double wantB = 14; static int verbose;
static Res rate(const L *l) {
  Res r; memset(&r, 0, sizeof r); r.v = -1000; r.bad = 98; clear(); fill(l); int strict = strictL(l);
  if (attacked(l, &l->s0, l->s0.at, strict)) return r; for (int i = 0; i < l->np; i++) if (l->pk[i] != PURPLE && attacked(l, &l->s0, l->s0.ps[i], strict)) return r;
  if (l->mate && covered(l, &l->s0, l->s0.e[kingOf(l, &l->s0)])) return r; if (l->nl) { S x = l->s0; settle(l, &x); if (memcmp(&x, &l->s0, sizeof x)) return r; }
  int len = search(l, l->mate ? 6 : deep, 1, 1); r.states = cnt; r.big = over; if (over) { r.v = -400; return r; } if (!len) { r.v = -300; return r; } r.S = len; if (len < 3 || (big && len < 6)) { r.v = -200 + len * 10; return r; }
  // exact distance to a win inside the budget (shortest + 1)
  int lim = len + 1; for (int i = 0; i < cnt; i++) d_[i] = nd[i].s.won ? 0 : 99; for (int ch = 1; ch;) { ch = 0; for (int i = cnt - 1; i >= 0; i--) for (int a = nd[i].e0; a < nd[i].e0 + nd[i].ne; a++) if (d_[ed[a]] + 1 < d_[i]) d_[i] = d_[ed[a]] + 1, ch = 1; }
  // a human-like player: likes captures, cages, checks and going to the gate, and sees a win that is two moves away
  if (cnt < 80000) { for (int i = 0; i < cnt; i++) pr[0][i] = d_[i] == 0;
    for (int k = 1; k <= lim; k++) { double *c = pr[k & 1], *b = pr[~k & 1]; for (int i = 0; i < cnt; i++) { if (!d_[i] || (d_[i] <= 2 && d_[i] <= k)) { c[i] = 1; continue; } if (d_[i] > k) { c[i] = 0; continue; } double t = 0, p = 0; for (int a = nd[i].e0; a < nd[i].e0 + nd[i].ne; a++) { double w = exp(ew[a]); t += w; p += w * b[ed[a]]; } c[i] = p / t; } }
    r.bits = -log2(pr[lim & 1][0] + 1e-12); } else r.bits = 40;
  { static double wy[2][CAP + 300]; memset(wy[0], 0, sizeof(double) * cnt); memset(wy[1], 0, sizeof(double) * cnt); wy[0][0] = 1; double tot = 0; for (int k = 0; k < len; k++) { double *a = wy[k & 1], *b = wy[~k & 1]; memset(b, 0, sizeof(double) * cnt); for (int i = 0; i < cnt; i++) if (a[i] && d_[i]) for (int e = nd[i].e0; e < nd[i].e0 + nd[i].ne; e++) if (d_[ed[e]] == d_[i] - 1) b[ed[e]] += a[i]; } for (int i = 0; i < cnt; i++) tot += wy[len & 1][i] * (d_[i] == 0); r.ways = tot > 1e6 ? 1000000 : tot; }
  loose = 0; r.cmin = 99; int st = 0, pi[80], pw[80], pt[80]; npath = 0; for (int i = 0, k = 0; d_[i]; k++) { int g = 0, pg = 0, nx = -1; float best = -99, top = -99; for (int a = nd[i].e0; a < nd[i].e0 + nd[i].ne; a++) { int j = ed[a]; g += d_[j] <= lim - k - 1; pg += d_[j] == d_[i] - 1; if (ew[a] > top) top = ew[a]; if (d_[j] == d_[i] - 1 && (nx < 0 || ew[a] > best)) nx = j, best = ew[a]; }
    { static Mv mv[400]; int m = nexts(l, &nd[i].s, mv), w = 0, t = 0, c = 0; for (int a = 0; a < m; a++) if (!memcmp(&mv[a].s, &nd[nx].s, sizeof(S))) { w = mv[a].who; t = mv[a].to; c = mv[a].c; break; } if (c > 1) loose = 1;
      plan[npath][0] = w; plan[npath][1] = t; plan[npath][2] = nd[nx].s.form; plan[npath][3] = nd[i].s.form; pi[npath] = i; pw[npath] = w; pt[npath++] = t; }
    if (d_[i] > 1) { st++; r.pavg += pg; if (nd[i].ne > 3) r.think += log2((double)nd[i].ne / pg); else r.narrow++; r.cavg += nd[i].ne; r.gavg += g; if (nd[i].ne < r.cmin) r.cmin = nd[i].ne; r.ones += g == 1; r.away += best < top - .3; } if (verbose) printf("  step %d: %d safe, %d right, natural %.1f of %.1f\n", k + 1, nd[i].ne, g, best, top); i = nx; }
  r.cavg /= st; r.gavg /= st; r.pavg /= st;
  { int fixed = 0; for (int i = 0; i + 1 < npath; i++) { int a = pw[i] < 100 ? pw[i] : 0, b = pw[i + 1] < 100 ? pw[i + 1] : 0; r.weave += a != b; static Mv m1[400], m2[400]; int n1 = nexts(l, &nd[pi[i]].s, m1), sw = 0; for (int x = 0; x < n1 && !sw; x++) if (m1[x].who == pw[i + 1] && m1[x].to == pt[i + 1]) { int n2 = nexts(l, &m1[x].s, m2); for (int y = 0; y < n2 && !sw; y++) if (m2[y].who == pw[i] && m2[y].to == pt[i]) for (int e = nd[pi[i]].e0; e < nd[pi[i]].e0 + nd[pi[i]].ne && !sw; e++) if (!memcmp(&nd[ed[e]].s, &m1[x].s, sizeof(S))) for (int f = nd[ed[e]].e0; f < nd[ed[e]].e0 + nd[ed[e]].ne; f++) if (!memcmp(&nd[ed[f]].s, &m2[y].s, sizeof(S)) && d_[ed[f]] <= lim - i - 2) sw = 1; } fixed += !sw; } r.rigid = npath > 1 ? fixed / (npath - 1.) : 1; }
  { int k = 0; for (int i = 0; i < l->np; i++) k |= 1 << l->pk[i]; r.ideas = __builtin_popcount(k) + (l->nl > 0) + (l->nc > 0) + (l->s0.ns > 0) + l->promo + (l->hunt >= 0) + l->mate; }
  r.D = r.think * (1 + r.rigid * r.weave / len) + 2 * r.away + 2 * r.ideas;
  double v = 0; int bad = 0;
#define MUST(ok) do { int o_ = (ok); v += o_ ? 7 : -7; bad += !o_; } while (0)
  if (big) { v += 5 * fmin(len, wantS) - 6 * fmax(0, len - wantS - 5) + 1.2 * r.think + 2 * r.weave + 1.5 * fmin(r.away, 6) - 2 * r.narrow - log2(r.ways) * 1.5 + 4 * fmin(r.cavg, 12);
    MUST(len >= wantS && len <= wantS + 7); MUST(r.cavg >= 9); MUST(r.narrow <= len / 6); MUST(r.ways <= 40); MUST(r.D >= wantB); }
  else { v += 1.2 * fmin(r.D, wantB) + fmin(r.bits, 16) + 2.5 * fmin(r.cavg, 12) + 2 * fmin(r.cmin, 7) - 5 * fmax(0, r.gavg - 1) - 2 * log2(r.ways) + 2 * fmin(r.away, 4) - 2.5 * abs(len - wantS);
    MUST(r.cmin >= 5); MUST(r.cavg >= (l->promo ? 6.5 : l->nc && !l->np ? 7 : 8)); MUST(r.gavg <= 2); MUST(r.ways <= 6); MUST(r.D >= wantB); MUST(r.away >= 1); MUST(r.narrow == 0); }
  MUST(!loose);
  if (!rating && v < (big ? 45 : 15)) { r.v = v; r.bad = 50 + bad; return r; } // no use checking the rest yet
  // idle pieces are counted once each: a friend can be idle because it never has to move or because its job isn't needed
  int before = bad, idle_; char list[80] = "";
#define JOB(name, ok) do { if (!(ok)) { idle_ = 1; strcat(list, name); } } while (0)
  for (int i = 0; i < l->np; i++) { clear(); idle_ = 0; off.still = i; JOB("still ", !without(l, len)); clear(); if (l->pk[i] == PURPLE) off.glass = i; if (l->pk[i] == GREEN) off.nobait = i; if (l->pk[i] == BLUE) { L m = *l; m.s0.ps[i] = 0; JOB("friend ", !without(&m, len)); } else JOB("job ", !without(l, len)); MUST(!idle_); }
  clear(); idle_ = 0; if (l->nl) { off.noburn = 1; JOB("lantern ", !without(l, len)); clear(); } if (l->s0.ns) { off.nopush = 1; JOB("statue ", !without(l, len)); clear(); } if (l->nl) MUST(!idle_); // a lantern and its statue are one idea
  for (int i = 0; i < l->nc; i++) { off.nocage = i; MUST(!without(l, len)); clear(); } if (l->promo) { off.nopromo = 1; MUST(!without(l, len)); clear(); if (wantF >= 0) { off.noform = wantF; MUST(!without(l, len)); clear(); } }
  if ((l->np > 0) + (l->nl > 0) + (l->nc > 0) + (l->np > 1) > 1) { L m = *l; for (int i = 0; i < MP; i++) m.s0.ps[i] = 0; m.nl = 0; m.s0.ns = 0; m.s0.cg = 0; MUST(!without(&m, len)); }
  if (verbose && *list) printf("  not needed: %s\n", list);
  r.weak = bad - before; if (decoy && r.weak) bad--; if (big) v -= 15 * r.weak; // special pieces that don't do their job
  for (int i = 0; i < l->ne; i++) if (!(l->mate && l->et[i] == K)) { L m = *l; m.s0.e[i] = 0; if (i == l->hunt) m.hunt = -1; int q = search(&m, len - 1, 0, 0); if (!q || over) r.idle++, v -= 5; } bad += r.idle > 1 ? r.idle - 1 : 0; if (l->hunt >= 0) { L m = *l; m.s0.e[l->hunt] = 0; m.hunt = -1; MUST(search(&m, len - 1, 0, 0) || over); }
  r.v = v; r.bad = bad; return r;
}
// ---- boards
static u64 rs; static int rnd(int n) { rs ^= rs << 13; rs ^= rs >> 7; rs ^= rs << 17; return (int)((rs >> 20) % n); }
typedef struct { char m[12][12]; int me, ex, e[ME], p[MP], c[MC], la[2], st[2]; } G; static int H = 8, W = 8, NE, NP, NC, NL, NST, dens = 20; static L T; static u8 left[MP]; static int heroT;
static int cell(void) { return rnd(H) * 12 + rnd(W); }
static G fresh(void) { G g; for (int r = 0; r < 12; r++) for (int c = 0; c < 12; c++) g.m[r][c] = rnd(100) < dens; g.me = heroT == P ? (H - 1) * 12 + rnd(W) : cell(); g.ex = cell(); for (int i = 0; i < ME; i++) g.e[i] = cell(); for (int i = 0; i < MP; i++) g.p[i] = cell(); for (int i = 0; i < MC; i++) g.c[i] = cell(); for (int i = 0; i < 2; i++) g.la[i] = cell(), g.st[i] = cell(); return g; }
static G change(G g) { for (int i = 0, n = 1 + rnd(3); i < n; i++) { int k = rnd(20); if (k < 8) { int q = cell(); g.m[q / 12][q % 12] ^= 1; } else if (k == 8) g.me = heroT == P ? (H - 1) * 12 + rnd(W) : cell(); else if (k == 9) g.ex = cell(); else if (k < 14) g.e[rnd(NE)] = cell(); else if (k < 17 && NP) g.p[rnd(NP)] = cell(); else if (k == 17 && NC) g.c[rnd(NC)] = cell(); else if (NL) { if (rnd(2)) g.la[0] = cell(); else g.st[0] = cell(); } else if (NP) g.p[rnd(NP)] = cell(); } return g; }
static int build(const G *g, L *l) { *l = T; memset(l->open, 0, sizeof l->open); u8 used[144] = {0}; for (int r = 0; r < H; r++) for (int c = 0; c < W; c++) l->open[SQ(r, c)] = !g->m[r][c];
#define PUT(q) ({ int q_ = q; if (used[q_]) return 0; used[q_] = 1; l->open[SQ(q_ / 12, q_ % 12)] = 1; SQ(q_ / 12, q_ % 12); })
  S *s = &l->s0; memset(s, 0, sizeof *s); s->at = PUT(g->me); s->form = heroT; s->have = 1 << heroT; if (!l->mate) l->exit = PUT(g->ex); for (int i = 0; i < NE; i++) s->e[i] = PUT(g->e[i]); for (int i = 0; i < NP; i++) s->ps[i] = PUT(g->p[i]), s->pl[i] = left[i]; for (int i = 0; i < NC; i++) l->cq[i] = PUT(g->c[i]); s->cg = (1 << NC) - 1; for (int i = 0; i < NL; i++) l->lq[i] = PUT(g->la[i]); for (int i = 0; i < NST; i++) s->st[i] = PUT(g->st[i]); s->ns = NST; return 1; }
static void show(const L *l) { printf("{\"map\":["); for (int r = 0; r < l->h; r++) { printf("%s\"", r ? "," : ""); for (int c = 0; c < l->w; c++) putchar(l->open[SQ(r, c)] ? '.' : '#'); printf("\""); }
#define AT(q) ROW(q), COL(q)
  printf("],\"start\":{\"type\":\"%c\",\"at\":[%d,%d]},\"enemies\":[", LET[l->s0.form], AT(l->s0.at)); for (int i = 0; i < l->ne; i++) printf("%s{\"t\":\"%c\",\"at\":[%d,%d]%s}", i ? "," : "", LET[l->et[i]], AT(l->s0.e[i]), i == l->hunt ? ",\"hunt\":true" : "");
  printf("],\"pals\":["); for (int i = 0; i < l->np; i++) { printf("%s{\"k\":\"%s\",\"t\":\"%c\",\"at\":[%d,%d]", i ? "," : "", (const char *[]){"green", "blue", "purple"}[l->pk[i]], LET[l->pt[i]], AT(l->s0.ps[i])); if (l->s0.pl[i] != 255) printf(",\"left\":%d", l->s0.pl[i]); printf("}"); }
  printf("],\"cages\":["); for (int i = 0; i < l->nc; i++) printf("%s{\"t\":\"%c\",\"at\":[%d,%d]}", i ? "," : "", LET[l->ct[i]], AT(l->cq[i])); printf("],\"lamps\":["); for (int i = 0; i < l->nl; i++) printf("%s{\"t\":\"%c\",\"at\":[%d,%d]}", i ? "," : "", LET[l->lt[i]], AT(l->lq[i])); printf("],\"statues\":["); for (int i = 0; i < l->s0.ns; i++) printf("%s{\"t\":\"P\",\"at\":[%d,%d]}", i ? "," : "", AT(l->s0.st[i]));
  if (l->mate) printf("],\"exit\":[-9,-9]"); else printf("],\"exit\":[%d,%d]", AT(l->exit)); printf("}"); }
static void res(Res r) { printf("{\"v\":%.1f,\"bad\":%d,\"steps\":%d,\"ways\":%d,\"cavg\":%.1f,\"cmin\":%d,\"gavg\":%.2f,\"ones\":%d,\"bits\":%.1f,\"away\":%d,\"idle\":%d,\"states\":%d,\"think\":%.1f,\"pavg\":%.1f,\"rigid\":%.2f,\"weave\":%d,\"ideas\":%d,\"narrow\":%d,\"weak\":%d,\"D\":%.1f}", r.v, r.bad, r.S, r.ways, r.cavg, r.cmin, r.gavg, r.ones, r.bits, r.away, r.idle, r.states, r.think, r.pavg, r.rigid, r.weave, r.ideas, r.narrow, r.weak, r.D); }
static int typ(char c) { return strchr(LET, c) - LET; }
static int rd(void) { int r, c; if (scanf("%d %d", &r, &c) != 2) exit(1); return SQ(r, c); }
int main(int ac, char **av) { int kn[8][2] = {{-2, -1}, {-2, 1}, {-1, 2}, {1, 2}, {2, 1}, {2, -1}, {1, -2}, {-1, -2}}; for (int i = 0; i < 8; i++) KN[i] = kn[i][0] * 12 + kn[i][1];
  if (ac == 2 || (ac == 3 && av[1][0] == 'r')) { rating = 1; verbose = ac == 3; cap = CAP - 1000; deep = 40; // rate levels from stdin
    char t[4], m[16]; int h, w; while (scanf("%d %d", &h, &w) == 2) { L l; memset(&l, 0, sizeof l); l.h = h; l.w = w; for (int r = 0; r < h; r++) { scanf("%15s", m); for (int c = 0; c < w; c++) l.open[SQ(r, c)] = m[c] == '.'; } int a, b, z; scanf("%1s", t); l.s0.form = typ(*t); l.s0.at = rd(); l.s0.have = 1 << l.s0.form; l.exit = rd(); scanf("%d %d %d", &l.mate, &l.stone, &l.promo); l.hunt = -1;
      scanf("%d", &l.ne); for (int i = 0; i < l.ne; i++) { scanf("%1s", t); l.et[i] = typ(*t); l.s0.e[i] = rd(); scanf("%d", &a); if (a) l.hunt = i; } scanf("%d", &l.np); for (int i = 0; i < l.np; i++) { scanf("%d %1s", &a, t); l.pk[i] = a; l.pt[i] = typ(*t); l.s0.ps[i] = rd(); scanf("%d", &b); l.s0.pl[i] = b; }
      scanf("%d", &l.nl); for (int i = 0; i < l.nl; i++) { scanf("%1s", t); l.lt[i] = typ(*t); l.lq[i] = rd(); } scanf("%d", &z); l.s0.ns = z; for (int i = 0; i < z; i++) l.s0.st[i] = rd(); scanf("%d", &l.nc); for (int i = 0; i < l.nc; i++) { scanf("%1s", t); l.ct[i] = typ(*t); l.cq[i] = rd(); } l.s0.cg = (1 << l.nc) - 1; res(rate(&l)); puts(""); fflush(stdout); } return 0; }
  // hero reds pals cages lamps statues flags size steps bits density seed seconds ("-" for none; a red K hunts, unless the flag m makes it a mate)
  if (ac > 14 && atoi(av[14])) { big = 1; cap = atoi(av[14]); deep = 34; } heroT = typ(av[1][0]); memset(&T, 0, sizeof T); T.hunt = -1; T.mate = !!strchr(av[7], 'm'); T.stone = !!strchr(av[7], 's'); decoy = !!strchr(av[7], 'd'); T.promo = !!strchr(av[7], 'p'); wantF = strchr(av[7], 'N') ? N : strchr(av[7], 'Q') ? Q : strchr(av[7], 'R') ? R : -1;
  for (char *p = av[2]; *p && *p != '-'; p++) { T.et[NE] = typ(*p); if (*p == 'K' && !T.mate) T.hunt = NE; NE++; } for (char *p = av[3]; *p && *p != '-'; p += 3) { T.pk[NP] = *p == 'g' ? GREEN : *p == 'b' ? BLUE : PURPLE; T.pt[NP] = typ(p[1]); left[NP] = p[2] == '0' ? 255 : p[2] - '0'; NP++; }
  for (char *p = av[4]; *p && *p != '-'; p++) T.ct[NC++] = typ(*p); for (char *p = av[5]; *p && *p != '-'; p++) T.lt[NL++] = typ(*p); NST = atoi(av[6]); H = atoi(av[8]); W = strchr(av[8], 'x') ? atoi(strchr(av[8], 'x') + 1) : H; wantS = atoi(av[9]); wantB = atof(av[10]); dens = atoi(av[11]); rs = strtoull(av[12], 0, 10) * 0x9E3779B97F4A7C15ull + 88172645463325252ull; double secs = atof(av[13]);
  T.h = H; T.w = W; T.ne = NE; T.np = NP; T.nc = NC; T.nl = NL; G cur = fresh();
  if (ac > 15) { // go on from an earlier board, given as text
    char t[4], m[16]; int a, b, c; scanf("%d %d", &a, &b); for (int r = 0; r < H; r++) { scanf("%15s", m); for (int q = 0; q < W; q++) cur.m[r][q] = m[q] == '#'; }
#define GP ({ int r_, c_; scanf("%d %d", &r_, &c_); r_ * 12 + c_; })
    scanf("%1s", t); cur.me = GP; a = GP; if (!T.mate) cur.ex = a; scanf("%d %d %d", &a, &b, &c); scanf("%d", &a); for (int i = 0; i < a; i++) { scanf("%1s", t); cur.e[i] = GP; scanf("%d", &b); }
    scanf("%d", &a); for (int i = 0; i < a; i++) { scanf("%d %1s", &b, t); cur.p[i] = GP; scanf("%d", &b); } scanf("%d", &a); for (int i = 0; i < a; i++) { scanf("%1s", t); cur.la[i] = GP; } scanf("%d", &a); for (int i = 0; i < a; i++) cur.st[i] = GP; scanf("%d", &a); for (int i = 0; i < a; i++) { scanf("%1s", t); cur.c[i] = GP; } } double cv = -1e9; Res best; memset(&best, 0, sizeof best); best.bad = 99; best.v = -1e9; L bl = T; int stuck = 0; long tries = 0; struct timespec a, b; clock_gettime(CLOCK_MONOTONIC, &a);
  for (;;) { clock_gettime(CLOCK_MONOTONIC, &b); double el = b.tv_sec - a.tv_sec + (b.tv_nsec - a.tv_nsec) * 1e-9; if (el > secs || (best.bad == 0 && el > secs * .6)) break; G g; if (stuck > (big ? 1500 : 2500)) cv = -1e9, stuck = 0, g = fresh(); else g = change(cur); L l; if (!build(&g, &l)) { stuck++; continue; } tries++; Res r = rate(&l);
    double t = cv > 0 ? 1.5 * exp(-stuck / 400.) : 0; if (r.v >= cv - t * rnd(100) / 100.) { stuck = r.v > cv ? 0 : stuck + 1; cv = r.v; cur = g; } else stuck++; if (r.bad < best.bad || (r.bad == best.bad && r.v > best.v)) if (r.v > -500 || best.bad == 99) best = r, bl = l; }
  printf("{\"tries\":%ld,\"r\":", tries); res(best); printf(",\"L\":"); show(&bl); if (best.bad < 98) rate(&bl); else npath = 0; printf(",\"plan\":["); // who: 0 you, 1.. a friend, letter: change to that piece or the pawn's new form
  for (int i = 0; i < npath; i++) { if (plan[i][0] >= 100) printf("%s[\"%c\"]", i ? "," : "", LET[plan[i][0] - 100]); else { printf("%s[%d,%d,%d]", i ? "," : "", plan[i][0], AT(plan[i][1])); if (bl.promo && !plan[i][0] && plan[i][3] == P && ROW(plan[i][1]) == 0) printf(",[\"%c\"]", LET[plan[i][2]]); } } puts("]}"); }
