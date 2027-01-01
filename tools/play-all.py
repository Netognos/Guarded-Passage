"""Plays the whole game in a real browser: every explanation, every level for three stars, then the things
players do by accident. Needs Python with playwright (pip install playwright, playwright install chromium).

    python3 tools/play-all.py            everything, about half an hour
    python3 tools/play-all.py --quick    without playing every level
    python3 tools/play-all.py --world=4  only the levels of one world
    python3 tools/play-all.py --browser=webkit   in the browser of iPhones and iPads (or firefox)
"""
import asyncio, functools, http.server, pathlib, re, sys, threading
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent

# Most checks start with a player who already exists; the player checks below make their own.
PLAYER = '''try { if (!localStorage.getItem('ca-players')) {
  localStorage.setItem('ca-players', '[{"id":"t1","name":"Tess","face":"R"}]'); localStorage.setItem('ca-player', 't1'); } } catch {}'''

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{server.server_port}/index.html'
failed = []
QUICK = '--quick' in sys.argv  # skips playing every level
WORLD = next((int(a[8:]) for a in sys.argv if a.startswith('--world=')), 0)  # --world=4 plays only the levels of the fourth world
BROWSER = next((a[10:] for a in sys.argv if a.startswith('--browser=')), 'chromium')

def check(name, ok, info=''):
    print('ok  ' if ok else 'FAIL', name, info if not ok else '')
    if not ok: failed.append(name)

SETTLED = """() => { const q = s => document.querySelector(s), on = s => q(s) && !q(s).hidden;
  return q('#say').getAttribute('aria-busy') != 'true' && (q('#pads').innerHTML != '' || on('#win') || on('#over') || (on('#coach') && !!q('#cnext'))); }"""
PLAYING = "document.querySelector('#win').hidden && document.querySelector('#over').hidden"

