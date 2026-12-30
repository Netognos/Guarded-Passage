// The template machine for Expert levels. It changes a board bit by bit until the rules of its template hold in EVERY win there
// is, however long, and then makes it as hard as it can. It maps all positions of a board, so nothing here is a guess.
//   forge make you=R red=QBN~ help=bNgNpB [cage=N] [lamp=B] [statue=1] [star=2] [flags=ps] size=9x8 hedge=28 seed=1 secs=60 cap=200000 [from=1]
//        red: ? is any piece that suits the last helper, ~ walks up and down, K hunts you (flag m: checkmate)   help: g green, b blue, p purple, each with its piece
//        flags: p pawns choose their new piece, s captured pieces turn to stone   from=1: go on from a level on stdin
//        into=N: your pawn has to become a knight, in every win
//        tight=1: leave as few open tiles as possible, for a puzzle that will still grow
//        door=1, entry=column: a room of a bigger level, with the gate in the last row or the start in the first one
//   forge rate [positions]   reads levels as text and prints everything it knows about them
//   forge rules [positions]  only the shortest win and the rules, which is quick
#include "rules.c"
#include <sys/mman.h>
static void *big(size_t n) { void *p = mmap(0, n + 64, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS | MAP_NORESERVE, -1, 0); if (p == MAP_FAILED) { fputs("no memory\n", stderr); exit(2); } return p; }
static int LEAST = 4;

// ---- All positions of a level, and all moves between them
typedef struct { u64 to : 26, who : 5 /* 0 you, 1.. a friend, 16+ a change */, bait : 4, did : 8; long long w : 8; } Edge;
static unsigned short *sh; // which friends stand between red and somebody, for every position
static int *par; static u8 *pw; static int firstWin; // how each position was found, and the first win
static S *nd; static u32 *e0; static Edge *ed; static u8 *wn; static int cnt, ned, steps, whole, maxN, maxE; static u64 *tab; static u32 tmask;
#define IDX ((1ull << 26) - 1)
static inline u64 mum(u64 a, u64 b) { BB x = (BB)a * b; return (u64)x ^ (u64)(x >> 64); }
static inline u64 hashOf(const S *s) { const u64 *p = (const u64 *)s; return mum(mum(p[0] ^ 0xa0761d6478bd642full, p[1] ^ 0xe7037ed1a0b428dbull) ^ mum(p[2] ^ 0x8ebc6af09c88c6e3ull, p[3] ^ 0x589965cc75374cc3ull) ^ mum(p[4] ^ 0x1d8e4e27c47d124full, p[5] ^ 0xeb44accab455d165ull), 0x9E3779B97F4A7C15ull); }
static inline int put(const S *x, u64 h) { u64 f = h & ~IDX; for (u32 k = h & tmask;; k = (k + 1) & tmask) { u64 z = tab[k]; if (!z) { tab[k] = f | (cnt + 1); nd[cnt] = *x; wn[cnt] = x->won; return cnt++; } if ((z & ~IDX) == f) { int i = (z & IDX) - 1; if (!memcmp(&nd[i], x, 48)) return i; } } }
// Shortest win, 0: there is none, -1: more than `top` positions. Stops at once when a win is shorter than `early`: whole stays 0.
static int explore(const L *l, int top, int early) {
  static S out[MAXM]; static Meta mt[MAXM]; static u64 hs[MAXM]; fill(l); tmask = 1023; while (tmask < top * 2u) tmask = tmask * 2 + 1; memset(tab, 0, (tmask + 1ull) * 8);
  cnt = ned = steps = whole = 0; put(&l->s0, hashOf(&l->s0)); int depth = 0, end = 1;
  for (int i = 0; i < cnt; i++) { if (i == end) depth++, end = cnt; e0[i] = ned; if (wn[i]) { if (!steps) { steps = depth; firstWin = i; if (depth < early) return steps; } continue; } if (cnt > top || ned > maxE - MAXM) return -1;
    int m = gen(l, &nd[i], out, mt); for (int j = 0; j < m; j++) { hs[j] = hashOf(&out[j]); __builtin_prefetch(&tab[hs[j] & tmask]); }
    for (int j = 0; j < m; j++) { int was = cnt, x = put(&out[j], hs[j]); if (x == was) par[x] = i, pw[x] = mt[j].who < 100 ? mt[j].who : 16; if (x != i) ed[ned++] = (Edge){x, mt[j].who < 100 ? mt[j].who : mt[j].who - 84, mt[j].bait, mt[j].did, mt[j].w}; } }
  e0[cnt] = ned; whole = 1; return steps; }

// ---- Questions about every win there is
#define EACH(v, e) (Edge *e = &ed[e0[v]], *end_ = &ed[e0[v + 1]]; e < end_; e++)
static u8 *dd; static int *qa, *qb; // distances, two lists
static int fewest(int w, int stop) { // fewest moves of piece w in any win (0 is you; 16+: changes into that piece)
  memset(dd, 255, cnt); int n = 1; qa[0] = 0; dd[0] = 0;
  for (int k = 0; n && k < stop; k++) { int m = 0; for (int a = 0; a < n; a++) { int v = qa[a]; if (dd[v] != k) continue; if (wn[v]) return k; for EACH(v, e) { int x = e->to, c = k + (e->who == w); if (dd[x] > c) { dd[x] = c; if (c > k) qb[m++] = x; else qa[n++] = x; } } } int *t = qa; qa = qb; qb = t; n = m; } return stop; }
// How close is a board to needing piece w more often? len[j]: shortest win in which w moves at most j times, or limit + 1 when there is none that short.
static int yard(int n) { return n + 10 + n / 3; }
static int src_; // the position these two start from
static void lengths(int w, int most, int limit, int *len) { for (int j = 0; j <= most; j++) len[j] = limit + 1; memset(dd, 255, cnt); int n = 1; qa[0] = src_ << 4; dd[src_] = 0; int best = most + 1;
  for (int k = 0; n && k <= limit && best; k++) { int m = 0; for (int a = 0; a < n; a++) { int v = qa[a] >> 4, j = qa[a] & 15; if (dd[v] < j) continue; if (wn[v]) { if (j < best) { for (int i = j; i < best && i <= most; i++) len[i] = k; best = j; } continue; } for EACH(v, e) { int x = e->to, c = j + (e->who == w); if (c < best && c < dd[x]) { dd[x] = c; qb[m++] = x << 4 | c; } } } int *t = qa; qa = qb; qb = t; n = m; } }
// Fewest times you go from one group of pieces to another in any win. group[who] says in which of g groups each piece is.
static int switches(const u8 *group, int g) { memset(dd, 255, (size_t)cnt * g); int n = 0; for (int i = 0; i < g; i++) qa[n++] = i, dd[i] = 0;
  for (int k = 0; n && k < 250; k++) { int m = 0; for (int a = 0; a < n; a++) { int z = qa[a]; if (dd[z] != k) continue; int v = z / g, p = z % g; if (wn[v]) return k; for EACH(v, e) { int w = e->who > 15 ? group[0] : group[e->who], x = e->to * g + w, c = k + (w != p); if (dd[x] > c) { dd[x] = c; if (c > k) qb[m++] = x; else qa[n++] = x; } } } int *t = qa; qa = qb; qb = t; n = m; } return 250; }
static int handovers(int np) { u8 g[17] = {0}; for (int i = 0; i <= np; i++) g[i] = i; return switches(g, np + 1); }
static int split(int np) { int k = np + 1, best = 250; u8 g[17] = {0}; if (k < 3) return handovers(np); // the easiest way to split the pieces into two equal groups
  for (int m = 1; m < 1 << k; m += 2) { int c = __builtin_popcount(m); if (c != k / 2 && c != k - k / 2) continue; for (int i = 0; i < k; i++) g[i] = m >> i & 1; int s = switches(g, 2); if (s < best) best = s; } return best; }
// Jobs: bit j is set when there is a win that never does job j.
static int INTO = 0; // into=N: your pawn has to become a knight in every win
static u32 *rm; static void screens(const L *l) { for (int i = 0; i < cnt; i++) sh[i] = shields(l, &nd[i]); }
static u32 jobOf(const L *l, const Edge *e) { u32 j = 0, shield = sh[e->to]; for (int i = 0; i < l->np; i++) { if (l->pk[i] == GREEN ? e->bait == i + 1 : l->pk[i] == PURPLE ? shield >> i & 1 : (shield >> i & 1) || (e->who == i + 1 && e->did & (TOOK | PUSHED | STAR))) j |= 1u << i; if (l->promo && l->pt[i] == P && e->who == i + 1 && e->did & FRIENDUP) j |= 1u << (10 + i); }
  if (e->did & BURNT) j |= 1u << 20; if (e->did & PUSHED) j |= 1u << 21; if (e->did & YOUUP && (!INTO || nd[e->to].form == INTO)) j |= 1u << 22; if (e->who > 15) for (int i = 0; i < l->nc; i++) if (l->ct[i] == e->who - 16) j |= 1u << (23 + i); return j; }
static u32 avoidable(const L *l, u32 all) { memset(rm, 0, sizeof(u32) * cnt); int n = 1; qa[0] = 0; rm[0] = all; u32 out = 0; u8 *in = dd; memset(in, 0, cnt); in[0] = 1; int head = 0; // round queue over qa
  for (int left = 1; left;) { int v = qa[head]; head = head + 1 == cnt + 1 ? 0 : head + 1; left--; in[v] = 0; u32 a = rm[v]; if (wn[v]) { out |= a; continue; } for EACH(v, e) { u32 b = a & ~jobOf(l, e); if (b & ~rm[e->to]) { rm[e->to] |= b; if (!in[e->to]) { in[e->to] = 1; int t = head + left; if (t > cnt) t -= cnt + 1; qa[t] = e->to; left++; } } } } return out; }
