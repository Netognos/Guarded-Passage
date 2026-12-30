// The game's rules (engine.js) in C, because the search for Expert levels has to look at millions of positions a minute.
// Used by forge.c. test.js checks that both find the same positions and the same shortest wins.
// Left out, because no level uses them: pins and shy pieces.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <time.h>
typedef unsigned char u8; typedef unsigned int u32; typedef unsigned long long u64;
typedef unsigned __int128 BB; // one bit for every tile, at most 126 tiles
enum { P, R, N, B, Q, K };
static const char *LET = "PRNBQK"; static const int WORTH[] = {1, 5, 3, 4, 9, 99};
enum { GREEN, BLUE, PURPLE };
enum { ME = 8, MP = 10, MS = 8, MC = 4, MG = 6, ML = 2, MW = 4 }; // most red pieces, friends, statues, cages, stars, lanterns, walkers
#define GONE 127
// One position in 64 bytes. The first 48 say everything; occ follows from them (all tiles with something on them, except you).
typedef struct { u8 at, form, have, moved; u8 e[ME], ps[MP], pt[MP] /* type, +8: this pawn has moved, high half: moves left, 15 is no limit */, st[MS]; u8 ns, cg, gm, won; u8 ph[MW]; BB occ; } S;
typedef struct { int h, w, exit, mate, clear /* capture them all */, run /* the red king that runs to his tower, or -1 */, stone, promo /* 2: always a queen */, hunt, locked, strict, ne, np, nl, nc, ng, nw; u8 et[ME], pk[MP], pt[MP], lt[ML], lq[ML], ct[MC], cq[MC], gq[MG], we[MW], wn[MW], wq[MW][16]; BB wall; S s0; } L;

// ---- Geometry of a board of a given size
static BB bit_[128], btw[128][128]; static u8 al[128][128], nb[8][128], kn[8][128]; static int GH, GW; static BB noL, noR, all_;
static const int DR[8] = {-1, 0, 1, 0, -1, -1, 1, 1}, DC[8] = {0, 1, 0, -1, -1, 1, 1, -1}; // straight, then diagonal, in the order of engine.js
static const int KR[8] = {-2, -2, -1, 1, 2, 2, 1, -1}, KC[8] = {-1, 1, 2, 2, 1, -1, -2, -2}, CLOCK[8] = {0, 5, 1, 6, 2, 7, 3, 4};
enum { LINE = 1, DIAG = 2, HORSE = 4, NEXT = 8, UP = 16, DOWN = 32 };
static const u8 MINE_[6] = {UP, LINE, HORSE, DIAG, LINE | DIAG, NEXT}, RED_[6] = {DOWN, LINE, HORSE, DIAG, LINE | DIAG, NEXT};
#define ROW(q) ((q) / GW)
#define COL(q) ((q) % GW)
static int cellOf(int r, int c) { return r < 0 || c < 0 || r >= GH || c >= GW ? GONE : r * GW + c; }
static void geometry(int h, int w) {
  if (h == GH && w == GW) return; GH = h; GW = w; all_ = noL = noR = 0; memset(al, 0, sizeof al); memset(btw, 0, sizeof btw); memset(nb, GONE, sizeof nb); memset(kn, GONE, sizeof kn);
  for (int q = 0; q < 128; q++) bit_[q] = q < h * w ? (BB)1 << q : 0;
  for (int q = 0; q < h * w; q++) { int r = q / w, c = q % w; all_ |= bit_[q]; if (c) noL |= bit_[q]; if (c < w - 1) noR |= bit_[q];
    for (int d = 0; d < 8; d++) { nb[d][q] = cellOf(r + DR[d], c + DC[d]); int k = kn[d][q] = cellOf(r + KR[d], c + KC[d]); if (k != GONE) al[q][k] |= HORSE;
      BB b = 0; for (int i = 1;; i++) { int z = cellOf(r + DR[d] * i, c + DC[d] * i); if (z == GONE) break; al[q][z] |= d < 4 ? LINE : DIAG; if (i == 1) { al[q][z] |= NEXT; if (d > 3) al[q][z] |= DR[d] < 0 ? UP : DOWN; } btw[q][z] = b; b |= bit_[z]; } } }
}
static inline int sees(int cls, int from, int to, BB block) { int a = al[from][to] & cls; return a && (!(a & 3) || !(btw[from][to] & block)); }
static inline BB blocks(const L *l, const S *s) { return s->occ | l->wall; }