async def until(g, js, ms):
    """Like wait_for_function, but that one needs eval in the page, and the policy line in index.html forbids it."""
    for _ in range(ms // 40):
        if await g.evaluate(js): return
        await g.wait_for_timeout(40)
    raise TimeoutError(js[:80])

async def settle(g):
    await until(g, "document.querySelector('#say').getAttribute('aria-busy') != 'true'", 30000)
    # A pawn can be left without moves, so an empty board that outlasts red's animation is fine too.
    try: await until(g, SETTLED, 1200)
    except Exception: pass

async def follow(g):
    """Do what the gold marks say: a piece button first, otherwise the tile."""
    b = await g.query_selector('#forms button[style]')
    if b: await b.click()
    else: await g.locator('.dest:has(.tip) .pad').click(force=True, timeout=4000)
    await settle(g)

# In Expert a level opens when the one before it is finished. This finishes level i, as if somebody did it in another tab.
FINISH = """i => { const k = 'ca-p-' + localStorage.getItem('ca-player') + '-stars-' + WORLDS.flatMap(w => w.levels)[i].id;
  if (!localStorage.getItem(k)) localStorage.setItem(k, '["done"]'); dispatchEvent(new StorageEvent('storage', { key: k })) }"""

async def level(g, i, skip=True):
    """Open level i (counted over all worlds) from the Worlds screen, and skip its explanation."""
    if not await g.is_visible('#tabs'): await g.click('#toworlds' if await g.is_visible('#toworlds') else '#toworlds2')
    w = await g.evaluate("i => { let w = 0; while (i >= WORLDS[w].levels.length) i -= WORLDS[w++].levels.length; return w }", i)
    await g.click(f'#tabs [data-w="{w}"]')
    b = g.locator(f'#list [data-i="{i}"]')
    if await b.get_attribute('aria-disabled'): await g.evaluate(FINISH, i - 1)
    if not await b.is_visible(): await g.locator('#list section', has=g.locator(f'[data-i="{i}"]')).locator('[data-k]').click()
    await b.click()
    if skip and await g.is_visible('#cskip'): await g.click('#cskip')

async def hint(g):
    await g.click('#hint'); await settle(g)

async def main():
    async with async_playwright() as p:
        browser = await getattr(p, BROWSER).launch()
        errors, outside = [], []
        async def page(w=900, h=780, init=None, locale='en-GB', player=True):
            c = await browser.new_context(viewport={'width': w, 'height': h}, locale=locale); g = await c.new_page()
            g.on('pageerror', lambda e: errors.append(str(e)))
            g.on('request', lambda r: None if r.url.startswith((URL[:20], 'data:')) else outside.append(r.url))
            if player: await g.add_init_script(PLAYER)
            if init: await g.add_init_script(init)
            await g.goto(URL); return g

        async def unlock(g):  # every Expert level, for the checks that look at all levels
            await g.evaluate("WORLDS[3].levels.forEach(l => localStorage.setItem('ca-p-t1-stars-' + l.id, '[\"done\"]'))"); await g.reload()

        # Every level: its explanation if it has one, then a win for three stars by hand, with the watched tiles hidden
        async def solo(g, i, on=False):  # on: go on from where the player is now
            path = await g.evaluate("""([i, on]) => { const L = WORLDS.flatMap(w => w.levels)[i]; let s = on ? JSON.parse(localStorage['ca-p-t1-game']).hist.at(-1) : newGame(L); return bestWay(L, s).path.map(m => {
                const now = s.form; s = m.kind == 'transform' ? transform(L, s, m.form) : play(L, s, moves(L, s).find(x => x.who === m.who && x.to + '' == m.to + ''));
                return { form: m.form, to: m.to + '', who: m.who || '', now, team: L.pals?.length > 0 }; }); }""", [i, on])
            await g.mouse.click(3, 3)  # the game ignores a second tap on the same spot for half a second, and a script is that fast
            for m in path:
                await settle(g)
                if m.get('form'): await g.click(f'#forms [data-t="{m["form"]}"]'); continue
                b = g.locator(f'#forms [data-own="{m["who"]}"]' if m['who'] else f'#forms [data-t="{m["now"]}"]')
                if m['team'] and await b.count() and await b.is_enabled(): await b.click()
                await g.locator(f'.dest[data-to="{m["to"]}"] .pad').click(force=True, timeout=4000)
            await g.wait_for_selector('#win:not([hidden])', timeout=4000)
            return await g.inner_text('#wintext')
        g = await page()
        n = await g.evaluate("WORLDS.flatMap(w => w.levels).length")
        first = await g.evaluate("w => WORLDS.slice(0, w).reduce((a, w) => a + w.levels.length, 0)", max(0, WORLD - 1)); last = await g.evaluate("w => WORLDS.slice(0, w).reduce((a, w) => a + w.levels.length, 0)", WORLD or 99)
        await level(g, first, False)
        explained, short = 0, []
        for i in ([] if QUICK else range(first, last)):
            if i > first: await g.click('#next') if await g.is_visible('#next') else await level(g, i, False)
            await settle(g)
            if await g.is_visible('#coach'): explained += 1
            await g.evaluate("document.querySelector('#zones').checked || document.querySelector('#zones').click()")
            for _ in range(80):
                if not await g.is_visible('#coach') or not await g.evaluate(PLAYING): break
                if await g.query_selector('#cundo'): short.append(f'{i + 1} explanation got stuck'); break
                if await g.query_selector('#cnext'): await g.click('#cnext')
                else: await follow(g)
            if not await g.evaluate(PLAYING): await g.click('#again')
            elif await g.is_enabled('#restart'): await g.click('#restart')
            if await g.is_visible('label[for=zones]'): await g.uncheck('#zones')
            await g.click('#restart') if await g.is_enabled('#restart') else await level(g, i)
            await settle(g)
            if await g.is_visible('#cskip'): await g.click('#cskip'); await level(g, i); await settle(g)
            try: text = await solo(g, i)
            except Exception as e: text = 'not won: ' + str(e)[:90]; await level(g, i)
            if 'All three' not in text: short.append(f'{i + 1}: {text}')
        if not QUICK: check(f'{last - first} levels, three stars in one go, {explained} explanations', not short, short)

        # The hints alone lead to a win too
        bad = []
        for i in ([] if QUICK else range(first + 3, last, 9)):
            await level(g, i); await settle(g)
            for _ in range(120):
                if not await g.evaluate(PLAYING): break
                await hint(g); await follow(g)
            if not await g.is_visible('#win'): bad.append(i + 1)
        if not QUICK: check('hints lead to a win', not bad, bad)
        stars = await g.evaluate("Object.keys(localStorage).filter(k => k.startsWith('ca-p-t1-stars-')).reduce((n, k) => n + JSON.parse(localStorage[k]).filter(x => x != 'done').length, 0)")
        if not QUICK: check('all stars saved', stars == (last - first) * 3, stars)

        # Refresh and the Back button
        g = await page(); await level(g, 13); await settle(g)
        await hint(g); await follow(g); await hint(g); await follow(g)
        POS = "[...document.querySelectorAll('#pcs > g')].map(x => x.style.transform).join()"; before = await g.evaluate(POS); await g.reload(); await settle(g)
        check('refresh keeps the level', await g.is_visible('#board') and await g.evaluate(POS) == before)
        await g.go_back(); check('Back goes to Worlds', await g.is_visible('#list'))
        await g.go_back(); check('Back again goes Home', await g.is_visible('#start') and 'Continue' in await g.inner_text('#start') and 'Beginner, level 14' in await g.inner_text('#start'), await g.inner_text('#start'))

        # The switch for danger tiles is only there when there is red, and following an explanation doesn't cost the first star
        g = await page(); cost = []
        intros = await g.evaluate("WORLDS.flatMap(w => w.levels).map((x, i) => x.intro || x.id == 'guarded-passage' ? [i, x.id, x.enemies.length] : 0).filter(Boolean)")
        for i, name, red in ([next(x for x in intros if not x[2]), next(x for x in intros if x[2]), next(x for x in intros if x[1] == 'guarded-passage')] if QUICK else intros):
            await level(g, i, name == 'guarded-passage'); await settle(g)
            if name == 'guarded-passage': await g.click('#explain')
            for _ in range(80):
                if not await g.is_visible('#coach') or not await g.evaluate(PLAYING): break
                if await g.query_selector('#cnext'): await g.click('#cnext'); await settle(g)
                else: await follow(g)
            if await g.evaluate(PLAYING):
                if await g.is_visible('label[for=zones]') != (red > 0): cost.append(name + ': danger tiles switch')
                if red: await g.uncheck('#zones')
                await solo(g, i, True)
            if 'clean' not in await g.evaluate("id => localStorage['ca-p-t1-stars-' + id] || ''", name): cost.append(name + ': no first star after the explanation')
        check('explanations cost no star, danger tiles only with red', not cost, cost)

        # Who can leave: with helpers, the piece that may go through the gate carries a key from the start, on the board and on its button.
        # A locked gate counts the keys that are still needed. Without helpers there is nothing to tell apart, and no key.
        g = await page(); await unlock(g); await g.click('#toworlds'); wrong = await g.evaluate("""() => { const bad = [], q = s => document.querySelector(s), all = s => document.querySelectorAll(s).length;
          WORLDS.flatMap(w => w.levels).forEach((l, i) => { localStorage.setItem('ca-p-t1-seen-' + l.id, '1'); location.hash = 'worlds'; q('#tabs [data-w="' + WORLDS.findIndex(w => w.levels.includes(l)) + '"]').click(); q('#list [data-i="' + i + '"]').click();
            const key = !l.goal && l.pals?.length ? 1 : 0, lock = !l.goal && l.locked ? l.gems.length : 0, is = [all('#pcs .held'), all('#forms .held'), all('#board .keyhole'), +(q('#board .need')?.textContent || 0)];
            if (is + '' != [key, key, key && !lock ? 1 : 0, lock] + '') bad.push(l.id + ' ' + is); }); return bad }""")
        check(f'a key on the piece that can leave, a number on the lock, on all {n} levels', not wrong, (len(wrong), wrong[:6]))
        at = await g.evaluate("""() => { const all = WORLDS.flatMap(w => w.levels); for (let i = 0; i < all.length; i++) { const L = all[i]; if (L.goal || L.locked || !L.pals?.some(p => p.k == 'blue')) continue;
          for (const m of moves(L, newGame(L))) { if (!m.who || m.watchers.length) continue; const s = play(L, newGame(L), m); if (!s.pals.find(p => p.id == m.who)) continue;
            if (moves({ ...L, exit: [-9, -9] }, s).some(x => x.who == m.who && x.to + '' == L.exit + '')) return { i, who: m.who, to: m.to + '' }; } } }""")
        await level(g, at['i']); await settle(g); await g.click(f'#forms [data-own="{at["who"]}"]'); await g.locator(f'.dest[data-to="{at["to"]}"] .pad').click(force=True); await settle(g)
        if not await g.query_selector('.nogate'): await g.click(f'#forms [data-own="{at["who"]}"]')
        before = await g.inner_text('#moves'); await g.locator('.nogate').click(force=True)
        await g.click('#tolegend'); there = 'Grey tile with a key' in await g.inner_text('#lines'); await g.click('#lclose'); check('and the legend explains the grey tile', there)
        check('a partner at the gate is told who has the key', 'with the key' in await g.inner_text('#say') and await g.inner_text('#moves') == before, await g.inner_text('#say'))

        # Which red piece takes a green one is always visible, also with hidden danger tiles: dashes from that red piece to the place where it happens
        wrong = await g.evaluate("""() => { const bad = [], q = s => document.querySelector(s); let lines = 0;
          WORLDS.flatMap(w => w.levels).forEach((l, i) => { if (!l.pals?.some(p => p.k == 'green')) return; location.hash = 'worlds'; q('#tabs [data-w="' + WORLDS.findIndex(w => w.levels.includes(l)) + '"]').click(); q('#list [data-i="' + i + '"]').click();
            const s = newGame(l), all = moves(l, s); for (const on of [true, false]) { if (q('#zones').checked != on) q('#zones').click(); for (const p of s.pals) { q('#forms [data-own="' + p.id + '"]')?.click();
              const want = [...new Set(all.filter(m => m.who == p.id && m.bait).map(m => [m.bait.by.at, m.bait.at].join()))].sort() + '', is = [...document.querySelectorAll('#pads .dash')].map(x => x.getAttribute('d').match(/\\d+/g).map(n => (n - 50) / 100)).map(([a, b, c, d]) => [b, a, d, c].join()).sort() + '';
              lines += want ? 1 : 0; if (want != is) bad.push([l.id, p.id, on, want, is].join(' ')) } } }); return [bad, lines] }""")
        check('dashes show who takes the bait, with and without danger tiles', not wrong[0] and wrong[1] > 100, (len(wrong[0]), wrong[0][:4], wrong[1]))

        # Home goes on after the last level that was won, also when earlier levels are still open
        g = await page(); await level(g, 296); await settle(g); await solo(g, 296); await g.click('#tohome'); to = [await g.inner_text('#start')]; await g.reload(); to.append(await g.inner_text('#start'))
        check('Home goes on in the world where you are', all('Next level' in t and 'Expert, level 2' in t for t in to), to)
        g = await page(); await g.evaluate("WORLDS[0].levels.slice(0, 5).forEach(l => localStorage.setItem('ca-p-t1-stars-' + l.id, '[\"done\"]'))"); await g.reload(); await level(g, 250); await g.click('#tohome'); check('a look at a later level changes nothing there', 'Beginner, level 6' in await g.inner_text('#start'), await g.inner_text('#start'))
        g = await page(320, 640, player=False); await g.click('#who') if await g.is_visible('#who') else await g.click('#start')
        await g.fill('#pname', 'W' * 14); await g.click('#psave'); await g.click('#tohome') if await g.is_visible('#play') else None
        check('the widest name fits the smallest phone', await g.evaluate('document.documentElement.scrollWidth') <= 320, await g.evaluate('document.documentElement.scrollWidth'))

        # A long game keeps its last hundred positions. After a refresh the oldest one is not the start any more, but Restart still works
        g = await page(); await level(g, 340); await settle(g)
        await g.evaluate("""() => { const all = WORLDS.flatMap(w => w.levels), L = all[340], d = JSON.parse(localStorage['ca-p-t1-game']); let s = d.hist[0], k = 0; const hist = [s];
          while (hist.length < 130) { const m = moves(L, s).filter(m => !m.watchers.length && !m.bait && m.kind == 'move'); const n = play(L, s, m[(k += 7) % m.length]); if (n.won || n.lost || n.pick) continue; hist.push(s = n); }
          localStorage['ca-p-t1-game'] = JSON.stringify({ ...d, hist: hist.slice(-100) }); }"""); await g.goto('about:blank'); await g.goto(URL + '#play'); await settle(g)
        for _ in range(120):
            if not await g.is_enabled('#undo'): break
            await g.click('#undo')
        kept = await g.inner_text('#moves'); ok = await g.is_enabled('#restart')
        if ok: await g.click('#restart')
        check('Restart works after a long game and a refresh', ok and kept != 'Your moves: 0' and await g.inner_text('#moves') == 'Your moves: 0' and not await g.is_enabled('#restart'), (kept, ok))

        # Danger tiles that are switched off stay off after a refresh, and tapping the number of the level you are in changes nothing
        g = await page(); await g.evaluate("WORLDS.flatMap(w => w.levels).forEach(l => localStorage.setItem('ca-p-t1-seen-' + l.id, '1'))"); e = await g.evaluate("WORLDS.flatMap(w => w.levels).findIndex(l => l.enemies.length && !l.pals?.length && !l.goal)")
        await level(g, e); await settle(g); await g.uncheck('#zones'); await hint(g); await follow(g); before = await g.inner_text('#moves'); await g.reload(); await settle(g)
        check('danger tiles stay off after a refresh', not await g.is_checked('#zones') and await g.inner_text('#moves') == before)
        await level(g, e); await settle(g); check('the number of the level you are in goes back to where you were', await g.inner_text('#moves') == before, await g.inner_text('#moves'))

        # A browser that can't read the scripts says so
        c = await browser.new_context(); g = await c.new_page()
        async def broken(r): await r.fulfill(status=200, content_type='text/javascript', body='let a = ;')
        await c.route('**/game.js*', broken); await g.goto(URL); await g.wait_for_timeout(300); check('a browser that is too old says so', 'too old' in await g.inner_text('#old'))
        for f in ('levels', 'game'):
            c = await browser.new_context(); g = await c.new_page()
            async def gone(r): await r.abort()
            await c.route(f'**/{f}.js*', gone); await g.goto(URL); await g.wait_for_timeout(300); check(f'without {f}.js the page says that the game did not load', await g.locator('#old').count() == 1 and 'did not load' in await g.inner_text('#old'))

        # Captured, then try again; third failure offers a move
        g = await page(); await level(g, await g.evaluate("WORLDS.flatMap(w => w.levels).findIndex(l => !l.intro && !l.pals?.length && moves(l, newGame(l)).some(m => m.watchers.length))"))
        for i in range(3):
            await g.locator('.dest[data-watched] .pad').first.click(force=True); await g.wait_for_selector('#over:not([hidden])')
            seen = await g.is_visible('#help')
            await g.click('#retry')
        check('captured three times offers help', seen)

        # The message after a capture is not there yet for half a second. Its buttons must not work before anybody can see them
        g = await page(); await level(g, await g.evaluate("WORLDS.flatMap(w => w.levels).findIndex(l => !l.intro && !l.pals?.length && moves(l, newGame(l)).some(m => m.watchers.length))")); await settle(g)
        await g.locator('.dest[data-watched] .pad').first.click(force=True); await until(g, "!document.querySelector('#over').hidden", 3000); soon = await g.evaluate("(() => { const b = document.querySelector('#retry').getBoundingClientRect(); return document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2).id })()")
        await g.wait_for_timeout(1000); check('Try again only works when you can see it', soon != 'retry' and await g.evaluate("(() => { const b = document.querySelector('#retry').getBoundingClientRect(); return document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2).id })()") == 'retry', soon)

        # The first star is gone after being captured, also when you undo it or refresh, and after a hint. Restart gives a new chance
        FIND = "WORLDS.flatMap(w => w.levels).findIndex(l => !l.intro && !l.pals?.length && !l.goal && l.start.type == 'R' && moves(l, newGame(l)).some(m => m.watchers.length))"
        async def caught(g, i):
            to = await g.evaluate("i => { const L = WORLDS.flatMap(w => w.levels)[i]; return moves(L, newGame(L)).find(m => m.watchers.length).to + '' }", i)
            await g.locator(f'.dest[data-to="{to}"] .pad').click(force=True); await g.wait_for_selector('#over:not([hidden])'); await g.wait_for_timeout(600); await g.click('#back')
        async def reload(g, i): await caught(g, i); await g.reload()
        async def asked(g, i): await hint(g)
        async def again(g, i): await hint(g); await follow(g); await g.click('#restart')
        for name, do, want in (('without help', None, True), ('after being captured', caught, False), ('after being captured and a refresh', reload, False), ('after a hint', asked, False), ('after a hint and Restart', again, True)):
            g = await page(); i = await g.evaluate(FIND); await level(g, i); await settle(g); await g.uncheck('#zones')
            if do: await do(g, i); await settle(g)
            await solo(g, i, True); got = 'clean' in await g.evaluate("i => localStorage['ca-p-t1-stars-' + WORLDS.flatMap(w => w.levels)[i].id]", i)
            check(f'first star {name}: ' + ('yes' if want else 'no'), got == want)

        # Hints: a hint belongs to one position, also when another way leads to the same tile, and it comes without think.js too
        g = await page(); await level(g, await g.evaluate("WORLDS.flatMap(w => w.levels).findIndex(l => l.id == 'the-knight-becomes-a-tower')")); await settle(g); said = []
        for way in (('3,2', '2,0'), ('0,1', '2,0')):
            for to in way: await g.locator(f'.dest[data-to="{to}"] .pad').click(force=True); await settle(g)
            await hint(g); said.append(await g.inner_text('#say')); await g.click('#undo'); await g.click('#undo')
        check('a hint fits the position, whatever way you took', said == ['Become the rook.', 'Open the cage.'], said)
        g = await page(); await level(g, await g.evaluate("WORLDS.flatMap(w => w.levels).findIndex(l => l.id == 'stop-queen')")); await settle(g); await hint(g); mine = await g.locator('.dest .tip').count()
        await g.click('#forms [data-own]'); check('a gold tile is only for the piece that has to move', mine == 1 and await g.locator('.dest .tip').count() == 0, mine)
        g = await page()
        async def silence(r): pass
        await g.context.route('**/think.js*', silence); await level(g, 60); await settle(g); await hint(g)
        check('a hint comes, even when think.js never arrives', 'Thinking' not in await g.inner_text('#say') and await g.locator('.tip').count() + await g.locator('#forms button[style]').count() > 0, await g.inner_text('#say'))

        # Keyboard
        g = await page()
        await level(g, 13); await settle(g); await g.focus('.dest'); await g.keyboard.press('Enter'); await g.wait_for_timeout(600)
        check('keyboard focus stays on the board', await g.evaluate("document.activeElement.classList.contains('dest')"))
        await g.click('#torules'); check('focus follows the view', await g.evaluate("document.activeElement.innerText") == 'Rules', await g.evaluate("document.activeElement.outerHTML.slice(0, 80)"))

        # Damaged or blocked storage
        g = await page(init="localStorage.setItem('ca-p-t1-game','{\"hist\":[1],\"lv\":2}');localStorage.setItem('ca-p-t1-stars-hello-rook','5')")
        await g.click('#start'); await settle(g); check('damaged saves', await g.is_visible('#coach'))

        async def join(g, name, piece=0):
            await g.fill('#pname', name); await g.locator('#faces button').nth(piece).click(); await g.click('#psave')
            if await g.is_visible('#play'): await g.click('#tohome')
        for name, init in {'damaged player list': "if(!window.name){window.name='x';localStorage.setItem('ca-players','{\"a\":[')}",
                           'blocked storage': "Object.defineProperty(window,'localStorage',{get(){throw new Error('no')}})"}.items():
            g = await page(init=init, player=False); await g.click('#start'); await join(g, 'Mia'); await g.click('#start'); await settle(g)
            check(name, await g.is_visible('#coach'))
            if name == 'blocked storage': await g.click('#tohome'); check('and the player is told that nothing is saved', await g.is_visible('#nosave'))
        g = await page(); check('no such warning when saving works', not await g.is_visible('#nosave'))

        # What is saved can't bring its own script. The page's policy line is switched off here, to see that the game is safe without it too
        EVIL = '"><img src=x onerror="window.evil=1">'
        for name, js in {'player': "(e) => localStorage.setItem('ca-players', JSON.stringify([{ id: 't1', name: 'Tess', face: 'R' }, { id: e, name: e, face: 'R' }]))",
                         'game': "(e) => { const l = WORLDS[3].levels[0], s = newGame(l); for (const k of ['moves', 'pals']) localStorage.setItem('ca-p-t1-game', JSON.stringify({ player: 't1', lv: 296, hist: [s, { ...s, moves: k == 'moves' ? e : 1, pals: k == 'pals' ? s.pals.map(p => ({ ...p, id: e, left: e })) : s.pals }], sign: JSON.stringify([l.id, l.map, l.enemies, l.pals, l.exit, l.gems, l.cages]) })) }"}.items():
            c = await browser.new_context(bypass_csp=True); g = await c.new_page(); await g.add_init_script(PLAYER); await g.goto(URL); await g.evaluate(js, EVIL); await g.goto('about:blank'); await g.goto(URL)
            await g.click('#who'); await g.wait_for_timeout(200); seen = await g.locator('#plist .pl').count(); await g.click('#pback'); await g.click('#start'); await g.wait_for_timeout(200)
            check(f'no script from a saved {name}', not await g.evaluate('window.evil') and seen == (3 if name == 'player' else 2) and await g.is_visible('#board'), seen)
        c = await browser.new_context(); g = await c.new_page(); await g.goto(URL); await g.evaluate("(e) => { const d = document.createElement('div'); d.innerHTML = e; document.body.append(d) }", EVIL); await g.wait_for_timeout(300)
        check('the policy line stops scripts that are not ours', not await g.evaluate('window.evil'))

        # Players: the first one inherits what was played before there were players
        g = await page(player=False)
        await g.evaluate("localStorage.setItem('ca-stars-first-light', '[\"exit\",\"fast\"]')"); await g.reload()
        await g.click('#toscores'); form = await g.is_visible('#pname'); await g.click('#pback'); check('a new device can look around and go back', form and await g.is_visible('#start'))
        await g.click('#toworlds'); check('a name is needed first', await g.is_visible('#pname'))
        await g.click('#psave'); check('empty name is refused', await g.inner_text('#perr') != '')
        await join(g, 'Mia', 1); check('greeting', 'Mia' in await g.inner_text('#who'))
        await g.click('#start'); await settle(g)
        while await g.is_visible('#coach') and await g.evaluate(PLAYING):
            if await g.is_visible('#cnext'): await g.click('#cnext')
            else: await follow(g)
        while await g.evaluate(PLAYING): await hint(g); await follow(g)
        await g.click('#tohome'); await g.click('#who'); await g.click('#plist [data-p="new"]')
        await join(g, 'mia'); check('same name is refused', await g.is_visible('#pname'))
        await join(g, '<b>Noah</b> & "co'); check('odd names are shown as typed', '<b>Noah</b>' in await g.inner_text('#who'), await g.inner_text('#who'))
        await g.click('#toworlds'); check('a new player starts empty', await g.evaluate("!document.querySelector('#list .star[style]')"))
        await level(g, 1); await settle(g); await g.click('#tohome')
        await g.click('#toscores'); board = (await g.inner_text('#table')).split()
        rows = await g.evaluate("[...document.querySelectorAll('#table li')].map(l => [l.querySelector('div b').textContent, ...[...l.querySelectorAll('p b')].map(b => +b.textContent)])")
        check('scoreboard', rows[0][0] == 'Mia' and rows[0][1] == 2 and rows[0][2] >= 1 and rows[1][1:] == [0, 0], rows)
        await g.reload(); check('scoreboard survives a refresh', await g.locator('#table li').count() == 2)
        await g.click('#sback'); await g.click('#who'); await g.locator('#plist .pl', has_text='Mia').click()
        await g.click('#toworlds'); check('back to the first player with her stars', await g.evaluate("document.querySelectorAll('.lvls .star[style]').length") == rows[0][2])
        await g.click('#wback'); await g.click('#who'); await g.locator('#plist .ed').first.click(); await join(g, 'Mila', 3)
        check('rename keeps the stars', 'Mila' in await g.inner_text('#plist') and f'{rows[0][2]} stars' in await g.inner_text('#plist'))
        gone = await g.locator('#plist .ed').first.get_attribute('data-e'); await g.locator('#plist .ed').first.click(); await g.dblclick('#pgone'); still = await g.is_visible('#pname'); await g.wait_for_timeout(800); await g.click('#pgone')
        check('remove asks first, also after a double tap, then forgets everything', still and await g.locator('#plist .ed').count() == 1 and not await g.evaluate("id => Object.keys(localStorage).some(k => k.startsWith('ca-p-' + id + '-'))", gone))

        # Phones: board and piece buttons on one screen, nothing wider than the screen
        for w, h, lang in ((360, 740, 'en'), (360, 740, 'nl'), (360, 740, 'fr'), (390, 844, 'nl')):
            g = await page(w, h, locale=lang); await g.evaluate("WORLDS.flatMap(w => w.levels).forEach(l => localStorage.setItem('ca-p-t1-seen-' + l.id, '1'))"); await g.reload()
            bad = []
            for i in (4, 6, 15, 43, 57, 77, 104, 110, 130, 140):
                await level(g, i); await settle(g)
                m = await g.evaluate("[document.querySelector('#forms').getBoundingClientRect().bottom, document.documentElement.scrollWidth, Math.min(...[...document.querySelectorAll('button')].filter(b => b.offsetParent).map(b => b.offsetHeight))]")
                if m[0] > h or m[1] > w or m[2] < 44: bad.append((i + 1, m))
            check(f'phone {w}x{h} {lang}', not bad, bad)

        for lang in ('nl', 'fr'):
            g = await page(360, 740, locale=lang); wide = []
            for b in ('#who', '#toscores'):
                await g.click(b); wide.append(await g.evaluate('document.documentElement.scrollWidth')); await g.click('#pback' if b == '#who' else '#sback')
            check(f'players and scoreboard fit a phone in {lang}', max(wide) == 360, wide)

        # Laptops, tablets and smartboards: the whole board and every button are visible without scrolling, on every level
        for w, h, lang in ((1366, 625, 'en'), (1280, 585, 'fr'), (1440, 780, 'nl'), (1920, 950, 'fr'), (3840, 2000, 'en'), (1024, 700, 'fr')):
            g = await page(w, h, locale=lang); await g.evaluate("WORLDS.flatMap(w => w.levels).forEach(l => localStorage.setItem('ca-p-t1-seen-' + l.id, '1'))"); await unlock(g); await g.click('#toworlds')
            bad = await g.evaluate('''() => { const bad = [], q = s => document.querySelector(s); let i = 0;
              for (let w = 0; w < WORLDS.length; w++) for (const l of WORLDS[w].levels) { q(`#tabs [data-w="${w}"]`).click(); q(`#list [data-i="${i++}"]`).click();
                const low = Math.max(...['#board', '#acts', '#info'].map(s => q(s).getBoundingClientRect().bottom)); if (low > innerHeight + 1 || document.documentElement.scrollWidth > innerWidth) bad.push([l.id, Math.round(low - innerHeight), document.documentElement.scrollWidth - innerWidth]); q('#toworlds2').click(); }
              return bad; }''')
            check(f'screen {w}x{h} {lang}: everything fits', not bad, (len(bad), bad[:4]))

        # Languages: follow the browser, switch by hand, remember it, and leave no English behind
        for lang, start, play in (('nl', 'Start', 'Werelden'), ('fr', 'Jouer', 'Mondes')):
            g = await page(locale=lang + '-BE')
            ok = await g.inner_text('#toworlds') == play and await g.inner_text('#start') == start
            await g.click('#learn'); await g.click('#rback'); await g.click('#toworlds')
            for i in range(n):
                await level(g, i, False); await settle(g)
                while await g.is_visible('#cnext'): await g.click('#cnext')
                if await g.is_visible('#cskip'): await g.click('#cskip')
                await hint(g); await follow(g)
            await g.click('#tohome'); await g.click('#togrown'); await g.click('#gback'); await g.click('#toworlds')
            missing = await g.evaluate("[...(window.missing || [])]")
            check(f'{lang}: {n} levels, no text missing', ok and not missing, missing[:5])
        await g.click('#wback'); await g.click('#langs [data-l="en"]'); await g.reload()
        check('chosen language is remembered', await g.inner_text('#learn') == 'Rules' and await g.evaluate('document.documentElement.lang') == 'en')

        fonts = await g.evaluate("document.fonts.ready.then(f => [...f].filter(x => x.status == 'loaded').length)")
        check('own fonts load', fonts >= 2, fonts)
        check('nothing loaded from other sites', not outside, outside[:3])
        # Expert: no move limit. The line above the goals counts, and nothing ends the level.
        EXPERT = "WORLDS.slice(0, 3).flatMap(w => w.levels).length + WORLDS[3].levels.findIndex(l => !l.goal && l.start.type == 'R' && !l.enemies.some(e => e.hunt))"
        g = await page(); e = await g.evaluate(EXPERT); await level(g, e); start = await g.inner_text('#moves')
        for i in range(60):
            q = g.locator('.dest:not([data-watched])'); await q.nth(i % await q.count()).click(force=True); await settle(g)
            if await g.is_visible('#win'): await g.click('#again')
        check('Expert has no move limit', start == 'Your moves: 0' and not await g.is_visible('#over') and 'moves left' not in await g.inner_text('#acts') and 'so far' not in await g.inner_text('#stars'), start)

        # A level that was in progress before the move limit went away can still be continued, also when the moves had run out
        for name, lost in (('goes on', 'false'), ('is free again after running out of moves', 'true')):
            g = await page(); await g.evaluate("""([e, lost]) => { const l = WORLDS.flatMap(w => w.levels)[e], s = newGame(l), m = moves(l, s).find(m => !m.watchers.length), n = play(l, s, m);
              localStorage.setItem('ca-p-t1-stars-' + l.id, '["moves","done"]');
              localStorage.setItem('ca-p-t1-game', JSON.stringify({ player: 't1', hist: [s, lost == 'true' ? { ...n, lost: { out: true, escaped: true } } : n], lv: e, fails: {}, stepAt: [], sign: JSON.stringify([l.id, l.map, l.enemies, l.pals, l.exit, l.gems, l.cages, 12]) })) }""", [e, lost])
            await g.reload(); await g.click('#start'); await settle(g)
            check('an old Expert save ' + name, await g.inner_text('#moves') == 'Your moves: 1' and not await g.is_visible('#over') and await g.evaluate("document.querySelectorAll('#stars .got').length") == 1, await g.inner_text('#moves'))

        # Worlds: every theme is a card with its own picture, one is open, all levels can be played, and names only show inside a level
        g = await page(); await g.click('#toworlds')
        for w in range(3):
            await g.click(f'#tabs [data-w="{w}"]'); m = await g.evaluate("""w => { const all = [...document.querySelectorAll('#list section')], t = document.querySelector('#list').innerText + [...document.querySelectorAll('#list [aria-label]')].map(x => x.ariaLabel).join();
              return [all.length == WORLDS[w].levels.length / 8 && new Set(all.map(x => x.querySelector('svg').innerHTML)).size == all.length, all.filter(x => x.querySelector('[aria-expanded=true]')).length, [...document.querySelectorAll('.lvls button')].filter(b => b.checkVisibility()).length, document.querySelectorAll('.lvls button:enabled').length == WORLDS[w].levels.length, WORLDS[w].levels.filter(l => t.includes(l.name) && !WORLDS[w].parts.some(p => p.includes(l.name))).map(l => l.name)] }""", w)
            check(f'cards of world {w + 1}: a picture each, one open with eight levels, everything can be played, no names', m[0] and m[1] == 1 and m[2] == 8 and m[3] and not m[4], m)
        OPEN = "[...document.querySelectorAll('#list section')].map((x, i) => x.querySelector('[aria-expanded=true]') && x.lastElementChild.checkVisibility() ? i : '').join('')"
        await g.set_viewport_size({'width': 390, 'height': 844}); await g.click('#tabs [data-w="2"]'); one = [await g.evaluate(OPEN)]
        c5 = g.locator('#list [data-k="5"]'); await c5.scroll_into_view_if_needed(); y = (await c5.bounding_box())['y']; await c5.click(); one.append(await g.evaluate(OPEN)); moved = abs((await c5.bounding_box())['y'] - y)
        await g.click('#wback'); await g.click('#toworlds'); await g.click('#tabs [data-w="2"]'); one.append(await g.evaluate(OPEN)); await g.wait_for_timeout(450); await c5.click(); one.append(await g.evaluate(OPEN))
        check('a tap on a picture opens its levels and closes the others, and a second tap closes it', one == ['0', '5', '5', ''], one)
        check('the picture stays under the finger', moved < 2, moved)
        await level(g, 90); await settle(g); await g.click('#toworlds2'); await g.click('#tabs [data-w="2"]'); await g.go_back(); await g.click('#toworlds2'); await g.wait_for_timeout(100)
        check('from a level, Worlds opens at that level', await g.evaluate("(() => { const b = document.querySelector('#list [data-i=\"90\"]').getBoundingClientRect(); return b.height > 0 && b.top >= 0 && b.bottom <= innerHeight })()"))
        await g.click('#wback'); check('and Back returns to the level', await g.is_visible('#board'))
        g = await page(390, 844); await g.click('#toworlds'); await g.dblclick('#list [data-k="1"]'); check('a double tap opens a card once', await g.evaluate(OPEN) == '1')
        for w, h, lang in ((320, 568, 'fr'), (360, 740, 'nl'), (390, 844, 'fr'), (768, 1024, 'nl'), (844, 390, 'fr'), (1366, 625, 'en'), (1920, 950, 'fr'), (3840, 2000, 'nl')):
            g = await page(w, h, locale=lang); await g.click('#toworlds'); bad = await g.evaluate("""() => { const bad = []; for (let k = 0; k < 3; k++) { document.querySelector(`#tabs [data-w="${k}"]`).click();
              document.querySelectorAll('#list [data-k]').forEach(b => { if (b.ariaExpanded != 'true') b.click(); const r = b.getBoundingClientRect(), d = b.closest('section').lastElementChild.getBoundingClientRect(), low = Math.min(...[...b.closest('section').querySelectorAll('.lvls button')].map(x => x.offsetHeight));
                if (document.documentElement.scrollWidth > innerWidth || [...b.children].some(x => x.scrollWidth > x.clientWidth + 1 && x.tagName == 'SPAN') || d.top < r.bottom - 1 || d.top > r.bottom + 40 || low < 44) bad.push([k, b.innerText, document.documentElement.scrollWidth, Math.round(d.top - r.bottom), low]) }) } return bad }""")
            check(f'cards {w}x{h} {lang}: titles fit, levels right below their picture', not bad, (len(bad), bad[:3]))

        # Expert is one road. A new player can only open the first level, and a closed one says which level comes first
        STONES = "[...document.querySelectorAll('.stone')].map(b => ['done', 'now', 'shut'].filter(x => b.classList.contains(x)).join('+') || 'open')"
        async def road(g):
            if not await g.is_visible('#tabs'): await g.click('#toworlds' if await g.is_visible('#toworlds') else '#toworlds2')
            await g.click('#tabs [data-w="3"]'); return await g.evaluate(STONES)
        IN = "q => { const b = document.querySelector(q)?.getBoundingClientRect(); return !!b && b.top >= 60 && b.bottom <= innerHeight && b.left >= 0 && b.right <= innerWidth }"
        g = await page(390, 844); is_ = await road(g); check('a new player can only open the first Expert level', is_ == ['now'] + ['shut'] * 63, is_[:6])
        await g.locator('.stone').nth(5).click(force=True); one = [await g.inner_text('.tell'), await g.inner_text('#shutsay'), await g.get_attribute('.stone >> nth=5', 'aria-label')]
        await g.focus('.stone >> nth=3'); await g.keyboard.press('Enter'); one.append(await g.inner_text('.tell'))
        check('a closed level says which one comes first and opens nothing', one == ['Finish level 1 first', 'Finish level 1 first', 'Level 6, locked', 'Finish level 1 first'] and await g.is_visible('#list') and await g.evaluate("document.activeElement.innerText.trim()") == '4', one)
        await g.click('.stone >> nth=0'); await settle(g); await g.click('#cskip'); name = await g.inner_text('#where'); await g.locator('#levels [data-i="297"]').click(force=True)
        check('the numbers inside a level are closed too', await g.inner_text('#where') == name and await g.inner_text('#page small') == 'Finish level 1 first' and await g.evaluate("document.querySelectorAll('#levels [aria-disabled]').length") == 7, await g.inner_text('#page small'))
        await solo(g, 296); opened = await g.evaluate("document.querySelectorAll('#levels [aria-disabled]').length"); await g.click('#next'); await settle(g); is_ = await road(g)
        check('winning a level opens the next one', opened == 6 and is_ == ['done', 'now'] + ['shut'] * 62, (opened, is_[:4]))
        await g.click('#wback'); await g.click('#tohome'); await g.click('#who'); await g.click('#plist [data-p="new"]'); await join(g, 'Noor'); is_ = await road(g); check('another player on the same device starts at the first one', is_ == ['now'] + ['shut'] * 63, is_[:4])
        # What somebody won or started when every level was still open stays open
        g = await page(390, 844); await g.evaluate("""() => { const all = WORLDS[3].levels; for (const i of [0, 1, 2, 3, 4, 8]) localStorage.setItem('ca-p-t1-stars-' + all[i].id, '["done"]');
          const l = all[29], s = newGame(l), n = play(l, s, moves(l, s).find(m => !m.watchers.length)); localStorage.setItem('ca-p-t1-game', JSON.stringify({ player: 't1', hist: [s, n], lv: 325, fails: {}, stepAt: [], sign: JSON.stringify([l.id, l.map, l.enemies, l.pals, l.exit, l.gems, l.cages]) })) }""")
        await g.reload(); is_ = await road(g); want = ['done'] * 5 + ['open', 'shut', 'shut', 'done', 'open'] + ['shut'] * 19 + ['now'] + ['shut'] * 34
        await g.locator('.stone').nth(11).click(force=True); one = [await g.inner_text('.tell')]; await g.locator('.stone').nth(7).click(force=True); one.append(await g.inner_text('.tell'))
        check('older wins and a level in progress stay open', is_ == want and one == ['Finish level 10 first', 'Finish level 6 first'], (is_[:12], is_[29], one))
        await g.click('#wback'); await g.click('#start'); await settle(g); check('and that level goes on', await g.inner_text('#moves') == 'Your moves: 1' and await g.inner_text('#levels .on') == '30', await g.inner_text('#levels .on'))
        # The road opens where you are, its bar takes you to the top, to your level and to the castle, and the last level leads there
        for won in (0, 27, 63, 64):
            g = await page(390, 844); await g.evaluate("n => WORLDS[3].levels.slice(0, n).forEach(l => localStorage.setItem('ca-p-t1-stars-' + l.id, '[\"done\"]'))", won); await g.reload(); is_ = await road(g); await g.wait_for_timeout(100); see = [await g.evaluate(IN, '.stone.now') or won == 64]
            await g.click('.march .castle'); await g.wait_for_timeout(1500); see.append(await g.evaluate(IN, '.stone.last')); await g.click('.march .track'); await g.wait_for_timeout(1500); see.append(await g.evaluate(IN, '.stone.now' if won < 64 else '.stone.last'))
            await g.click('.march .up'); await g.wait_for_timeout(1500); see.append(await g.evaluate('scrollY') == 0 and await g.is_visible('#tabs'))
            blue = await g.evaluate("[document.querySelector('.keep').src.includes('blue') && !!document.querySelector('.king'), document.querySelector('.march .track i').style.width]")
            check(f'the road after {won} levels: opens where you are, and the bar works', all(see) and is_ == ['done'] * won + ['now'] * (won < 64) + ['shut'] * (63 - won) and blue == [won == 64, f'{won / .64:g}%'], (see, blue, is_[:3]))
            if won == 63:
                await level(g, 359); await settle(g); await solo(g, 359); to = await g.inner_text('#next'); await g.click('#next'); await g.wait_for_timeout(300)
                check('after the last level you come to the castle, and it is yours', to == 'To the Red Castle' and await g.evaluate(IN, '.stone.last') and await g.evaluate("document.querySelector('.keep').src.includes('blue') && !!document.querySelector('.king') && !document.querySelector('.stone.now')"), to)
        for w, h, lang in ((320, 568, 'fr'), (360, 740, 'nl'), (390, 844, 'fr'), (699, 900, 'nl'), (768, 1024, 'fr'), (844, 390, 'nl'), (1366, 625, 'en'), (1920, 950, 'fr'), (3840, 2000, 'nl')):
            g = await page(w, h, locale=lang); await road(g); bad = await g.evaluate("""() => { const bad = [], way = document.querySelector('.way').getBoundingClientRect(), all = [...document.querySelectorAll('.stone')].map(b => b.getBoundingClientRect()), sign = document.querySelector('.board'), s = sign.getBoundingClientRect();
              if (document.documentElement.scrollWidth > innerWidth) bad.push('wider than the screen'); if (sign.scrollHeight > sign.clientHeight + 1 || sign.scrollWidth > sign.clientWidth + 1 || s.left < way.left || s.right > way.right || s.bottom > way.bottom) bad.push('sign');
              all.forEach((a, i) => { if (a.width < 44 || a.left < way.left || a.right > way.right || a.top < way.top || a.bottom > way.bottom) bad.push('level ' + (i + 1) + ' ' + Math.round(a.width)); if (a.left < s.right && a.right > s.left && a.top < s.bottom && a.bottom > s.top) bad.push('sign on level ' + (i + 1));
                all.slice(0, i).forEach((b, k) => { if (Math.hypot(a.x + a.width / 2 - b.x - b.width / 2, a.y + a.height / 2 - b.y - b.height / 2) < (a.width + b.width) / 2) bad.push('levels ' + (k + 1) + ' and ' + (i + 1)) }) });
              for (const b of document.querySelectorAll('.stone.shut')) { b.click(); const t = document.querySelector('.tell').getBoundingClientRect(); if (t.left < 0 || t.right > innerWidth) bad.push('message at ' + b.innerText.trim()) } return bad }""")
            check(f'road {w}x{h} {lang}: every level inside it, none on another, sign and messages fit', not bad, (len(bad), bad[:4]))
            pics = await g.evaluate("""async () => { const all = [...document.querySelectorAll('#list img')], bad = []; for (const i of all) { try { await i.decode() } catch { bad.push(i.src.split('/').pop()) } }
              const b = [...document.querySelectorAll('.way .land')].map(i => i.getBoundingClientRect()), way = document.querySelector('.way').getBoundingClientRect(); b.forEach((r, k) => { if (k && b[k - 1].bottom < r.top + .5) bad.push('a gap above picture ' + (k + 1)) });
              if (b[0].top > way.top + 1 || b[b.length - 1].bottom < way.bottom - 1 || b[0].right < way.right - 1) bad.push('the pictures do not fill the road'); return bad }""")
            check(f'road {w}x{h}: all pictures there, without gaps', not pics, pics[:4])

        # A page that paints while nobody touches it, or that asks for a very big drawing, can freeze the graphics chip of a phone. Expert once did both.
        SHAPES = "document.querySelectorAll('#list path, #list circle, #list ellipse, #list rect, #list use, #list line, #list polygon').length"
        g = await page(390, 760); await g.evaluate("[0, 1, 2, 3].forEach(i => localStorage.setItem('ca-p-t1-stars-' + WORLDS[3].levels[i].id, '[\"done\"]'))"); await g.reload(); await g.click('#toworlds'); size = []
        async def paints():
            if BROWSER != 'chromium': return 0
            cdp = await g.context.new_cdp_session(g); got, done = [], asyncio.Event(); cdp.on('Tracing.dataCollected', lambda e: got.extend(e['value'])); cdp.on('Tracing.tracingComplete', lambda e: done.set())
            await cdp.send('Tracing.start', {'transferMode': 'ReportEvents', 'traceConfig': {'includedCategories': ['cc', 'devtools.timeline', 'disabled-by-default-devtools.timeline']}}); await g.wait_for_timeout(1500); await cdp.send('Tracing.end'); await done.wait(); await cdp.detach()
            return sum(e['name'] == 'RasterTask' and e['ph'] == 'X' for e in got)
        quiet = {}
        for w in range(4): await g.click(f'#tabs [data-w="{w}"]'); await g.wait_for_timeout(1200); size.append(await g.evaluate(SHAPES)); quiet[f'world {w + 1}'] = await paints(); await g.evaluate('scrollTo(0, 0)')
        await g.click('#wback'); await g.click('#tohome') if await g.is_visible('#tohome') else None; await g.wait_for_timeout(800); quiet['home'] = await paints()
        g = await page(390, 760); await level(g, 0, False); await g.wait_for_timeout(1000); quiet['explanation'] = await paints(); await g.click('#cskip'); await g.wait_for_timeout(800); quiet['level'] = await paints(); await solo(g, 0); await g.wait_for_timeout(1000); quiet['win'] = await paints()
        check('no page paints while nobody touches it', max(quiet.values()) <= 2, quiet); check('Expert is a lighter page than the other worlds', size[3] < min(size[:3]), size)

        # The part of the road where you are is there before you open Expert
        for w, kind in ((390, 'phone'), (1366, 'wide')):
            c = await browser.new_context(viewport={'width': w, 'height': 760}); g = await c.new_page(); asked = []; g.on('request', lambda r: '/art/' in r.url and asked.append(r.url.split('/')[-1].split('.')[0]))
            await g.goto(URL); await g.evaluate("localStorage.setItem('ca-players', '[{\"id\":\"t1\",\"name\":\"Tess\",\"face\":\"R\"}]'); localStorage.setItem('ca-player', 't1'); for (let i = 0; i < 30; i++) localStorage.setItem('ca-p-t1-stars-' + WORLDS[3].levels[i].id, '[\"done\"]')"); await g.reload(); await g.wait_for_timeout(300); home = len(asked)
            await g.click('#toworlds'); await g.click('#tabs [data-w="0"]'); await g.wait_for_timeout(500); early = asked[:]; await g.click('#tabs [data-w="3"]')
            seen = await g.evaluate("[...document.querySelectorAll('.way .land')].filter(i => { const r = i.getBoundingClientRect(); return r.bottom > innerHeight * .3 && r.top < innerHeight * .7 }).map(i => i.src.split('/').pop().split('.')[0])")
            check(f'the road is fetched while you look at another world, {kind}', home == 0 and seen and set(seen) <= set(early) and 'castle-red' in early, (home, seen, early)); await c.close()

        # A device can remember an old page or an old file. The game has to notice, and open itself again
        here = (ROOT / 'index.html').read_text(encoding='utf8'); V = re.search(r"VERSION='([\d-]+)'", (ROOT / 'game.js').read_text(encoding='utf8'))[1]
        for what, url, body, kind in (('an old page', URL, here.replace(V, '20261231-1'), 'text/html'), ('a page from before the numbers', URL, re.sub(r'\?v=[\d-]+|<meta name="version"[^>]*>', '', here), 'text/html'), ('a page that asks for a file that is gone', URL, here.replace('?v=' + V, '?v=20261231-2').replace(f'<meta name="version" content="{V}">', '').replace('<script src="game.js', '<script src="road.js?v=20261231-2"></script><script src="game.js'), 'text/html'),
                ('old levels', '**/levels.js*', (ROOT / 'levels.js').read_text(encoding='utf8').replace(V, '20261230-1'), 'text/javascript'), ('older levels, without a number', '**/levels.js*', (ROOT / 'levels.js').read_text(encoding='utf8').replace('(globalThis.PARTS', '//'), 'text/javascript')):
            c = await browser.new_context(viewport={'width': 390, 'height': 844}); await c.add_init_script("localStorage.setItem('ca-players', '[{\"id\":\"t1\",\"name\":\"Tess\",\"face\":\"R\"}]'); localStorage.setItem('ca-player', 't1')"); g = await c.new_page(); used = []
            async def stale(r):  # what the device remembers, until it asks for something new
                if used and kind != 'text/html': return await r.continue_()
                used.append(1); await r.fulfill(status=200, content_type=kind, body=body)
            await c.route(url, stale); await g.goto(URL); await g.wait_for_timeout(900); at_ = g.url
            await g.click('#toworlds'); await g.click('#tabs [data-w="3"]'); n = await g.locator('.stone').count()
            check(f'{what}: the page opens itself again and works', used and at_.split('#')[0].endswith('?v=' + V) and n == 64 and not await g.locator('#old').count(), (at_, n)); await c.close()

        # A phone can bring back a whole old version out of its memory. The game asks which version is online, and opens itself again without losing the level
        NEW = '20991231-1'
        for what, answer, again in (('the same version is online', V, False), ('an older version is online', '20261230-9', False), ('no internet', None, False), ('the number is not there', '', False), ('something else than a number comes back', '<b>20991231-1</b>', False), ('a newer version is online', NEW + '\n', True)):
            c = await browser.new_context(viewport={'width': 390, 'height': 844}); await c.add_init_script("localStorage.setItem('ca-players', '[{\"id\":\"t1\",\"name\":\"Tess\",\"face\":\"R\"}]'); localStorage.setItem('ca-player', 't1')"); g = await c.new_page(); loads, asks, wrong, says = [], [], [], [answer]
            g.on('request', lambda r: r.is_navigation_request() and loads.append(r.url)); g.on('pageerror', lambda e: wrong.append(str(e)))
            async def number(r):
                asks.append(1); a = says[0]
                await (r.abort() if a is None else r.fulfill(status=200 if a else 404, content_type='text/plain', body=a or 'not found'))
            await c.route('**/version.txt*', number); await g.goto(URL); await g.wait_for_timeout(1200); await g.click('#toworlds'); await g.wait_for_timeout(300)
            check(f'{what}: the page opens {"again, once" if again else "only once"}', len(loads) == (2 if again else 1) and g.url.split('#')[0].endswith('?v=' + NEW) == again and len(asks) <= 2 and not wrong and await g.is_visible('#worlds'), (loads, len(asks), wrong))
            if answer == V:  # somebody comes back to the game after a while, in the middle of a level
                LATER = "(() => { const d = Date.now.bind(Date); Date.now = () => d() + 6e5; document.dispatchEvent(new Event('visibilitychange')) })()"; WHERE = "[document.querySelector('#where').textContent, document.querySelector('#moves').textContent, document.querySelector('#undo').disabled, !document.querySelector('#play').hidden]"
                await g.evaluate("document.querySelector('#list [data-i=\"1\"]').click()"); await g.wait_for_timeout(500)
                if await g.is_visible('#cskip'): await g.click('#cskip')
                await g.evaluate("document.querySelector('#pads .dest').dispatchEvent(new MouseEvent('click', { bubbles: true }))"); await g.wait_for_timeout(900); before = await g.evaluate(WHERE)
                await g.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); await g.wait_for_timeout(300); check('it does not ask again within five minutes', len(asks) == 1, len(asks))
                says[0] = NEW; await g.evaluate(LATER); await g.wait_for_timeout(1500); after = await g.evaluate(WHERE)
                check('a newer version in the middle of a level: the level goes on where it was', len(loads) == 2 and before == after and before[3] and not before[2] and not wrong, (loads, before, after, wrong))
            await c.close()
        c = await browser.new_context(viewport={'width': 390, 'height': 844}); g = await c.new_page(); loads = []; g.on('request', lambda r: r.is_navigation_request() and loads.append(r.url)); await g.goto(URL); await g.click('#toworlds'); await g.fill('#pname', 'Te'); await g.wait_for_timeout(300)
        await c.route('**/version.txt*', lambda r: r.fulfill(status=200, content_type='text/plain', body=NEW)); await g.evaluate(LATER); await g.wait_for_timeout(900); typing = len(loads); await g.fill('#pname', 'Tess'); await g.click('#psave'); await g.wait_for_timeout(1500)
        check('a newer version waits until somebody has typed a name', typing == 1 and len(loads) == 2 and await g.evaluate("JSON.parse(localStorage.getItem('ca-players'))[0].name") == 'Tess' and await g.is_visible('#play'), (typing, loads, g.url)); await c.close()

        # Explanations: a player gets each one once, in the first level that needs it, whatever world that is in
        SAYS = """() => { const out = []; for (let k = 0; k < 40 && !document.querySelector('#coach').hidden; k++) { out.push(document.querySelector('#coach h2').textContent); const n = document.querySelector('#cnext'); if (!n) { document.querySelector('#cskip').click(); break } n.click() } return out }"""
        g = await page()
        at = await g.evaluate("(() => { const all = WORLDS.flatMap(w => w.levels), i = (w, p) => all.indexOf(WORLDS[w].levels[WORLDS[w].parts.indexOf(p) * 8]); return { first: i(0, 'Bait'), later: i(1, 'Bait'), next: i(2, 'Bait'), other: i(1, 'Blockers') } })()")
        g = await page(); await level(g, at['later'], False); new = await g.evaluate(SAYS); await level(g, at['next'], False); again = await g.evaluate(SAYS); await level(g, at['first'], False); home = await g.evaluate(SAYS)
        check('a new thing is explained in the first level that has it, also in a later world', 'Green is bait' in new and 'You have the key' in new and 'Danger tiles' in new, new)
        check('and not again in another world or in the level that teaches it', again == [] and home == [], (again, home))
        await g.click('#explain'); check('“Explain this level” still has it', 'Green is bait' in await g.evaluate(SAYS))
        await level(g, at['later'], False); await g.click('#explain'); check('and it is there again in the level where it was shown', 'Green is bait' in await g.evaluate(SAYS))
        await level(g, at['other'], False); check('only what is new is explained', await g.evaluate(SAYS) == ['Purple blocks', 'Close the line'])
        # Skipping the short lines of a later level doesn't take away the real lessons in Beginner; reading them to the end does. The first steps always teach the pieces
        g = await page(); await level(g, at['next'], False); await g.click('#cskip'); await level(g, at['next'] + 1, False); quiet = await g.evaluate(SAYS); await level(g, at['first'], False); lesson = await g.evaluate(SAYS); await level(g, at['first'] + 1, False)
        check('a skipped explanation comes back once, in the level that teaches it', 'Green is bait' in lesson and 'Green is bait' not in quiet and await g.evaluate(SAYS) == [], (quiet, lesson))
        g = await page(); await level(g, 296, False); await g.evaluate(SAYS); await level(g, at['first'], False); check('an explanation that was read does not', await g.evaluate(SAYS) == [])
        await level(g, 1, False); check('the first steps still show how the pieces move', 'You are a knight' in await g.evaluate(SAYS))
        # An explanation that asks for a button points at that button, and it is in view on a small phone
        g = await page(360, 640); await level(g, 4, False)
        while await g.is_visible('#cnext'): await g.click('#cnext')
        await follow(g); await g.wait_for_timeout(200)
        check('“Become the knight” marks the button', await g.inner_text('#coach h2') == 'Become the knight' and await g.evaluate("(() => { const b = document.querySelector('#forms [data-t=N]'), r = b.getBoundingClientRect(); return !!b.getAttribute('style') && r.top >= 0 && r.bottom <= innerHeight + 1 && !document.querySelector('.dest .tip') })()"), await g.inner_text('#coach'))
        for name, js in (('won before', "localStorage.setItem('ca-p-t1-stars-a-tasty-bishop', '[\"done\"]')"), ('explained before', "localStorage.setItem('ca-p-t1-seen-a-tasty-bishop', '1')")):
            g = await page(); await g.evaluate(js); await g.reload(); await level(g, at['later'], False); check(f'an old player who had it {name} doesn’t get it again', await g.evaluate(SAYS) == [])
        await g.click('#tohome'); await g.click('#who'); await g.click('#plist [data-p="new"]'); await join(g, 'Noor'); await level(g, at['later'], False); check('another player on the same device does', 'Green is bait' in await g.evaluate(SAYS))
        g = await page(); await level(g, at['later'], False); await g.click('#cnext'); await g.click('#cnext'); t = await g.inner_text('#coach h2'); await g.reload(); await g.wait_for_timeout(200); same = await g.inner_text('#coach h2'); await level(g, at['first'], False)
        check('a refresh goes on at the same line, and half an explanation doesn’t count', t == same == 'Green is bait' and 'Green is bait' in await g.evaluate(SAYS), (t, same))
        ORDER = """back => { const all = WORLDS.flatMap(w => w.levels), q = s => document.querySelector(s), out = []; for (const l of back ? [...all].reverse() : all) { const i = all.indexOf(l); location.hash = 'worlds'; q('#tabs [data-w="' + WORLDS.findIndex(w => w.levels.includes(l)) + '"]').click(); const b = q('#list [data-i="' + i + '"]'); if (b.getAttribute('aria-disabled')) continue; b.click(); if (!q('#coach').hidden) { const said = []; for (let k = 0; k < 40 && !q('#coach').hidden; k++) { said.push(q('#coach h2').textContent); (q('#cnext') || q('#cskip')).click() } out.push([l.id, said]) } } return out }"""
        g = await page(); await g.click('#toworlds'); there = await g.evaluate(ORDER, False); want = await g.evaluate("WORLDS.flatMap(w => w.levels).filter(l => l.intro).map(l => l.id)")
        check('from the first level to the last, only the levels that teach something explain it', [x[0] for x in there] == want, [x[0] for x in there if x[0] not in want])
        late = []
        for i in range(297, 360):
            await level(g, i, False)
            if await g.is_visible('#coach'): late.append(i + 1)
        check('and Expert explains nothing to somebody who saw all that', not late, late)
        g = await page(); await g.click('#toworlds'); back = [t for x in (await g.evaluate(ORDER, True))[:-8] for t in x[1] if t != 'Your turn']  # the first eight levels are exercises: only a win makes them unnecessary
        check('from the last level to the first, nothing is explained twice', len(back) == len(set(back)) and len(back) > 15, (len(back), sorted(t for t in set(back) if back.count(t) > 1)))

        # Legend: what is in the level and nothing else, on every level; closes by button, Escape and a tap outside
        for w, h, lang in ((1366, 700, 'en'), (390, 844, 'nl'), (360, 640, 'fr'), (1920, 950, 'en'), (3840, 2000, 'nl')):
            g = await page(w, h, locale=lang); await level(g, 359); await settle(g); await g.click('#tolegend')
            m = await g.evaluate("(() => { const d = document.querySelector('#legend'), b = d.getBoundingClientRect(); return [d.open, b.left >= 0 && b.right <= innerWidth + 1 && b.top >= 0 && b.bottom <= innerHeight + 1, d.scrollWidth <= d.clientWidth + 1, document.querySelectorAll('#lines li').length, document.querySelector('#lclose').offsetHeight] })()")
            await g.click('#lclose'); shut = not await g.is_visible('#legend'); await g.click('#tolegend'); await g.keyboard.press('Escape'); shut = shut and not await g.is_visible('#legend')
            await g.click('#tolegend'); await g.mouse.click(w / 2, 4); check(f'legend {w}x{h} {lang}', m[0] and m[1] and m[2] and m[3] > 12 and m[4] >= 44 and shut and not await g.is_visible('#legend'), (m, shut))
        g = await page(); await unlock(g); await g.click('#toworlds'); wrong = await g.evaluate("""() => { const bad = [], q = s => document.querySelector(s), has = { Green: l => l.pals?.some(p => p.k == 'green'), Purple: l => l.pals?.some(p => p.k == 'purple'), 'Partner:': l => l.pals?.filter(p => p.k == 'blue').length == 1, 'Partners:': l => l.pals?.filter(p => p.k == 'blue').length > 1, Cage: l => l.cages?.length, Lantern: l => l.lamps?.length, 'Golden star': l => l.gems?.length && !l.locked, 'Golden key': l => l.locked, 'You: only you have the key': l => !l.goal && l.pals?.length,
            'Gate:': l => !l.goal && !l.locked, 'Locked gate': l => !l.goal && l.locked, Tower: l => l.goal == 'king', Striped: l => l.enemies.length, Number: l => l.pals?.some(p => p.left !== undefined), Dotted: l => l.enemies.some(e => e.patrol || e.route), 'Gold ring': l => l.pals?.length, 'Red king: follows': l => l.enemies.some(e => e.hunt), 'Guard with': l => l.enemies.some(e => e.shy), 'Red dashes': l => l.pals?.some(p => p.k == 'green'), 'Red guard': l => l.enemies.some(e => !e.hunt && !e.route && !e.shy && e.t != 'K') && l.captured != 'statue', 'Orange guard': l => l.captured == 'statue' && l.enemies.some(e => e.t != 'K'), 'Frame of dots': l => l.enemies.some(e => e.patrol || e.route || e.hunt), 'Blue tile': () => 1, 'You:': () => 1 };
          WORLDS.flatMap(w => w.levels).forEach((l, i) => { location.hash = 'worlds'; document.querySelector('#tabs [data-w="' + WORLDS.findIndex(w => w.levels.includes(l)) + '"]').click(); q('#list [data-i="' + i + '"]').click(); q('#tolegend').click(); const t = [...document.querySelectorAll('#lines li span')].map(x => x.innerText); q('#lclose').click();
            for (const k in has) if (t.some(x => x.startsWith(k)) != !!has[k](l)) bad.push(l.id + ' ' + k) }); return bad }""")
        check(f'legend shows what is in the level on all {n} levels', not wrong, (len(wrong), wrong[:6]))
        names = await g.evaluate("document.title + '|' + [...document.querySelectorAll('h1')].map(x => x.textContent || x.querySelector('img').alt).join()"); check('the name is Guarded Passage everywhere', names.count('Guarded Passage') == 3 and 'Chess Adventure' not in await g.content(), names)
        # The visit counter: one visit and one play, only on the public site
        c = await browser.new_context(); g = await c.new_page(); told = []
        async def site(r):
            if 'goatcounter' in r.request.url: told.append(r.request.url); return await r.fulfill(status=200, content_type='image/gif', body='')
            x = await c.request.get(URL.rsplit('/', 1)[0] + r.request.url.split('Guarded-Passage')[1]); await r.fulfill(response=x)
        await c.route('**/*', site)
        await g.add_init_script("Object.defineProperty(navigator,'webdriver',{get:()=>false})"); await g.add_init_script(PLAYER)
        await g.goto('https://netognos.github.io/Guarded-Passage/index.html'); await g.click('#start'); await g.click('#tohome'); await g.click('#start'); await g.wait_for_timeout(300)
        check('counts one visit and one play', len(told) == 2 and 'p=%2F&e=false' in told[0] and 'p=play&e=true' in told[1], told)
        check('no script errors', not errors, errors[:3])
        await browser.close()
    print('\nAll good' if not failed else f'\n{len(failed)} failed'); raise SystemExit(bool(failed))

asyncio.run(main())