static int without(const L *l, u32 job, int limit) { memset(dd, 0, cnt); int n = 1; qa[0] = src_; dd[src_] = 1; for (int k = 0; n && k <= limit; k++) { int m = 0; for (int a = 0; a < n; a++) { int v = qa[a]; if (wn[v]) return k; for EACH(v, e) if (!dd[e->to] && !(jobOf(l, e) & job)) dd[e->to] = 1, qb[m++] = e->to; } int *t = qa; qa = qb; qb = t; n = m; } return limit + 1; } // shortest win that never does this job

// ---- The way to a win from every position
#define LOST (1 << 20)
static int *far_, *rin; static u32 *rfrom; // rfrom: where a move came from, and who made it (from bit 26)
#define SRC ((1u << 26) - 1)
static void toWin(void) { memset(rin, 0, sizeof(int) * (cnt + 2)); for (int e = 0; e < ned; e++) rin[ed[e].to + 2]++; for (int i = 0; i < cnt; i++) rin[i + 2] += rin[i + 1]; for (int v = 0; v < cnt; v++) for EACH(v, e) rfrom[rin[e->to + 1]++] = v | (u32)(e->who > 15 ? 16 : e->who) << 26;
  int a = 0, b = 0; for (int i = 0; i < cnt; i++) { far_[i] = wn[i] ? 0 : LOST; if (wn[i]) qa[b++] = i; } while (a < b) { int v = qa[a++]; for (int e = rin[v]; e < rin[v + 1]; e++) { int x = rfrom[e] & SRC; if (far_[x] == LOST) far_[x] = far_[v] + 1, qa[b++] = x; } } }

// ---- Parts and their order. Things that can't be undone (a piece taken, a bait gone, a cage opened, a star picked up, a pawn
// promoted) and that happen in every win are the parts of a puzzle. first[b] holds the parts that always come before b.
typedef struct { int n, chain, tempt; } Parts; static u32 mustDo, before_[32];
static u32 eventsOf(const L *l, const S *s) { u32 e = 0; for (int i = 0; i < l->ne; i++) e |= (u32)(s->e[i] == GONE) << i; for (int i = 0; i < l->np; i++) e |= (u32)(s->ps[i] == GONE) << (8 + i); e |= (u32)(((1 << l->nc) - 1) & ~s->cg) << 18 | (u32)(((1 << l->ng) - 1) & ~s->gm) << 22; if (l->promo && l->s0.form == P && !(s->have & 1)) e |= 1u << 28; for (int i = 0, k = 29; i < l->np && k < 31; i++) if (l->promo && l->pt[i] == P) { if (s->ps[i] == GONE || (s->pt[i] & 7) != P) e |= 1u << k; k++; } return e; }
static Parts parts(const L *l) { u32 must = ~0u, okBefore[32], lostBefore[32]; memset(okBefore, 0, sizeof okBefore); memset(lostBefore, 0, sizeof lostBefore); Parts p = {0, 0, 0}; for (int v = 0; v < cnt; v++) if (wn[v]) must &= eventsOf(l, &nd[v]); if (must == ~0u) return p; mustDo = must;
  for (int v = 0; v < cnt; v++) { u32 e = eventsOf(l, &nd[v]), done = e & must, not_ = must & ~e; if (!done || !not_) continue; u32 *to = far_[v] < LOST ? okBefore : lostBefore; for (u32 z = done; z; z &= z - 1) to[__builtin_ctz(z)] |= not_; }
  // a comes before b when no position that can still be won has b without a. Things that always happen together count once.
  u32 same = 0; for (int b = 0; b < 32; b++) { before_[b] = 0; if (must >> b & 1) for (int a = 0; a < 32; a++) if (a != b && must >> a & 1 && !(okBefore[b] >> a & 1)) before_[b] |= 1u << a; }
  for (int b = 0; b < 32; b++) for (int a = 0; a < b; a++) if (before_[b] >> a & 1 && before_[a] >> b & 1) same |= 1u << b;
  int len[32] = {0}; for (int k = 0; k < 32; k++) for (int b = 0; b < 32; b++) if (must >> b & 1 && !(same >> b & 1)) { int m = 0; for (int a = 0; a < 32; a++) if (before_[b] >> a & 1 && !(same >> a & 1) && !(before_[a] >> b & 1) && len[a] > m) m = len[a]; len[b] = m + 1; }
  for (int b = 0; b < 32; b++) if (must >> b & 1 && !(same >> b & 1)) { p.n++; if (len[b] > p.chain) p.chain = len[b]; for (int a = 0; a < 32; a++) if (before_[b] >> a & 1 && !(same >> a & 1) && !(before_[a] >> b & 1) && lostBefore[b] >> a & 1) p.tempt++; } return p; }

// ---- Tempting decisions. Positions you can go back and forth between are one situation. Leaving it for good is a decision. It is
// tempting when it takes a piece, opens a cage, picks up a star or gives you new room. effort: how many situations you go through
// when you try the tempting decisions first and only see that one was wrong when nothing is left. trap: a tempting decision that
// loses, but only shows it two or more situations later. quiet: a decision where nothing tempting is right.
typedef struct { int decisions, traps, quiet; double effort; } Hum;
typedef struct { BB room; u8 win, reds, cg, gm, goal; int first, n, dec, trap, quiet; float lose, eff; } Sit; static Sit *sit; static int *comp, *low, *num_, *stk, *cs, *cur_, *mem, *seen_;
static Hum human(const L *l) { memset(num_, 0, sizeof(int) * cnt); int t = 0, sp = 0, cp = 0, nc = 0; u8 *on = dd; memset(on, 0, cnt);
  cs[cp++] = 0; num_[0] = low[0] = ++t; stk[sp++] = 0; on[0] = 1; cur_[0] = e0[0];
  while (cp) { int v = cs[cp - 1]; if (cur_[v] < e0[v + 1]) { int w = ed[cur_[v]++].to; if (!num_[w]) { num_[w] = low[w] = ++t; stk[sp++] = w; on[w] = 1; cur_[w] = e0[w]; cs[cp++] = w; } else if (on[w] && num_[w] < low[v]) low[v] = num_[w]; }
    else { cp--; if (cp && low[v] < low[cs[cp - 1]]) low[cs[cp - 1]] = low[v]; if (low[v] == num_[v]) { int w; do { w = stk[--sp]; on[w] = 0; comp[w] = nc; } while (w != v); nc++; } } }
  memset(sit, 0, sizeof(Sit) * nc); for (int i = 0; i < cnt; i++) { Sit *c = &sit[comp[i]]; const S *s = &nd[i]; c->n++; c->room |= bit_[s->at]; int r = 0; for (int e = 0; e < l->ne; e++) r += s->e[e] != GONE; c->reds = r; c->cg = s->cg; c->gm = s->gm; c->goal |= s->won; }
  for (int c = 0, a = 0; c < nc; c++) sit[c].first = a, a += sit[c].n, sit[c].n = 0; for (int i = 0; i < cnt; i++) { Sit *c = &sit[comp[i]]; mem[c->first + c->n++] = i; } memset(seen_, 0, sizeof(int) * nc);
  for (int c = 0; c < nc; c++) { Sit *u = &sit[c]; if (u->goal) { u->win = 1; continue; } double wrong = 0, bestT = 1e18, bestQ = 1e18; int nT = 0, wT = 0, nQ = 0, wQ = 0, bt = -1, bq = -1; // numbers run backwards: what a situation leads to has a lower number
    for (int a = u->first; a < u->first + u->n; a++) for EACH(mem[a], e) { int d = comp[e->to]; if (d == c || seen_[d] == c + 1) continue; seen_[d] = c + 1; Sit *v = &sit[d]; int tempting = v->goal || v->reds < u->reds || v->cg != u->cg || v->gm != u->gm || (v->room & ~u->room) != 0;
        if (tempting) nT++; else nQ++; if (v->win) { if (tempting) { wT++; if (v->eff < bestT) bestT = v->eff, bt = d; } else { wQ++; if (v->eff < bestQ) bestQ = v->eff, bq = d; } } else if (tempting) wrong += v->lose; }
    if (!wT && !wQ) { u->lose = fmin(1 + wrong, 200); continue; } u->win = 1; Sit *v = &sit[wT ? bt : bq]; u->eff = wT ? 1 + wrong / (wT + 1) + bestT : 1 + wrong + (nQ + 1.) / (wQ + 1) + bestQ;
    u->dec = v->dec + 1; u->trap = v->trap + (nT > wT && wrong / (nT - wT) >= 2); u->quiet = v->quiet + !wT; }
  Sit *u = &sit[comp[0]]; return (Hum){u->dec, u->trap, u->quiet, u->eff}; }