// ---- Rules
static int covered(const L *l, const S *s, int q) { // does your side attack q?
  BB b = blocks(l, s); if (s->at != GONE && sees(MINE_[s->form], s->at, q, b)) return 1; b |= bit_[s->at];
  for (int i = 0; i < l->np; i++) if (l->pk[i] == BLUE && s->ps[i] != GONE && sees(MINE_[s->pt[i] & 7], s->ps[i], q, b)) return 1;
  for (int i = 0; i < l->nl; i++) if (sees(MINE_[l->lt[i]], l->lq[i], q, b)) return 1; return 0; }
static void dropWalk(const L *l, S *n, int e, int v) { for (int i = 0; i < l->nw; i++) if (l->we[i] == e) n->ph[i] = v; }
static void landed(const L *l, S *n, int e, int q) { // red piece e goes to q and takes what is there
  if (n->at == q) n->at = GONE; for (int i = 0; i < l->np; i++) if (n->ps[i] == q) n->ps[i] = GONE, n->pt[i] = 0; n->occ = (n->occ & ~bit_[n->e[e]]) | bit_[q]; n->e[e] = q; }
static int kingOf(const L *l, const S *s) { for (int i = 0; i < l->ne; i++) if (l->et[i] == K && s->e[i] != GONE) return i; return -1; }
static int legalK(const L *l, const S *s, int e, int q) { int k = l->et[e] == K ? e : kingOf(l, s); if (k < 0) return 1; S n = *s; landed(l, &n, e, q); return !covered(l, &n, n.e[k]); }
static inline int legal(const L *l, const S *s, int e, int q) { return !l->strict || (l->et[e] != K && !l->mate) || legalK(l, s, e, q); } // a king doesn't take what is protected
static inline int attacked(const L *l, const S *s, int q, BB b) { for (int i = 0; i < l->ne; i++) if (s->e[i] != GONE && sees(RED_[l->et[i]], s->e[i], q, b) && legal(l, s, i, q)) return 1; return 0; }
static int done_(const L *l, const S *x) { if (l->run >= 0) return x->e[l->run] == GONE; if (l->clear) { for (int i = 0; i < l->ne; i++) if (x->e[i] != GONE) return 0; return 1; } return x->at == l->exit && !(l->locked && x->gm); }
static int settle(const L *l, S *n) { // lanterns
  int burnt = 0; for (int hit = l->nl > 0; hit;) { hit = 0; u32 dead = 0; BB b = blocks(l, n) | bit_[n->at];
    for (int i = 0; i < l->ne; i++) if (n->e[i] != GONE && !(l->et[i] == K && l->mate)) for (int j = 0; j < l->nl; j++) if (sees(MINE_[l->lt[j]], l->lq[j], n->e[i], b)) dead |= 1u << i;
    for (int i = 0; i < l->ne; i++) if (dead >> i & 1) { n->occ &= ~bit_[n->e[i]]; n->e[i] = GONE; dropWalk(l, n, i, 0); hit = burnt = 1; } } return burnt; }
static int kings(const L *l, const S *s, int t, int q) { if (t != K || !l->mate) return 0; int k = kingOf(l, s); return k >= 0 && (s->e[k] == q || al[s->e[k]][q] & NEXT); }
static BB around(BB x) { BB y = x | (x & noL) >> 1 | (x & noR) << 1; return (y | y << GW | y >> GW) & all_; }
static int chase(const L *l, const S *s, int e) { // the hunter's next step, or GONE
  int from = s->e[e], cand[8], nc = 0, far[9]; for (int i = 0; i < 8; i++) { int q = nb[i][from]; if (q == GONE || (l->wall | s->occ) & bit_[q] || q == s->at) continue; S n = *s; landed(l, &n, e, q); if (!covered(l, &n, q)) cand[nc++] = q; }
  if (!nc) return GONE; BB free_ = ~(l->wall | s->occ) | bit_[from], done = bit_[s->at], edge = done; for (int i = 0; i <= nc; i++) far[i] = 100;
  for (int k = 1, left = nc + 1; edge && left; k++) { for (int i = 0; i <= nc; i++) if (far[i] == 100 && edge & bit_[i < nc ? cand[i] : from]) far[i] = k, left--; edge = around(edge) & free_ & ~done; done |= edge; }
  int b = 0; double bn = 1e9; for (int i = 0; i < nc; i++) { double d = hypot(ROW(cand[i]) - ROW(s->at), COL(cand[i]) - COL(s->at)); if (far[i] < far[b] || (far[i] == far[b] && d < bn - 1e-9)) b = i, bn = d; }
  return far[b] < far[nc] || covered(l, s, from) ? cand[b] : GONE; }
static int greenAt(const L *l, const S *s, int q) { for (int i = 0; i < l->np; i++) if (s->ps[i] == q && l->pk[i] == GREEN) return 1; return 0; }
static int answer(const L *l, S *n) { // red's reply to a check: the first legal one. Returns how many there are.
  int k = kingOf(l, n), ord[ME], m = 0, count = 0, by = 0; S first; ord[m++] = k; for (int w = 0; w < 100; w++) for (int i = 0; i < l->ne; i++) if (i != k && n->e[i] != GONE && WORTH[l->et[i]] == w) ord[m++] = i;
  BB full = blocks(l, n);
  for (int j = 0; j < m; j++) { int e = ord[j], t = l->et[e], from = n->e[e];
#define TRY(q) do { S z = *n; landed(l, &z, e, q); if (!covered(l, &z, z.e[k])) { if (!count++) first = z, by = e; } } while (0)
#define FREE(q) (!(full & bit_[q]) && (q) != n->at)
    if (t == P) { int a = nb[2][from]; if (a != GONE && FREE(a)) TRY(a); for (int d = 7; d >= 6; d--) { int q = nb[d][from]; if (q != GONE && greenAt(l, n, q)) TRY(q); } }
    else if (t == K || t == N) for (int i = 0; i < 8; i++) { int q = t == K ? nb[CLOCK[i]][from] : kn[i][from]; if (q != GONE && (FREE(q) || greenAt(l, n, q))) TRY(q); }
    else for (int i = t == B ? 4 : 0; i < (t == R ? 4 : 8); i++) for (int q = nb[i][from]; q != GONE && !(l->wall & bit_[q]); q = nb[i][q]) { if (FREE(q) || greenAt(l, n, q)) TRY(q); if (full & bit_[q] || q == n->at) break; } }
  if (count) *n = first, dropWalk(l, n, by, 255); return count; }

// ---- How natural a move looks: captures, cages, stars, checks, and getting closer to the next star or the gate
static u8 dist[1 + MG][6][128]; static int target_[1 + MG];
static void fill(const L *l) { int nt = 1 + (l->locked ? l->ng : 0); for (int g = 0; g < nt; g++) { int goal = target_[g] = g ? l->gq[g - 1] : l->exit;
    for (int t = 0; t < 6; t++) { u8 *d = dist[g][t]; memset(d, 99, 128); if (l->mate) continue; if (t == P) { for (int q = 0; q < GH * GW; q++) if (!(l->wall & bit_[q])) d[q] = ROW(q) + 2; continue; }
      int todo[128], a = 0, b = 0; d[goal] = 0; todo[b++] = goal; while (a < b) { int x = todo[a++]; for (int i = t == B ? 4 : 0; i < (t == R ? 4 : 8); i++) for (int q = t == N ? kn[i][x] : nb[i][x]; q != GONE && !(l->wall & bit_[q]); q = nb[i][q]) { if (d[q] == 99) d[q] = d[x] + 1, todo[b++] = q; if (t == N || t == K) break; } } } } }
static int formDist(const L *l, const S *s, int t) { if (!l->locked || !s->gm) return dist[0][t][s->at]; int d = 99; for (int g = 0; g < l->ng; g++) if (s->gm >> g & 1 && dist[1 + g][t][s->at] < d) d = dist[1 + g][t][s->at]; return d; }
static int hdist(const L *l, const S *s) { int d = 9; for (int t = 0; t < 6; t++) if ((s->have >> t & 1 || t == s->form)) { int x = formDist(l, s, t); if (x < d) d = x; } return d; }