// ---- Two simulated players
static u64 rs; static int rnd(int n) { rs ^= rs << 13; rs ^= rs >> 7; rs ^= rs << 17; return (int)((rs >> 20) % n); } static double uni(void) { return rnd(1 << 30) / (double)(1 << 30); }
static int *been; static float ex_[256], fade[13];
// Jarusek and Pelanek's model of a person: walks from position to position, never into a lost one, and leans towards the goal
// more the closer it is (their bonus is 25). Returns the average number of moves.
static double wanderer(int games, long cut) { u64 keep = rs; rs = 88172645463325252ull; double tot = 0; for (int g = 0; g < games; g++) { long n = 0; int v = 0; while (far_[v] && n < cut) { double t = 0; static float p[MAXM]; int m = 0, d = far_[v]; for EACH(v, e) p[m++] = t += far_[e->to] >= LOST ? 0 : far_[e->to] < d ? d + 25 : d; double z = uni() * t; int j = 0; while (j < m - 1 && p[j] < z) j++; v = ed[e0[v] + j].to; n++; } tot += log(n + 1.); } rs = keep; return exp(tot / games); }
// Somebody who knows every rule and pattern but not the solution: likes natural moves, looks for new positions, sees a win that is
// SIGHT moves away, walks into traps, and starts again after noticing. Returns the average number of moves tried.
#define SIGHT 5
static double solver(int games, long cut) { u64 keep = rs; rs = 88172645463325252ull; double tot = 0; if (!ex_[0]) { for (int i = 0; i < 256; i++) ex_[i] = exp(fmin((signed char)i / 10., 2.5)); for (int i = 0; i < 13; i++) fade[i] = exp(-.5 * i); }
  for (int g = 0; g < games; g++) { long n = 0; int v = 0, back = -1; memset(been, 0, sizeof(int) * cnt); while (far_[v] > SIGHT && n < cut) { int m = e0[v + 1] - e0[v]; n++; if (!m || (far_[v] == LOST && rnd(100) < 12)) { v = 0; back = -1; continue; }
      static float p[MAXM]; float t = 0; int j = 0; for EACH(v, e) { int x = e->to, b = been[x]; float w = ex_[(u8)e->w] * fade[b > 12 ? 12 : b]; if (x == back) w *= .1f; if (far_[x] < far_[v]) w *= 1.6f; p[j++] = t += w; } float z = uni() * t; j = 0; while (j < m - 1 && p[j] < z) j++; back = v; v = ed[e0[v] + j].to; been[v]++; } tot += log(n + 1.); } rs = keep; return exp(tot / games); }

// ---- One shortest win, the most natural one. against: moves that take a piece further away from the tile where it ends up.
// choice: per step, how many safe moves there are for each one that makes progress (in doublings).
typedef struct { u8 who, to, piece; } Step; static Step plan[250]; static u32 pjobs; static int nplan, guess_, against, again_, narrow_; static double choice_; // again_: moves back to a tile where that piece has been
static int walkDist(const L *l, int t, int a, int b) { if (a == b) return 0; static int d[128], todo[128]; memset(d, -1, sizeof d); int x = 0, y = 0; d[a] = 0; todo[y++] = a; while (x < y) { int z = todo[x++]; for (int i = t == B ? 4 : 0; i < (t == R ? 4 : 8); i++) for (int q = t == N ? kn[i][z] : nb[i][z]; q != GONE && !(l->wall & bit_[q]); q = nb[i][q]) { if (d[q] < 0) { d[q] = d[z] + 1; if (q == b) return d[q]; todo[y++] = q; } if (t == N || t == K) break; } } return 99; }
static void route(const L *l) { static S out[MAXM]; static Meta mt[MAXM]; static u8 type[250], from[250]; int v = 0; pjobs = 0; nplan = guess_ = against = again_ = 0; choice_ = 0; BB was_[17]; was_[0] = bit_[nd[0].at]; for (int i = 0; i < l->np; i++) was_[i + 1] = bit_[nd[0].ps[i]]; while (far_[v] && nplan < 249) { Edge *b = 0; int good = 0; for EACH(v, e) if (far_[e->to] == far_[v] - 1) { good++; if (!b || e->w > b->w) b = e; } choice_ += log2((double)(e0[v + 1] - e0[v]) / good); pjobs |= jobOf(l, b);
    int m = gen(l, &nd[v], out, mt); for (int a = 0; a < m; a++) if (!memcmp(&out[a], &nd[b->to], 48)) { if (mt[a].rep > 1 || mt[a].did & TWIN) guess_ = 1; int w = mt[a].who; from[nplan] = w ? w < 100 ? nd[v].ps[w - 1] : 0 : nd[v].at; type[nplan] = w ? w < 100 ? nd[v].pt[w - 1] & 7 : 0 : nd[v].form;
      if (w < 17) { if (was_[w] & bit_[mt[a].to]) again_++; was_[w] |= bit_[mt[a].to]; } plan[nplan++] = (Step){w, mt[a].to, mt[a].did & FRIENDUP ? nd[b->to].pt[w - 1] & 7 : mt[a].did & YOUUP ? nd[b->to].form : 9}; break; } v = b->to; }
  narrow_ = 0; for (int i = 0; i <= l->np; i++) narrow_ += __builtin_popcountll((u64)was_[i]) + __builtin_popcountll((u64)(was_[i] >> 64)) < 4; // pieces that see fewer than three new tiles
  if (nplan) choice_ /= nplan; int last[17]; memset(last, -1, sizeof last); for (int i = 0; i < nplan; i++) if (plan[i].who < 16) last[plan[i].who] = plan[i].to; for (int i = 0; i < nplan; i++) if (plan[i].who < 16 && type[i] != P) against += walkDist(l, type[i], plan[i].to, last[plan[i].who]) > walkDist(l, type[i], from[i], last[plan[i].who]); }

// ---- How hard is it for a person who knows all the rules and patterns? 0 to about 10.
// Every part is scaled so that 10 is as hard as levels get. The weights are how well each part ranked puzzles by the time people
// needed (Spearman, Jarusek and Pelanek 2010, Sokoban): split .82, hand-overs .74, moves against the grain .69, wandering .66, length .47.
// The solver and the traps come from studies of chess problems, without a number there: .7 is our own choice.
enum { NPART = 7 }; static const double WEIGHT[NPART] = {.82, .74, .69, .66, .47, .70, .70};
typedef struct { int S, least[MP + 1], sum, missing, jobs, extra, hand, split, idle, positions, ok, full, against, again, narrow; u32 lazy; double wander, solve, D, part[NPART], choice, credit, near_, bonus, v; Hum h; Parts p; } F;
static void grade(F *f) { double *p = f->part; p[0] = f->split / 1.6; p[1] = f->hand / 2.2; p[2] = f->against / 1.2; p[3] = (log2(f->wander + 1) - 5) / 1.1; p[4] = f->S / 5.; p[5] = log2(f->solve + 1) / 1.8; p[6] = log2(f->h.effort + 1) * .5 + f->h.traps + .5 * f->h.quiet;
  double t = 0, w = 0; for (int i = 0; i < NPART; i++) p[i] = fmax(0, fmin(p[i], 12)), t += WEIGHT[i] * p[i], w += WEIGHT[i]; f->D = t / w; }

// ---- The rules of a template. They have to hold in every win there is.
static F now; static int lim = 60000, soft = 30000, BLOCK = 0; static double floor_ = -1e9;
static u32 allJobs(const L *l) { u32 j = 0; for (int i = 0; i < l->np; i++) { j |= 1u << i; if (l->promo && l->pt[i] == P) j |= 1u << (10 + i); } if (l->nl) j |= 1u << 20; if (l->s0.ns) j |= 1u << 21; if (l->promo && l->s0.form == P) j |= 1u << 22; for (int i = 0; i < l->nc; i++) j |= 1u << (23 + i); return j; }
// A blue partner that has to move is needed, also when all it does is get out of the way; it is only nicer when it does more.
// Purple has to block in every win where blocking is the theme, and in the shortest win everywhere else.
static u32 niceJobs(const L *l) { u32 j = 0; for (int i = 0; i < l->np; i++) if (l->pk[i] == BLUE || (l->pk[i] == PURPLE && !BLOCK)) j |= 1u << i; return j; }
static int fairStart(const L *l) { const S *s = &l->s0; BB b = blocks(l, s); if (attacked(l, s, s->at, b)) return 0; for (int i = 0; i < l->np; i++) if (l->pk[i] != PURPLE && attacked(l, s, s->ps[i], b)) return 0; if (l->mate && covered(l, s, s->e[kingOf(l, s)])) return 0; S x = *s; return !settle(l, &x); }
static int idleReds(const L *l, int S_) { int n = 0; TASTE = 0; for (int i = 0; i < l->ne; i++) if (!(l->mate && l->et[i] == K)) { L m = *l; m.s0.e[i] = GONE; dropWalk(l, &m.s0, i, 0); if (i == l->hunt) m.hunt = -1; finish(&m); m.strict = l->strict; int s = explore(&m, lim * 2, S_); n += s >= S_ && whole; } TASTE = 1; return n; }
// What a board is worth while searching: first the rules, then how hard it is, how much there is to choose, and no walking up and down.
static void worth(F *f, int k) { int fit = 6 * k + 6; double v = 10 * f->credit + f->near_ - 16 * f->jobs - 5 * f->extra + .3 * fmin(f->S, fit) - 1.5 * fmax(0, f->S - fit) - 5 * fmax(0, log2((double)f->positions / (f->ok ? soft : soft / 4))) + fmin(f->hand, 16);
  for (int w = 0; w < k; w++) v += .6 * fmin(3, fmax(0, f->least[w] - LEAST)); f->bonus = 0;
  if (f->full) f->bonus = 25 + 9 * f->D + 1.5 * fmin(fmax(0, f->hand - .5 * fmax(0, f->again - 4)), 18) + 2 * fmin(f->p.chain, 10) + fmin(f->p.tempt, 10) + 2 * fmin(f->h.traps, 6) + 7 * f->choice - 4 * fmax(0, f->again - 4) - 8 * f->narrow - .8 * fmax(0, f->S - 2 * f->hand - 6); f->v = v + f->bonus; }