// ---- Every move you can make without being captured, with red's answer. A pawn at the top becomes four positions.
enum { BURNT = 1, PUSHED = 2, FRIENDUP = 4, TOOK = 8, YOUUP = 16, OPENED = 32, TWIN = 64, STAR = 128 };
typedef struct { u8 who /* 0 you, 1.. a friend, 100+ a change */, to, rep, bait /* 1 + the friend that was taken */, did; signed char w; } Meta;
static int TASTE = 1; // 0: leave out how natural a move looks, which is faster
#define MAXM 320
static int gen(const L *l, const S *s, S *out, Meta *mt) {
  int n = 0, told = -1, taste = TASTE && !l->mate, h0 = taste ? hdist(l, s) : 0; u8 bd[128]; memset(bd, 0, sizeof bd); // what stands where
  enum { FOE = 16, PAL = 32, CAGE = 48, STAT = 64, LAMP = 80 };
  for (int i = 0; i < l->ne; i++) bd[s->e[i]] = FOE + i; for (int i = 0; i < l->np; i++) bd[s->ps[i]] = PAL + i; for (int i = 0; i < l->nc; i++) if (s->cg >> i & 1) bd[l->cq[i]] = CAGE + i; for (int i = 0; i < s->ns; i++) bd[s->st[i]] = STAT + i; for (int i = 0; i < l->nl; i++) bd[l->lq[i]] = LAMP; bd[GONE] = 0;
  for (int who = -1; who < l->np; who++) {
    if (who >= 0 && (s->ps[who] == GONE || !(s->pt[who] >> 4))) continue;
    int t = who < 0 ? s->form : s->pt[who] & 7, from = who < 0 ? s->at : s->ps[who], fights = who < 0 || l->pk[who] == BLUE, m = 0; u8 to[48], push[48];
#define KIND(q) (bd[q] & 0xf0)
#define OPEN(q) ((q) != GONE && !(l->wall & bit_[q]))
#define MINE(q) (KIND(q) == PAL || KIND(q) == LAMP || (who >= 0 && (q) == s->at))
#define HIM(q) (l->mate && KIND(q) == FOE && l->et[bd[q] & 15] == K) /* he is checkmated, never captured */
#define MAY(q) (!kings(l, s, t, q) && !HIM(q) && (who < 0 || ((q) != l->exit && KIND(q) != CAGE && (fights || KIND(q) != FOE))))
#define ADD(q, z) (to[m] = q, push[m++] = z)
    if (t == P) { int a = nb[0][from], b; if (OPEN(a) && KIND(a) != FOE && KIND(a) != STAT && !MINE(a) && MAY(a)) { ADD(a, GONE); if (!(who < 0 ? s->moved : s->pt[who] & 8) && !bd[a] && (b = nb[0][a], OPEN(b)) && !bd[b] && !MINE(b) && MAY(b)) ADD(b, GONE); }
      if (fights) for (int d = 4; d < 6; d++) { int q = nb[d][from]; if (OPEN(q) && KIND(q) == FOE && !HIM(q)) ADD(q, GONE); } }
    else if (t == N || t == K) { for (int i = 0; i < 8; i++) { int q = t == N ? kn[i][from] : nb[i][from]; if (OPEN(q) && !MINE(q) && KIND(q) != STAT && MAY(q)) ADD(q, GONE); } }
    else for (int i = t == B ? 4 : 0; i < (t == R ? 4 : 8); i++) for (int q = nb[i][from]; OPEN(q) && !MINE(q); q = nb[i][q]) {
      if (KIND(q) == STAT) { int z = nb[i][q]; if (fights && t != B && OPEN(z) && !bd[z] && z != l->exit && z != s->at) ADD(q, z); break; } if (MAY(q)) ADD(q, GONE); if (bd[q]) break; }
    for (int i = 0; i < m; i++) { S *x = &out[n]; *x = *s; int q = to[i], kind = KIND(q), bait = 0, did = 0, rep = 0, pick = 0; float w = 0;
      if (who < 0) { x->at = q; if (t == P) x->moved = 1; }
      else { x->occ = (x->occ & ~bit_[from]) | bit_[q]; x->ps[who] = q; if (x->pt[who] >> 4 != 15) x->pt[who] -= 16; if (t == P) { x->pt[who] |= 8; if (l->promo && ROW(q) == 0) pick = 2 + who; } }
#define SORT() do { for (int a_ = x->ns - 1; a_ > 0 && x->st[a_] < x->st[a_ - 1]; a_--) { u8 z_ = x->st[a_]; x->st[a_] = x->st[a_ - 1]; x->st[a_ - 1] = z_; } } while (0)
      if (kind == FOE) { int e = bd[q] & 15; x->e[e] = GONE; dropWalk(l, x, e, 0); if (who < 0) x->occ &= ~bit_[q]; w += 1.3; did |= TOOK; if (l->stone) { if (x->ns == MS) continue; x->st[x->ns++] = from; SORT(); x->occ |= bit_[from]; } }
      else if (kind == STAT) { int a = bd[q] & 15; for (; a < x->ns - 1; a++) x->st[a] = x->st[a + 1]; x->st[x->ns - 1] = push[i]; SORT(); if (who < 0) x->occ &= ~bit_[q]; x->occ |= bit_[push[i]]; w += .6; did |= PUSHED; }
      else if (kind == CAGE) { int g = bd[q] & 15; x->cg &= ~(1 << g); x->occ &= ~bit_[q]; x->have |= 1 << l->ct[g]; w += 1.3; did |= OPENED; }
      if (x->gm && fights) for (int g = 0; g < l->ng; g++) if (x->gm >> g & 1 && l->gq[g] == q) x->gm &= ~(1 << g), did |= STAR, w += 1.3;
      if (who < 0 && l->promo && t == P && ROW(q) == 0) { w += 1; if (l->promo == 2) x->form = Q, x->have = (x->have & ~1) | 1 << Q, x->moved = 0; else pick = 1; } if (settle(l, x)) did |= BURNT; if (!l->mate && !pick) x->won = done_(l, x); BB b = blocks(l, x);
      int over = x->won && l->run >= 0, bad = 0; if (!over && attacked(l, x, x->at, b)) continue; for (int j = 0; j < l->np && !bad && !over; j++) if (l->pk[j] == BLUE && x->ps[j] != GONE) bad = attacked(l, x, x->ps[j], b); if (bad) continue;
      if (l->mate) { int k = kingOf(l, x); if (k >= 0 && covered(l, x, x->e[k])) { w += 1; rep = answer(l, x); if (!rep) x->won = 1; if (settle(l, x)) did |= BURNT; goto done; } }
      if (!x->won) { int stepped = 0;
        for (int j = 0; j < l->np; j++) if (l->pk[j] == GREEN && x->ps[j] != GONE) { int by = -1, g = x->ps[j]; for (int e = 0; e < l->ne; e++) if (x->e[e] != GONE && sees(RED_[l->et[e]], x->e[e], g, b) && legal(l, x, e, g)) { if (by < 0 || WORTH[l->et[e]] < WORTH[l->et[by]]) by = e, did &= ~TWIN; else if (l->et[e] == l->et[by]) did |= TWIN; }
          if (by >= 0) { bait = 1 + j; landed(l, x, by, g); dropWalk(l, x, by, 255); if (l->et[by] == K) stepped = 1; if (settle(l, x)) did |= BURNT; w += .5; break; } }
        if (l->hunt >= 0 && x->e[l->hunt] != GONE && !stepped) { int e = l->hunt, go = GONE; if (told < 0) told = s->e[e] == GONE ? GONE : chase(l, s, e);
          if (told != GONE && !(x->occ & bit_[told]) && told != x->at) { S z = *x; landed(l, &z, e, told); if (!covered(l, &z, told)) go = told; }
          if (go == GONE && covered(l, x, x->e[e])) for (int c = 0; c < 8 && go == GONE; c++) { int z = nb[CLOCK[c]][x->e[e]]; if (OPEN(z) && !(x->occ & bit_[z]) && z != x->at) { S y = *x; landed(l, &y, e, z); if (!covered(l, &y, z)) go = z; } }
          if (go != GONE) x->occ = (x->occ & ~bit_[x->e[e]]) | bit_[go], x->e[e] = go; }
        int away = 0; for (int k = 0; k < l->nw; k++) { int e = l->we[k]; if (x->e[e] == GONE || x->ph[k] == 255) continue; int last = l->wn[k] - 1, p = e == l->run ? x->ph[k] + 1 : (x->ph[k] + 1) % (2 * last), z = l->wq[k][p <= last ? p : 2 * last - p]; if (!(x->occ & bit_[z]) && z != x->at) x->occ = (x->occ & ~bit_[x->e[e]]) | bit_[z], x->e[e] = z, x->ph[k] = p, away |= e == l->run && p == last; }
        if (settle(l, x)) did |= BURNT; if (l->run >= 0 || l->clear) x->won = done_(l, x); if (away && !x->won) continue; }
      done:
      if (taste && who < 0) w += (h0 - (did & STAR ? 0 : hdist(l, x))) * .9; if (x->won) w = 9; if (!(x->have & 1)) x->moved = 0;
      if (pick > 1 && x->ps[pick - 2] == GONE) pick = 0; if (pick) did |= pick > 1 ? FRIENDUP : YOUUP;
      Meta y = {who + 1, q, rep, bait, did, 0};
#define SAY(v) (mt[n] = y, mt[n].w = (signed char)lrintf(fmaxf(-12, fminf(12, v)) * 10))
      if (pick) { S z = *x; for (int f = 1; f < 5; f++) { out[n] = z; if (pick > 1) out[n].pt[pick - 2] = (z.pt[pick - 2] & 0xf0) | f; else out[n].form = f, out[n].have = (z.have & ~1) | 1 << f, out[n].moved = 0, out[n].won = !l->mate && l->run < 0 && !l->clear && done_(l, &out[n]); SAY(w + (pick == 1 && f == Q ? 1.5f : 0)); n++; } }
      else SAY(w), n++; } }
  for (int t = 0; t < 6; t++) if (t != s->form && s->have >> t & 1 && !kings(l, s, t, s->at)) { out[n] = *s; out[n].form = t; Meta y = {100 + t, s->at, 0, 0, 0, 0}; if (l->mate) { int k = kingOf(l, &out[n]); if (k >= 0 && covered(l, &out[n], out[n].e[k])) { y.rep = answer(l, &out[n]); if (!y.rep) out[n].won = 1; if (settle(l, &out[n])) y.did |= BURNT; } } SAY(.2 + (!taste ? 0 : (fmin(9, formDist(l, s, s->form)) - fmin(9, formDist(l, s, t))) * .5)); n++; }
  return n; }