// Everything about one level. deep: with exact numbers, for a report.
static F judge(const L *l, int deep) { F f; memset(&f, 0, sizeof f); f.v = -1000; if (!fairStart(l)) return f; int k = l->np + 1; src_ = 0; f.S = explore(l, lim, 0); f.positions = cnt; if (f.S <= 0 || !whole) { f.v = f.S ? -400 : -300; return f; }
  for (int w = 0; w < k; w++) { int a = f.least[w] = fewest(w, deep ? 60 : 12); f.sum += a < LEAST ? a : LEAST; } f.missing = LEAST * k - f.sum; f.credit = f.sum; screens(l); f.lazy = avoidable(l, allJobs(l)); f.jobs = __builtin_popcount(f.lazy & ~niceJobs(l)); f.hand = handovers(l->np); f.full = 1;
  toWin(); route(l); if (guess_) f.jobs++; for (int i = 0; i < l->np; i++) if (!(pjobs >> i & 1)) { if (l->pk[i] == PURPLE) f.jobs++; else f.extra++; }
  f.against = against; f.again = again_; f.narrow = narrow_; f.choice = choice_; f.p = parts(l); f.h = human(l); f.split = deep || k < 7 ? split(l->np) : f.hand * .6; f.wander = deep ? wanderer(60, 300000) : wanderer(12, 20000); f.solve = deep ? solver(24, 300000) : solver(8, 40000); grade(&f); f.ok = !f.missing && !f.jobs; worth(&f, k); return f; }

// ---- Boards
typedef struct { BB wall; u8 me, ex, e[ME], wd[ME], wl[ME], p[MP], c[MC], la[ML], st[MS], g[MG]; } Bd;
static L T; static int NST, hedge = 25, grows; static BB fresh_; static int old_[7]; // when growing: the new tiles, and how many pieces of each kind were there before
static int cell(void) { if (grows && rnd(3)) for (int i = 0; i < 40; i++) { int q = rnd(GH * GW); if (fresh_ >> q & 1) return q; } return rnd(GH * GW); }
static int beside(int q) { int z = nb[rnd(8)][q]; return z == GONE ? q : z; }
static int DOOR = 0, ENTRY = -1; // a room of a bigger level: the gate in the last row, the start in the first one, in column ENTRY
static int home(void) { return ENTRY >= 0 ? ENTRY : T.s0.form == P ? (GH - 1 - rnd(2)) * GW + rnd(GW) : cell(); } // a pawn starts at the bottom
// A tile for a helper where it has room for a walk, but not the whole garden: that keeps the number of positions down.
static int inSight(const Bd *g, int q, BB b) { for (int i = 0; i < T.ne; i++) if (sees(RED_[T.et[i]], g->e[i], q, b)) return 1; return 0; }
static BB danger(const Bd *g) { BB b = g->wall, out = 0; for (int i = 0; i < T.ne; i++) b |= bit_[g->e[i]]; for (int q = 0; q < GH * GW; q++) if (inSight(g, q, b)) out |= bit_[q]; return out; }
static int roomFor(int t, int q, BB wall, BB red) { static int todo[128]; BB seen = bit_[q]; int a = 0, b = 1; todo[0] = q; if (t == P) return 6; while (a < b) { int x = todo[a++]; for (int i = t == B ? 4 : 0; i < (t == R ? 4 : 8); i++) for (int z = t == N ? kn[i][x] : nb[i][x]; z != GONE && !(wall & bit_[z]); z = nb[i][z]) { if (!((seen | red) & bit_[z])) seen |= bit_[z], todo[b++] = z; if (t == N || t == K) break; } } return b; }
static int pocket(int t, int purple, const Bd *g, BB red) { int q = cell(), most = T.np > 6 ? 7 : T.np > 5 ? 8 : T.np > 4 ? 10 : 13; if (purple) red = 0; for (int i = 0; i < 80; i++) { int z = cell(); if ((g->wall | red) & bit_[z]) continue; int n = roomFor(t, z, g->wall, red); if (n > 4 && n < most) return z; q = z; } return q; }
static Bd scratch(void) { Bd g; memset(&g, 0, sizeof g); int thick = hedge + rnd(T.np > 5 ? 20 : 15); for (int q = 0; q < GH * GW; q++) if (rnd(100) < thick) g.wall |= bit_[q]; for (int i = 0; i < ME; i++) g.e[i] = cell(), g.wd[i] = rnd(4), g.wl[i] = 3 + rnd(2); BB red = danger(&g); for (int i = 0; i < 60; i++) if (g.me = home(), !(red & bit_[g.me]) && (T.np < 5 || roomFor(T.s0.form, g.me, g.wall, red) < 12)) break; g.wall &= ~bit_[g.me]; g.ex = DOOR ? (GH - 1) * GW + rnd(GW) : cell(); for (int i = 0; i < MP; i++) g.p[i] = i < T.np ? pocket(T.pt[i], T.pk[i] == PURPLE, &g, red) : cell(); for (int i = 0; i < MC; i++) g.c[i] = cell(); for (int i = 0; i < ML; i++) g.la[i] = cell(); for (int i = 0; i < MS; i++) g.st[i] = cell(); for (int i = 0; i < MG; i++) g.g[i] = cell(); return g; }
static int build(const Bd *g, L *l) { *l = T; S *s = &l->s0; BB used = 0, open = 0;
#define PUT(q) ({ int q_ = q; if (used & bit_[q_]) return 0; used |= bit_[q_]; q_; })
  s->at = PUT(g->me); l->exit = GONE; if (!T.mate) l->exit = PUT(g->ex); for (int i = 0; i < T.ne; i++) s->e[i] = PUT(g->e[i]); for (int i = 0; i < T.np; i++) s->ps[i] = PUT(g->p[i]), s->pt[i] = 0xf0 | T.pt[i]; for (int i = 0; i < T.nc; i++) l->cq[i] = PUT(g->c[i]); for (int i = 0; i < T.nl; i++) l->lq[i] = PUT(g->la[i]); for (int i = 0; i < NST; i++) s->st[i] = PUT(g->st[i]); for (int i = 0; i < T.ng; i++) l->gq[i] = PUT(g->g[i]);
  for (int k = 0; k < T.nw; k++) { int e = T.we[k], q = g->e[e]; l->wn[k] = g->wl[e]; l->wq[k][0] = q; for (int j = 1; j < g->wl[e]; j++) { q = nb[g->wd[e]][q]; if (q == GONE || used & bit_[q]) return 0; open |= bit_[q]; l->wq[k][j] = q; } }
  if (s->form == P && T.promo && !T.mate && ROW(l->exit) < ROW(s->at)) return 0; // the gate is never above your pawn, so it has to promote
  if ((DOOR && ROW(l->exit) != GH - 1) || (ENTRY >= 0 && s->at != ENTRY)) return 0;
  s->ns = NST; s->cg = (1 << T.nc) - 1; s->gm = (1 << T.ng) - 1; l->wall = (~all_ | g->wall) & ~used & ~open; finish(l); return 1; }
// A smaller level on a bigger board, with random tiles for everything new.
static Bd boardOf(const L *l, int dr) { Bd g = scratch(); int up = dr * GW; g.wall &= fresh_; g.wall |= (l->wall & (((BB)1 << (l->h * GW)) - 1)) << up; const S *s = &l->s0; g.me = s->at + up; if (!l->mate) g.ex = l->exit + up; for (int i = 0; i < l->ne; i++) g.e[i] = s->e[i] + up; for (int k = 0; k < l->nw; k++) { int e = l->we[k]; g.wl[e] = l->wn[k]; for (int d = 0; d < 8; d++) if (nb[d][l->wq[k][0]] == l->wq[k][1]) g.wd[e] = d; }
  for (int i = 0; i < l->np; i++) g.p[i] = s->ps[i] + up; for (int i = 0; i < l->nc; i++) g.c[i] = l->cq[i] + up; for (int i = 0; i < l->nl; i++) g.la[i] = l->lq[i] + up; for (int i = 0; i < s->ns; i++) g.st[i] = s->st[i] + up; for (int i = 0; i < l->ng; i++) g.g[i] = l->gq[i] + up;
  for (int i = l->np; i < T.np; i++) g.p[i] = pocket(T.pt[i], T.pk[i] == PURPLE, &g, danger(&g)); return g; } // new helpers get a small place of their own

// ---- Changes
static int CUTS = 45, nshort[2]; static BB path_, shorts[2][16]; // tiles of the shortest win, and of the shortcuts: [0] on the board being looked at, [1] on the current one
static int hot(void) { if (path_ && rnd(2)) for (int i = 0; i < 30; i++) { int q = rnd(GH * GW); if (path_ >> q & 1) return rnd(3) ? q : beside(q); } return cell(); }
// Close a tile that a shortcut needs: with a hedge, or by letting a red piece look at it.
static Bd cut(Bd g) { BB b = shorts[1][rnd(nshort[1])]; int q = -1; for (int i = 0; i < 200 && q < 0; i++) { int z = rnd(GH * GW); if (b >> z & 1) q = z; } if (q < 0) return g;
  if (rnd(5) < 3) { g.wall |= bit_[q]; if (!rnd(3)) g.wall &= ~bit_[beside(q)]; return g; } int e = rnd(T.ne); for (int i = 0; i < 60; i++) { int z = rnd(GH * GW); if (sees(RED_[T.et[e]], z, q, g.wall)) { g.e[e] = z; break; } } return g; }
static Bd change(Bd g, int n) { if (!n && nshort[1] && rnd(100) < CUTS) { g = cut(g); n = rnd(3); if (!n) return g; } if (!n) { n = rnd(100); n = n < 45 ? 1 : n < 75 ? 2 : n < 90 ? 3 : 4 + rnd(3); }
  for (int i = 0; i < n; i++) { int k = rnd(32), near_ = rnd(2);
#define MOVE(x) (x = near_ ? beside(x) : cell())
#define WHICH(n, o) (grows && rnd(3) && (n) > old_[o] ? old_[o] + rnd((n) - old_[o]) : rnd(n))
#define SWAP(x, y) do { u8 t_ = x; x = y; y = t_; } while (0)
    if (k < 10) g.wall ^= bit_[hot()]; else if (k < 12) { int q = hot(), z = beside(q); BB a = bit_[q], b = bit_[z]; if (!(g.wall & a) != !(g.wall & b)) g.wall ^= a | b; } else if (k < 17) { int j = WHICH(T.ne, 0); MOVE(g.e[j]); }
    else if (k < 20 && T.np) { int w[MP], m = 0; for (int j = 0; j < T.np; j++) if (now.least[j + 1] < LEAST || now.lazy >> j & 1) w[m++] = j; int j = m && rnd(3) ? w[rnd(m)] : WHICH(T.np, 1); g.p[j] = rnd(2) ? pocket(T.pt[j], T.pk[j] == PURPLE, &g, danger(&g)) : cell(); }
    else if (k == 20) g.me = home(); else if (k == 21 && !T.mate) MOVE(g.ex);
    else if (k == 22 && T.nc) { int j = WHICH(T.nc, 2); MOVE(g.c[j]); } else if (k == 23 && T.nl) { int j = WHICH(T.nl, 3); MOVE(g.la[j]); } else if (k == 24 && NST) { int j = WHICH(NST, 4); MOVE(g.st[j]); } else if (k == 25 && T.ng) { int j = WHICH(T.ng, 5); MOVE(g.g[j]); }
    else if (k == 26 && T.nw) { int j = T.we[rnd(T.nw)]; if (rnd(2)) g.wd[j] = rnd(4); else g.wl[j] = 2 + rnd(4); } else if (k == 27) { int a = rnd(T.ne), b = rnd(T.ne); SWAP(g.e[a], g.e[b]); }
    else if (k == 28 && T.np) { int a = rnd(T.np), b = rnd(T.np); SWAP(g.p[a], g.p[b]); } else if (k == 29 && T.np) { int a = rnd(T.ne), b = rnd(T.np); SWAP(g.e[a], g.p[b]); } else g.wall ^= bit_[hot()]; } return g; }

// ---- Every position as a start. One map of a board says for each position in it how often every piece has to move, which jobs
// can be skipped and how often you change pieces, over all wins from there. The best position becomes the new start.
static u8 *few, *hv; static u32 *jb, *ej; static int *up_; enum { FAR = 12 };
static void fewestBack(u8 *d, int w) { memset(d, FAR, cnt); int n = 0; for (int i = 0; i < cnt; i++) if (wn[i]) d[i] = 0, qa[n++] = i;
  for (int k = 0; n && k < FAR; k++) { int m = 0; for (int a = 0; a < n; a++) { int v = qa[a]; if (d[v] != k) continue; for (int e = rin[v]; e < rin[v + 1]; e++) { u32 z = rfrom[e]; int x = z & SRC, c = k + ((z >> 26) == w); if (d[x] > c) { d[x] = c; if (c > k) qb[m++] = x; else qa[n++] = x; } } } int *t = qa; qa = qb; qb = t; n = m; } }
static void jobsBack(const L *l, u32 all) { for (int e = 0; e < ned; e++) ej[e] = ~jobOf(l, &ed[e]); for (int i = 0; i < cnt; i++) jb[i] = wn[i] ? all : 0;
  for (int more = 1, up = 0; more; up = !up) { more = 0; for (int i = 0; i < cnt; i++) { int v = up ? i : cnt - 1 - i; if (wn[v]) continue; u32 a = jb[v]; for (u32 e = e0[v]; e < e0[v + 1]; e++) a |= jb[ed[e].to] & ej[e]; if (a != jb[v]) jb[v] = a, more = 1; } } }
static void handBack(int k) { memset(hv, 250, (size_t)cnt * k); int n = 0; for (int i = 0; i < cnt; i++) if (wn[i]) for (int p = 0; p < k; p++) hv[i * k + p] = 0, qa[n++] = i * k + p;
  for (int c = 0; n && c < 60; c++) { int m = 0; for (int a = 0; a < n; a++) { int z = qa[a]; if (hv[z] != c) continue; int x = z / k, w = z % k; for (int e = rin[x]; e < rin[x + 1]; e++) { u32 y = rfrom[e]; int u = y >> 26; if ((u > 15 ? 0 : u) != w) continue; u8 *h = &hv[(size_t)(y & SRC) * k]; if (h[w] > c) { h[w] = c; qa[n++] = (y & SRC) * k + w; for (int p = 0; p < k; p++) if (h[p] > c + 1) h[p] = c + 1, qb[m++] = (y & SRC) * k + p; } } } int *t = qa; qa = qb; qb = t; n = m; } }
static int fresh(const L *l, const S *s) { const S *a = &l->s0; if (ENTRY >= 0 && s->at != ENTRY) return 0; if (s->won || s->form != a->form || s->have != a->have || s->cg != a->cg || s->gm != a->gm || s->ns != a->ns || s->moved != a->moved) return 0;
  for (int i = 0; i < l->ne; i++) if (s->e[i] == GONE) return 0; for (int i = 0; i < l->np; i++) if (s->ps[i] == GONE || s->pt[i] != a->pt[i]) return 0; for (int i = 0; i < l->nw; i++) if (s->ph[i]) return 0; return 1; }
// A win from position a0 that uses piece w as little as possible (or never does this job). Returns the tiles it needs.
static BB shortcut(const L *l, int a0, int w, u32 job) { memset(dd, 255, cnt); int n = 1, goal = -1; qa[0] = a0; dd[a0] = 0; up_[a0] = -1;
  for (int k = 0; n && k < LEAST + 1 && goal < 0; k++) { int m = 0; for (int a = 0; a < n; a++) { int v = qa[a]; if (dd[v] != k) continue; if (wn[v]) { goal = v; break; } for EACH(v, e) { if (job && jobOf(l, e) & job) continue; int x = e->to, c = k + (!job && e->who == w); if (dd[x] > c) { dd[x] = c; up_[x] = v; if (c > k) qb[m++] = x; else qa[n++] = x; } } } int *t = qa; qa = qb; qb = t; n = m; }
  BB out = 0; for (int x = goal, i = 0; x >= 0 && up_[x] >= 0 && i < 400; x = up_[x], i++) { const S *a = &nd[up_[x]], *b = &nd[x]; if (a->at != b->at) out |= bit_[b->at] | btw[a->at][b->at]; for (int j = 0; j < l->np; j++) if (b->ps[j] != GONE && a->ps[j] != b->ps[j]) out |= bit_[b->ps[j]] | btw[a->ps[j]][b->ps[j]]; } return out & all_; }
static void startAt(L *l, Bd *g, const S *s) { l->s0 = *s; g->me = s->at; for (int i = 0; i < l->ne; i++) g->e[i] = s->e[i]; for (int i = 0; i < l->np; i++) g->p[i] = s->ps[i]; for (int i = 0; i < s->ns; i++) g->st[i] = s->st[i]; }
static F look(L *l, Bd *g) { nshort[0] = 0; F f; memset(&f, 0, sizeof f); f.v = -1000; if (!fairStart(l)) return f; int k = l->np + 1, fit = 6 * k + 6; TASTE = 0; f.S = explore(l, lim, 0); TASTE = 1; f.positions = cnt; if (f.S <= 0 || !whole) { f.v = f.S ? -400 : -300; return f; }
  toWin(); for (int w = 0; w < k; w++) fewestBack(few + (size_t)w * cnt, w); u32 all = allJobs(l), hard = all & ~niceJobs(l); screens(l); jobsBack(l, all); int best = -1, top_[MP + 1] = {0}, same = 0, ms = 0; double bv = -1e9;
#define FEW(w, v) few[(size_t)(w) * cnt + (v)]
#define SUM(v) ({ int s_ = 0; for (int w = 0; w < k; w++) { int z_ = FEW(w, v); s_ += z_ < LEAST ? z_ : LEAST; } s_; })
#define VAL(v) ({ int z_ = far_[v]; double q_ = 10 * SUM(v) - 16. * __builtin_popcount(jb[v] & hard) - 5. * __builtin_popcount(jb[v] & ~hard) + .3 * fmin(z_, fit) - 1.5 * fmax(0, z_ - fit); for (int w = 0; w < k; w++) q_ += .6 * fmin(3, fmax(0, FEW(w, v) - LEAST)); q_; })
  for (int v = 0; v < cnt; v++) if (far_[v] < LOST && fresh(l, &nd[v])) { double q = VAL(v); for (int w = 0; w < k; w++) if (FEW(w, v) > top_[w]) top_[w] = FEW(w, v); if (q > bv) bv = q, best = v; } if (best < 0) return f; ms = SUM(best);
  if (ms >= LEAST * k - 4 && __builtin_popcount(jb[best] & hard) < 3) { handBack(k); bv = -1e9; for (int v = 0; v < cnt; v++) if (far_[v] < LOST && fresh(l, &nd[v])) { int h = 250; for (int p = 0; p < k; p++) if (hv[(size_t)v * k + p] < h) h = hv[(size_t)v * k + p]; double q = VAL(v) + (now.full ? 2.5 : 1) * fmin(h, 18); if (q > bv) bv = q, best = v, f.hand = h; } ms = SUM(best); }
  for (int v = 0; v < cnt; v++) if (far_[v] < LOST && SUM(v) >= ms && fresh(l, &nd[v])) same++;
  int S_ = f.S = far_[best], limit = yard(S_), room = limit + 1 - S_; src_ = best; f.credit = ms + .1 * fmin(10, log2(same)); // near_, credit: how much longer a win gets that uses a piece too little, or skips a job
  for (int w = 0; w < k; w++) { int z = f.least[w] = FEW(w, best), len[16]; if (z < LEAST) { f.credit += .15 * (fmin(LEAST, top_[w]) - z); lengths(w, LEAST - 1, limit, len); for (int j = z; j < LEAST; j++) f.credit += .7 * (len[j] - S_) / room / (1 + j - z); } }
  for (u32 z = jb[best]; z; z &= z - 1) { u32 j = z & -z; f.near_ += (j & hard ? 9. : 3.) * (without(l, j, limit) - S_) / room; } src_ = 0;
  f.sum = ms; f.missing = LEAST * k - ms; f.lazy = jb[best]; f.jobs = __builtin_popcount(f.lazy & hard); f.extra = __builtin_popcount(f.lazy & ~hard); worth(&f, k);
  if (f.v > floor_ - 15) { for (int w = 0; w < k; w++) if (f.least[w] < LEAST) shorts[0][nshort[0]++] = shortcut(l, best, w, 0); for (u32 z = f.lazy & hard; z; z &= z - 1) shorts[0][nshort[0]++] = shortcut(l, best, 0, z & -z); }
  path_ = 0; for (int v = best, i = 0; far_[v] && i < 200; i++) { int to = v; for EACH(v, e) if (far_[e->to] == far_[v] - 1) { to = e->to; break; } path_ |= ((nd[v].occ | bit_[nd[v].at]) ^ (nd[to].occ | bit_[nd[to].at])) & all_; v = to; }
  S s = nd[best]; startAt(l, g, &s); if (!f.missing && !f.jobs && f.v + now.bonus + 30 >= floor_) { double near_ = f.credit - ms; int most = f.positions; f = judge(l, 0); if (f.v > -200) { f.credit += near_; f.positions = most; worth(&f, k); } } return f; }