// Friends that stand between a red piece and you or another friend, as bits.
static int shields(const L *l, const S *x) { int out = 0; BB b = blocks(l, x); for (int j = -1; j < l->np; j++) { int a = j < 0 ? x->at : l->pk[j] == PURPLE ? GONE : x->ps[j]; if (a == GONE) continue;
    for (int e = 0; e < l->ne; e++) if (x->e[e] != GONE && al[x->e[e]][a] & RED_[l->et[e]] & (LINE | DIAG)) { BB z = btw[x->e[e]][a] & b; if (z && !(z & (z - 1))) for (int k = 0; k < l->np; k++) if (bit_[x->ps[k]] == z) out |= 1 << k; } } return out; }

// ---- Reading and writing a level as text (tools/templates.js writes the same)
static int typ(char c) { return strchr(LET, c) - LET; }
static void finish(L *l) { S *s = &l->s0; l->strict = l->mate || l->nl || l->hunt >= 0; for (int i = 0; i < l->np; i++) l->strict |= l->pk[i] == BLUE; s->occ = 0;
  for (int i = l->ne; i < ME; i++) s->e[i] = GONE; for (int i = l->np; i < MP; i++) s->ps[i] = GONE; for (int i = s->ns; i < MS; i++) s->st[i] = GONE;
  for (int i = 1; i < s->ns; i++) for (int j = i; j && s->st[j] < s->st[j - 1]; j--) { u8 z = s->st[j]; s->st[j] = s->st[j - 1]; s->st[j - 1] = z; }
  for (int i = 0; i < ME; i++) s->occ |= bit_[s->e[i]]; for (int i = 0; i < MP; i++) s->occ |= bit_[s->ps[i]]; for (int i = 0; i < MS; i++) s->occ |= bit_[s->st[i]]; for (int i = 0; i < l->nc; i++) if (s->cg >> i & 1) s->occ |= bit_[l->cq[i]]; for (int i = 0; i < l->nl; i++) s->occ |= bit_[l->lq[i]]; }