// The tiles where you can only come late make good places for the gate. On a new board the stars get such tiles too.
static void lateGate(L *l, Bd *g, int stars) { if (l->mate) return; L m = *l; m.exit = GONE; TASTE = 0; int bad = !fairStart(&m) || explore(&m, lim, 1 << 30) < 0; TASTE = 1; if (bad) return; int got = 0, more = 0, order[128], other[128]; BB seen = 0, any = 0;
  for (int i = 0; i < cnt; i++) { const S *s = &nd[i]; int q = s->at; if (!(seen >> q & 1)) { seen |= bit_[q]; if (!DOOR || ROW(q) == GH - 1) order[got++] = q; } if (stars) for (int j = -1; j < l->np; j++) { int z = j < 0 ? q : l->pk[j] == BLUE ? s->ps[j] : GONE; if (z != GONE && !(any >> z & 1)) any |= bit_[z], other[more++] = z; } } // found in order of distance
  BB taken = l->s0.occ | bit_[l->s0.at]; if (got > 1) { int q = order[got - 1 - rnd(got < 6 ? got - 1 : 5)]; if (!(taken & bit_[q])) g->ex = q; } taken |= bit_[g->ex];
  if (stars) for (int i = 0; i < T.ng; i++) for (int k = 0; k < 30; k++) { int q = other[more - 1 - rnd(more < 14 ? more : more * 2 / 3)]; if (!(taken & bit_[q])) { taken |= bit_[q]; g->g[i] = q; break; } } }

// ---- Growing by one helper. Take a tile where a piece has to stop in every win, let a new red piece watch it, and give the new
// helper a walk of at least LEAST moves to a tile where it solves that: purple in between, green where red takes it, blue onto red.
enum { SEEDS = 8 }; static Bd seeds[SEEDS]; static double seedV[SEEDS]; static int nseed, nstop; static u8 stopWho[64], stopAt[64];
static int canAvoid(int w, int q) { memset(dd, 0, cnt); int a = 0, b = 1; qa[0] = 0; dd[0] = 1; while (a < b) { int v = qa[a++]; if (wn[v]) return 1; for EACH(v, e) { int x = e->to; if (dd[x] || (e->who == w && (w ? nd[x].ps[w - 1] : nd[x].at) == q)) continue; dd[x] = 1; qa[b++] = x; } } return 0; }
static void stops(const L *l) { nstop = 0; if (explore(l, lim, 0) <= 0) return; toWin(); route(l); for (int i = 0; i < nplan && nstop < 64; i++) { int w = plan[i].who, q = plan[i].to, old = 0; if (w > 15 || (w && l->pk[w - 1] == PURPLE) || q == l->exit) continue; for (int k = 0; k < nstop; k++) old |= stopWho[k] == w && stopAt[k] == q; if (!old && !canAvoid(w, q)) stopWho[nstop] = w, stopAt[nstop++] = q; } }
static int without_(const Bd *g, L *m) { if (!build(g, m)) return 0; S *s = &m->s0; for (int i = old_[1]; i < m->np; i++) s->ps[i] = GONE, s->pt[i] = 0; for (int i = old_[2]; i < m->nc; i++) s->cg &= ~(1 << i); m->nl = old_[3]; s->ns = old_[4]; int strict = m->strict; finish(m); m->strict = strict; return fairStart(m); }
// Walks for a piece of type t that end on tile q: returns a tile that is far enough away, and opens hedges when it needs to.
static int walkTo(Bd *g, int t, int q, BB full, BB red) { static u8 d[128]; int todo[128], a = 0, b = 1, far[128], n = 0; memset(d, 99, sizeof d); d[q] = 0; todo[0] = q; while (a < b) { int x = todo[a++]; for (int i = t == B ? 4 : 0; i < (t == R ? 4 : 8); i++) for (int z = t == N ? kn[i][x] : nb[i][x]; z != GONE && !((g->wall | full) & bit_[z]); z = nb[i][z]) { if (d[z] == 99 && !(red & bit_[z])) { d[z] = d[x] + 1; todo[b++] = z; if (d[z] >= LEAST && d[z] < LEAST + 4) far[n++] = z; } if (t == N || t == K) break; } }
  if (n && rnd(4)) return far[rnd(n)]; int x = q; BB open = bit_[q], was = g->wall; for (int k = 0; k < LEAST + rnd(2); k++) { int ok = 0; for (int i = 0; i < 20 && !ok; i++) { int dir = t == B ? 4 + rnd(4) : t == R ? rnd(4) : rnd(8), z = t == N ? kn[dir][x] : nb[dir][x], len = t == N || t == K ? 1 : 1 + rnd(3); BB way = 0; for (int j = 1; j < len && z != GONE && !(full & bit_[z]); j++) { way |= bit_[z]; z = nb[dir][z]; } if (z == GONE || (full | red | open) & bit_[z] || way & full) continue; open |= bit_[z]; g->wall &= ~(way | bit_[z]); x = z; ok = 1; } if (!ok) { g->wall = was; return GONE; } } return x; }
static double clock_(void);
static void seedling(Bd from, double until, int cap, int loud) { int tried = 0, blocked = 0, useful = 0, good = 0, why[4] = {0}, base = 0; nseed = 0; now.full = 0; L m, l; { Bd g = from; int ne = T.ne, np = T.np; T.ne = old_[0]; T.np = old_[1]; int nl = T.nl, nc = T.nc, ns = NST; T.nl = old_[3]; T.nc = old_[2]; NST = old_[4]; if (build(&g, &m)) { lim = cap; stops(&m); base = cnt; } T.ne = ne; T.np = np; T.nl = nl; T.nc = nc; NST = ns; } if (loud) fprintf(stderr, "%d tiles where a piece has to stop\n", nstop); if (!nstop) return;
  int e = old_[0], h = old_[1], fresh1 = T.ne > e; while (clock_() < until) { Bd g = from; if (!fresh1) e = rnd(T.ne); int k = rnd(nstop), c = stopAt[k], z = GONE; tried++; BB full = 0; for (int i = 0; i < T.ne; i++) if (i != e) full |= bit_[g.e[i]]; for (int i = 0; i < old_[1]; i++) full |= bit_[g.p[i]]; full |= bit_[g.me] | bit_[g.ex]; for (int i = 0; i < old_[2]; i++) full |= bit_[g.c[i]]; for (int i = 0; i < old_[3]; i++) full |= bit_[g.la[i]]; for (int i = 0; i < old_[4]; i++) full |= bit_[g.st[i]]; for (int i = 0; i < T.ng; i++) full |= bit_[g.g[i]];
    for (int i = 0; i < 80 && z == GONE; i++) { int q = rnd(GH * GW); if (!(full & bit_[q]) && q != c && sees(RED_[T.et[e]], q, c, g.wall | full)) z = q; } if (z == GONE) continue; if (T.pk[h] == BLUE) { Bd a = g; a.e[e] = z; int t_ = T.et[e]; BB all_red = a.wall; for (int i = 0; i < T.ne; i++) all_red |= bit_[a.e[i]]; int held = 0; for (int i = 0; i < T.ne; i++) held |= i != e && sees(RED_[T.et[i]], a.e[i], z, all_red); if (held) continue; } g.e[e] = z; g.wall &= ~bit_[z]; full |= bit_[z];
    for (int i = old_[1]; i < T.np; i++) g.p[i] = GONE; Bd bare = g; { int np = T.np; T.np = old_[1]; int nl = T.nl, nc = T.nc, ns = NST; T.nl = old_[3]; T.nc = old_[2]; NST = old_[4]; int fits = build(&bare, &m) && fairStart(&m); T.np = np; T.nl = nl; T.nc = nc; NST = ns; if (!fits) continue; } TASTE = 0; int won = explore(&m, cap / 2, 1 << 30); TASTE = 1; if (won) continue; blocked++;
    BB line = al[z][c] & (LINE | DIAG) ? btw[z][c] : 0, red = danger(&g); int t = T.pt[h], slides = T.et[e] == R || T.et[e] == B || T.et[e] == Q;
    for (int i = 0; i < 12 && clock_() < until; i++) { Bd b = g; int q = GONE; if (T.pk[h] == BLUE) q = z; else for (int j = 0; j < 60 && q == GONE; j++) { int x = rnd(GH * GW); if (full & bit_[x]) continue; if (T.pk[h] == PURPLE ? slides && (line & bit_[x]) != 0 : x != c && sees(RED_[T.et[e]], z, x, g.wall | full) && !sees(RED_[T.et[e]], x, c, g.wall | full)) q = x; } if (q == GONE) break;
      b.wall &= ~bit_[q]; int s = walkTo(&b, t, q, full, T.pk[h] == PURPLE ? 0 : red & ~bit_[q]); if (s == GONE || full & bit_[s] || roomFor(t, s, b.wall | full, T.pk[h] == PURPLE ? 0 : red) > 18) { why[0]++; continue; } b.p[h] = s; if (h + 1 < T.np || T.nc > old_[2] || T.nl > old_[3] || NST > old_[4]) { Bd keep = b; scatter: for (int j = h + 1; j < T.np; j++) b.p[j] = pocket(T.pt[j], T.pk[j] == PURPLE, &b, red); for (int j = old_[2]; j < T.nc; j++) b.c[j] = rnd(GH * GW); for (int j = old_[3]; j < T.nl; j++) b.la[j] = rnd(GH * GW); for (int j = old_[4]; j < NST; j++) b.st[j] = rnd(GH * GW); }
      if (!build(&b, &l) || !fairStart(&l)) { why[1]++; continue; } lim = fmin(cap, base * 40); floor_ = -1e9; F f = look(&l, &b); if (f.v <= -200) { why[f.v == -400 ? 2 : 3]++; continue; } useful++; good += !f.missing && !f.jobs; int k2 = nseed; if (nseed < SEEDS) nseed++; else { k2 = 0; for (int j = 1; j < SEEDS; j++) if (seedV[j] < seedV[k2]) k2 = j; if (f.v <= seedV[k2]) continue; } seeds[k2] = b; seedV[k2] = f.v; } }
  if (loud) { fprintf(stderr, "%.0fs red placed %d, impossible without the new helper %d, solved with it %d (no walk %d, unfair %d, too big %d, still impossible %d), all rules %d, best:", clock_(), tried, blocked, useful, why[0], why[1], why[2], why[3], good); for (int i = 0; i < nseed; i++) fprintf(stderr, " %.0f", seedV[i]); fputs("\n", stderr); } }