static int num(void) { int x; if (scanf("%d", &x) != 1) exit(1); return x; }
static int spot(void) { int r = num(), c = num(); return r < 0 ? GONE : r * GW + c; }
static int letter(void) { char t[8]; if (scanf("%7s", t) != 1) exit(1); return typ(*t); }
static int readL(L *l) { int h, w; char m[32]; if (scanf("%d %d", &h, &w) != 2) return 0; memset(l, 0, sizeof *l); geometry(h, w); l->h = h; l->w = w; l->hunt = l->run = -1; l->wall = ~all_; S *s = &l->s0;
  for (int r = 0; r < h; r++) { if (scanf("%31s", m) != 1) exit(1); for (int c = 0; c < w; c++) if (m[c] != '.') l->wall |= bit_[r * w + c]; } s->form = letter(); s->have = 1 << s->form; s->at = spot(); l->exit = spot(); { int goal = num(); l->mate = goal == 1; l->clear = goal == 2; } l->stone = num(); l->promo = num();
  l->ne = num(); for (int i = 0; i < l->ne; i++) { l->et[i] = letter(); s->e[i] = spot(); int way = num(); if (way == 1) l->hunt = i; if (way == 2) l->run = i; int k = num(); if (k) { l->we[l->nw] = i; l->wn[l->nw] = k; for (int j = 0; j < k; j++) l->wq[l->nw][j] = spot(); l->nw++; } }
  l->np = num(); for (int i = 0; i < l->np; i++) { l->pk[i] = num(); l->pt[i] = letter(); s->ps[i] = spot(); int a = num(); s->pt[i] = l->pt[i] | (a > 14 ? 15 : a) << 4; }
  l->nl = num(); for (int i = 0; i < l->nl; i++) l->lt[i] = letter(), l->lq[i] = spot(); s->ns = num(); for (int i = 0; i < s->ns; i++) s->st[i] = spot(); l->nc = num(); for (int i = 0; i < l->nc; i++) l->ct[i] = letter(), l->cq[i] = spot(); s->cg = (1 << l->nc) - 1;
  l->ng = num(); for (int i = 0; i < l->ng; i++) l->gq[i] = spot(); s->gm = (1 << l->ng) - 1; l->locked = num(); finish(l); return 1; }