// ---- Reports
static void say(const F *f, int np) { printf("{\"ok\":%d,\"D\":%.2f,\"v\":%.1f,\"steps\":%d,\"least\":[", f->ok, f->D, f->v, f->S); for (int i = 0; i <= np; i++) printf("%s%d", i ? "," : "", f->least[i]); printf("],\"missing\":%d,\"jobs\":%d,\"lazy\":%u,\"idle\":%d,\"split\":%d,\"handovers\":%d,\"against\":%d,\"again\":%d,\"narrow\":%d,\"wander\":%.0f,\"solver\":%.0f,\"effort\":%.1f,\"traps\":%d,\"quiet\":%d,\"decisions\":%d,\"parts\":%d,\"chain\":%d,\"tempt\":%d,\"choice\":%.2f,\"positions\":%d,\"score\":[", f->missing, f->jobs, f->lazy, f->idle, f->split, f->hand, f->against, f->again, f->narrow, f->wander, f->solve, f->h.effort, f->h.traps, f->h.quiet, f->h.decisions, f->p.n, f->p.chain, f->p.tempt, f->choice, f->positions); for (int i = 0; i < NPART; i++) printf("%s%.1f", i ? "," : "", f->part[i]); printf("]}"); }
static void sayPlan(const Step *p, int n) { printf(",\"plan\":["); for (int i = 0; i < n; i++) { if (p[i].who >= 100) printf("%s[\"%c\"]", i ? "," : "", LET[p[i].who - 100]); else { printf("%s[%d,%d,%d]", i ? "," : "", p[i].who, AT(p[i].to)); if (p[i].piece < 9) printf(",[\"%c\"]", LET[p[i].piece]); } } printf("]"); }
static void rooms(int n) { maxN = n; size_t m = (size_t)n + 1000; maxE = fmin(2e9, 14. * m); nd = big(m * sizeof(S)); wn = big(m); pw = big(m); par = big(m * 4); e0 = big(m * 4 + 64); ed = big((size_t)maxE * 8); size_t t = 1024; while (t < 4 * m) t *= 2; tab = big(t * 8); dd = big(m * (MP + 1)); qa = big(m * (MP + 1) * 4); qb = big(m * (MP + 1) * 4); rm = big(m * 4); far_ = big(m * 4); rin = big(m * 4 + 64); rfrom = big((size_t)maxE * 4);
  sit = big(m * sizeof(Sit)); comp = big(m * 4); low = big(m * 4); num_ = big(m * 4); stk = big(m * 4); cs = big(m * 4); cur_ = big(m * 4); mem = big(m * 4); seen_ = big(m * 4); been = big(m * 4); few = big(m * (MP + 1)); hv = big(m * (MP + 1)); jb = big(m * 4); ej = big((size_t)maxE * 4); up_ = big(m * 4); sh = big(m * 2); }
static double clock_(void) { static struct timespec a; struct timespec b; clock_gettime(CLOCK_MONOTONIC, &b); if (!a.tv_sec) a = b; return b.tv_sec - a.tv_sec + (b.tv_nsec - a.tv_nsec) * 1e-9; }
static const char *arg(int ac, char **av, const char *k, const char *none) { size_t n = strlen(k); for (int i = 2; i < ac; i++) if (!strncmp(av[i], k, n) && av[i][n] == '=') return av[i] + n + 1; return none; }