#define AT(q) ROW(q), COL(q)
static void show(const L *l) { const S *s = &l->s0; printf("{\"map\":["); for (int r = 0; r < l->h; r++) { printf("%s\"", r ? "," : ""); for (int c = 0; c < l->w; c++) putchar(l->wall & bit_[r * l->w + c] ? '#' : '.'); printf("\""); }
  printf("],\"start\":{\"type\":\"%c\",\"at\":[%d,%d]},\"enemies\":[", LET[s->form], AT(s->at)); for (int i = 0; i < l->ne; i++) { printf("%s{\"t\":\"%c\",\"at\":[%d,%d]%s", i ? "," : "", LET[l->et[i]], AT(s->e[i]), i == l->hunt ? ",\"hunt\":true" : ""); for (int k = 0; k < l->nw; k++) if (l->we[k] == i) { printf(",\"patrol\":["); for (int j = 0; j < l->wn[k]; j++) printf("%s[%d,%d]", j ? "," : "", AT(l->wq[k][j])); printf("]"); } printf("}"); }
  printf("],\"pals\":["); for (int i = 0; i < l->np; i++) { printf("%s{\"k\":\"%s\",\"t\":\"%c\",\"at\":[%d,%d]", i ? "," : "", (const char *[]){"green", "blue", "purple"}[l->pk[i]], LET[l->pt[i]], AT(s->ps[i])); if (s->pt[i] >> 4 != 15) printf(",\"left\":%d", s->pt[i] >> 4); printf("}"); }
  printf("],\"cages\":["); for (int i = 0; i < l->nc; i++) printf("%s{\"t\":\"%c\",\"at\":[%d,%d]}", i ? "," : "", LET[l->ct[i]], AT(l->cq[i])); printf("],\"lamps\":["); for (int i = 0; i < l->nl; i++) printf("%s{\"t\":\"%c\",\"at\":[%d,%d]}", i ? "," : "", LET[l->lt[i]], AT(l->lq[i])); printf("],\"statues\":["); for (int i = 0; i < s->ns; i++) printf("%s{\"t\":\"P\",\"at\":[%d,%d]}", i ? "," : "", AT(s->st[i]));
  printf("],\"gems\":["); for (int i = 0; i < l->ng; i++) printf("%s[%d,%d]", i ? "," : "", AT(l->gq[i])); printf("]"); if (l->locked) printf(",\"locked\":true"); if (l->mate) printf(",\"exit\":[-9,-9]}"); else printf(",\"exit\":[%d,%d]}", AT(l->exit)); }