int main(int ac, char **av) {
  clock_(); rs = 88172645463325252ull;
  if (ac > 1 && !strcmp(av[1], "rate")) { lim = ac > 2 ? atoi(av[2]) : 3000000; rooms(lim * 2 + 1000); L l; while (readL(&l)) { F f = judge(&l, 1); static Step p[250]; int n = nplan; memcpy(p, plan, sizeof p); if (f.v > -200) { f.idle = idleReds(&l, f.S); if (f.idle > 1) f.jobs++, f.ok = 0; } printf("{\"r\":"); say(&f, l.np); sayPlan(p, f.v > -200 ? n : 0); puts("}"); fflush(stdout); } return 0; }
  if (ac > 1 && !strcmp(av[1], "rules")) { lim = ac > 2 ? atoi(av[2]) : 3000000; rooms(lim + 1000); L l; TASTE = 0; while (readL(&l)) { int n = explore(&l, lim, 0); printf("{\"steps\":%d,\"positions\":%d,\"least\":[", n, cnt); if (n > 0 && whole) { screens(&l); for (int i = 0; i <= l.np; i++) printf("%s%d", i ? "," : "", fewest(i, 60)); printf("],\"lazy\":%u,\"nice\":%u,\"tops\":\"", avoidable(&l, allJobs(&l)), niceJobs(&l)); if (l.promo && l.s0.form == P) for (INTO = 1; INTO < 5; INTO++) { memset(dd, 0, cnt); int a = 0, b = 1, won = 0; qa[0] = 0; dd[0] = 1; while (a < b && !won) { int v = qa[a++]; if (wn[v]) won = 1; for EACH(v, e) if (!dd[e->to] && !(e->did & YOUUP && nd[e->to].form != INTO)) dd[e->to] = 1, qa[b++] = e->to; } if (won) putchar(LET[INTO]); } INTO = 0; puts("\"}"); } else puts("]}"); fflush(stdout); } return 0; }
  if (ac < 3 || strcmp(av[1], "make")) { fputs("use: forge make ... or forge rate, see the top of forge.c\n", stderr); return 1; }
#define ARG(k, none) arg(ac, av, k, none)
  const char *fl = ARG("flags", ""); int h = 8, w = 8; sscanf(ARG("size", "8x8"), "%dx%d", &h, &w); geometry(h, w); memset(&T, 0, sizeof T); T.h = h; T.w = w; T.hunt = -1; T.mate = !!strchr(fl, 'm'); T.stone = !!strchr(fl, 's'); T.promo = !!strchr(fl, 'p'); BLOCK = !!strchr(fl, 'b'); if (*ARG("into", "")) INTO = typ(*ARG("into", "")); DOOR = atoi(ARG("door", "0")); ENTRY = atoi(ARG("entry", "-1")); T.s0.form = typ(*ARG("you", "R")); T.s0.have = 1 << T.s0.form;
  for (const char *p = ARG("red", "Q"); *p; p++) if (*p == '~') { T.we[T.nw++] = T.ne - 1; } else { T.et[T.ne] = *p == '?' ? 9 : typ(*p); if (*p == 'K' && !T.mate) T.hunt = T.ne; T.ne++; } for (const char *p = ARG("help", ""); *p; p += 2) { T.pk[T.np] = *p == 'g' ? GREEN : *p == 'b' ? BLUE : PURPLE; T.pt[T.np++] = typ(p[1]); }
  for (const char *p = ARG("cage", ""); *p; p++) T.ct[T.nc++] = typ(*p); for (const char *p = ARG("lamp", ""); *p; p++) T.lt[T.nl++] = typ(*p); NST = atoi(ARG("statue", "0")); T.ng = atoi(ARG("star", "0")); T.locked = T.ng > 0; hedge = atoi(ARG("hedge", "36")); LEAST = atoi(ARG("least", "4")); rs = strtoull(ARG("seed", "1"), 0, 10) * 0x9E3779B97F4A7C15ull + 88172645463325252ull; CUTS = atoi(ARG("cuts", "45"));
  int FIRST = atoi(ARG("first", "10000")), KICK = atoi(ARG("kick", "300")), cap = atoi(ARG("cap", "200000")), loud = getenv("SHOW") != 0; double secs = atof(ARG("secs", "60")); soft = atoi(ARG("soft", "40000")); lim = cap; rooms(cap * 2 + 1000);
  for (int i = 0; i < T.ne; i++) if (T.et[i] == 9) do T.et[i] = 1 + rnd(4); while ((T.pk[T.np - 1] == BLUE && (T.et[i] == T.pt[T.np - 1] || T.et[i] == Q)) || (T.pk[T.np - 1] == PURPLE && T.et[i] == N)); // ?: a red piece that suits the newest helper
  Bd cur, from, top; int dr = 0, kept = atoi(ARG("from", "0")); L o; if (kept) { if (!readL(&o)) return 1; geometry(h, w); if (o.w != w) { fputs("an earlier stage has to be as wide\n", stderr); return 1; } old_[0] = o.ne; old_[1] = o.np; old_[2] = o.nc; old_[3] = o.nl; old_[4] = o.s0.ns; old_[5] = o.ng; grows = 1; }
  // Several short climbs from different boards, then on with the best one. When a climb is stuck, a kick changes a lot at once.
  enum { CLIMBS = 4 }; static struct { Bd g; F f; double v; } climb[CLIMBS]; int nclimb = 0, stuck = 0, kicks = 0; static Bd firstB; static F first_; first_.v = -1e9; double began = 0; static BB firstS[16]; static int firstN; double cv = -1e9, topv = -1e9; static Bd peak; static F peakF; F best; memset(&best, 0, sizeof best); best.v = -1e9; L bl = T; long tries = 0, all = 0; memset(&now, 0, sizeof now);
  double t0 = 0; if (kept && (T.np > old_[1] || T.nc > old_[2] || T.nl > old_[3] || NST > old_[4])) { fresh_ = all_; dr = h > o.h && rnd(2) ? h - o.h : 0; fresh_ &= ~((((BB)1 << (o.h * w)) - 1) << dr * w); from = boardOf(&o, dr); if (!fresh_) fresh_ = all_; seedling(from, secs * .15, cap, loud); t0 = secs * .15; memset(&now, 0, sizeof now); }
#define TAKE(b, f_) do { cur = b; now = f_; cv = f_.v; nshort[1] = nshort[0]; memcpy(shorts[1], shorts[0], sizeof shorts[0]); } while (0)
  for (;;) { double el = clock_(); if (el > secs || (best.ok && el > secs * .85)) break; Bd g; L l;
    if (nclimb < CLIMBS && el > t0 + .1 * secs * (nclimb + 1)) { climb[nclimb].g = cur; climb[nclimb].f = now; climb[nclimb++].v = cv; if (loud) fprintf(stderr, "climb %d: v %.0f missing %d jobs %d D %.2f\n", nclimb, cv, now.missing, now.jobs, now.D); cv = -1e9; stuck = nshort[1] = 0; memset(&now, 0, sizeof now); began = el; first_.v = -1e9;
      if (nclimb == CLIMBS) { int k = 0; for (int i = 1; i < CLIMBS; i++) if (climb[i].v > climb[k].v) k = i; cur = climb[k].g; now = climb[k].f; cv = climb[k].v; } }
    if (cv < 0) { now.positions = 0; if (nseed) { int k = 0; for (int i = 1; i < nseed; i++) if (seedV[i] > seedV[k]) k = i; g = seeds[k]; seedV[k] -= 30; } else if (!kept) g = scratch(); else { fresh_ = all_; dr = h > o.h && rnd(2) ? h - o.h : 0; fresh_ &= ~((((BB)1 << (o.h * w)) - 1) << dr * w); from = boardOf(&o, dr); if (!fresh_) fresh_ = all_; g = from; if (h > o.h && !T.mate && rnd(3)) for (int i = 0; i < 60; i++) { int q = rnd(GH * GW); if (fresh_ >> q & 1) { g.ex = q; break; } } if (rnd(2)) g = change(g, 1 + rnd(4)); } }
    else if (nclimb >= CLIMBS && stuck > KICK) { if (cv > topv) topv = cv, peak = cur, peakF = now; else cur = peak, now = peakF, cv = topv; stuck = 0; kicks++; F f; f.v = -1000; for (int i = 0; i < 60 && f.v < cv - 80 && clock_() < secs; i++) { g = change(cur, 3 + rnd(6)); if (!build(&g, &l)) continue; lim = fmin(cap, fmax(5000, now.positions * 3)); floor_ = -1e9; f = look(&l, &g); } if (f.v > -200) TAKE(g, f); continue; }
    else if (nclimb < CLIMBS && stuck > 2500 && !best.ok) { cv = -1e9; memset(&now, 0, sizeof now); stuck = nshort[1] = 0; began = el; first_.v = -1e9; continue; } else g = change(cur, 0);
    all++; if (!build(&g, &l)) { stuck++; continue; } lim = cv > 0 ? fmin(cap, fmax(2500, now.positions * 1.7)) : kept ? cap : fmin(cap, FIRST); if (cv < 0 ? !kept : !rnd(12)) { lateGate(&l, &g, cv < 0); if (!build(&g, &l)) { stuck++; continue; } }
    tries++; double low_ = cv - 4 * exp(-stuck / 600.) * uni(); floor_ = cv - 4; F f = look(&l, &g);
    if (cv < 0) { if (f.v > -200 && f.v > first_.v) first_ = f, firstB = g, firstN = nshort[0], memcpy(firstS, shorts[0], sizeof firstS); if (first_.v > -200 && (kept || el > began + .025 * secs)) { nshort[0] = firstN; memcpy(shorts[0], firstS, sizeof firstS); TAKE(firstB, first_); stuck = 0; } continue; } // the best of a few first boards
    if (f.v > -200 && f.v >= low_) { stuck = f.v > cv ? 0 : stuck + 1; TAKE(g, f); } else stuck++;
    if (f.v > -200 && (f.ok > best.ok || (f.ok == best.ok && f.v > best.v))) { lim = cap; if (f.ok) { f.idle = idleReds(&l, f.S); if (f.idle > 1) f.ok = 0, f.jobs++, f.v -= 9; } if (f.ok > best.ok || (f.ok == best.ok && f.v > best.v)) best = f, bl = l, top = g; }
    if (loud && tries % 500 == 0) fprintf(stderr, "%.0fs tries %ld ok %d D %.2f hand %d again %d S %d v %.1f missing %d jobs %d | now %.1f missing %d jobs %d stuck %d kicks %d positions %d\n", el, tries, best.ok, best.D, best.hand, best.again, best.S, best.v, best.missing, best.jobs, cv, now.missing, now.jobs, stuck, kicks, now.positions); }
  if (best.v <= -200) { printf("{\"tries\":%ld,\"r\":{\"ok\":0}}\n", tries); return 0; }
  // Polish: take hedges away where that leaves the puzzle as good, so that there is more to choose from, and fill in tiles nobody can use.
  int tight = atoi(ARG("tight", "0")); lim = cap;
  // Or the other way round, for a puzzle that will still grow: close every tile it can do without, so that there is room for more positions.
  if (best.ok && tight) for (int more = 1, round = 0; more && round < 3; round++) { more = 0; double least_ = best.D - .4; int order[128], n = GH * GW; for (int i = 0; i < n; i++) order[i] = i; for (int i = n - 1; i; i--) { int j = rnd(i + 1); SWAP(order[i], order[j]); }
      for (int i = 0; i < n && clock_() < secs * 1.3; i++) { int q = order[i]; if (bl.wall & bit_[q]) continue; Bd g = top; g.wall = (bl.wall & all_) | bit_[q]; L l; if (!build(&g, &l) || !(l.wall & bit_[q])) continue; F f = judge(&l, 0); if (!f.ok || f.positions > best.positions || f.D < least_) continue; int id = idleReds(&l, f.S); if (id > 1) continue; f.idle = id; best = f; bl = l; top = g; more = 1; } }
  if (best.ok && !tight) for (int pass = 0; pass < 2; pass++) { int order[128], n = GH * GW; for (int i = 0; i < n; i++) order[i] = i; for (int i = n - 1; i; i--) { int j = rnd(i + 1); SWAP(order[i], order[j]); } BB used = 0; if (pass) { explore(&bl, lim, 0); for (int i = 0; i < cnt; i++) used |= nd[i].occ | bit_[nd[i].at]; used |= bit_[bl.exit]; for (int i = 0; i < bl.ng; i++) used |= bit_[bl.gq[i]]; }
      for (int i = 0; i < n && clock_() < secs * 1.15; i++) { int q = order[i], closed = (bl.wall & bit_[q]) != 0; if (closed == pass || (pass && used & bit_[q])) continue; Bd g = top; g.wall = (bl.wall & all_) ^ bit_[q]; L l; if (!build(&g, &l) || (l.wall & bit_[q] ? 1 : 0) == closed) continue; F f = judge(&l, 0); f.credit += best.credit - (int)best.credit; if (f.v > -200) worth(&f, T.np + 1); if (f.ok && f.D >= best.D - .02 && f.v >= best.v - 1) { int id = idleReds(&l, f.S); if (id <= 1) { f.idle = id; best = f; bl = l; top = g; } } } }
  lim = cap * 2; int idle = best.idle; best = judge(&bl, 1); best.idle = idle; if (idle > 1) best.jobs++, best.ok = 0; printf("{\"tries\":%ld,\"all\":%ld,\"r\":", tries, all); say(&best, T.np); printf(",\"L\":"); show(&bl); sayPlan(plan, nplan); puts("}"); }
