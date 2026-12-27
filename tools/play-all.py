"""Plays the whole game in a real browser: every explanation, every level for three stars, then the things
players do by accident. Needs Python with playwright (pip install playwright, playwright install chromium).

    python3 tools/play-all.py
"""
import asyncio, functools, http.server, pathlib, threading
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

def check(name, ok, info=''):
    print('ok  ' if ok else 'FAIL', name, info if not ok else '')
    if not ok: failed.append(name)

SETTLED = """() => { const q = s => document.querySelector(s), on = s => q(s) && !q(s).hidden;
  return q('#say').textContent != 'Thinking…' && (q('#pads').innerHTML != '' || on('#win') || on('#over') || (on('#coach') && !!q('#cnext'))); }"""
PLAYING = "document.querySelector('#win').hidden && document.querySelector('#over').hidden"

async def settle(g):
    await g.wait_for_function("document.querySelector('#say').textContent != 'Thinking…'", timeout=30000)
    # A pawn can be left without moves, so an empty board that outlasts red's animation is fine too.
    try: await g.wait_for_function(SETTLED, timeout=1200)
    except Exception: pass

async def follow(g):
    """Do what the gold marks say: a piece button first, otherwise the tile."""
    b = await g.query_selector('#forms button[style]')
    if b: await b.click()
    else: await g.locator('.dest:has(.tip) .pad').click(force=True, timeout=4000)
    await settle(g)

async def hint(g):
    await g.click('#hint'); await settle(g)

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        errors, outside = [], []
        async def page(w=900, h=780, init=None, locale='en-GB', player=True):
            c = await browser.new_context(viewport={'width': w, 'height': h}, locale=locale); g = await c.new_page()
            g.on('pageerror', lambda e: errors.append(str(e)))
            g.on('request', lambda r: None if r.url.startswith((URL[:20], 'data:')) else outside.append(r.url))
            if player: await g.add_init_script(PLAYER)
            if init: await g.add_init_script(init)
            await g.goto(URL); return g

        g = await page()
        await g.click('#toworlds')
        n = await g.locator('#list button').count()
        await g.click('#list [data-i="0"]')
        explained, short = 0, []
        for i in range(n):
            if i: await g.click('#next')
            await settle(g)
            if await g.is_visible('#coach'): explained += 1
            for _ in range(80):
                if not await g.is_visible('#coach') or not await g.evaluate(PLAYING): break
                if await g.query_selector('#cundo'): short.append(f'{i + 1} explanation got stuck'); break
                if await g.query_selector('#cnext'): await g.click('#cnext')
                else: await follow(g)
            if not await g.evaluate(PLAYING): await g.click('#again')
            elif await g.is_enabled('#restart'): await g.click('#restart')
            await g.uncheck('#zones')
            for _ in range(50):
                if not await g.evaluate(PLAYING): break
                await hint(g); await follow(g)
            text = await g.inner_text('#wintext') if await g.is_visible('#win') else 'not won'
            solo = 'without undo or hints' in await g.inner_text('#stars')
            if 'All three' not in text and not (solo and text.count(';') == 0 and 'still to try' in text.lower()): short.append(f'{i + 1}: {text}')
        check(f'{n} levels, every star the hints allow, {explained} explanations', not short, short)

        # The star for playing without help: replay the same moves by hand
        async def solo(g, i):
            await g.click('#toworlds2'); await g.click(f'#list [data-i="{i}"]')
            path = await g.evaluate("i => { const L = WORLDS.flatMap(w => w.levels)[i]; return bestWay(L, newGame(L)).path.map(m => ({ form: m.form, to: m.to + '', who: m.who || '' })); }", i)
            for m in path:
                await settle(g)
                if m.get('form'): await g.click(f'#forms [data-t="{m["form"]}"]'); continue
                b = g.locator(f'#forms [data-own="{m["who"]}"]') if m['who'] else g.locator('#forms [data-t]:not([disabled])').first
                if await g.locator('#forms [data-own]').count() and await b.count() and await b.is_enabled(): await b.click()
                await g.locator(f'.dest[data-to="{m["to"]}"] .pad').click(force=True)
            await g.wait_for_selector('#win:not([hidden])')
            return await g.inner_text('#wintext')
        alone = await g.evaluate("WORLDS.flatMap(w => w.levels).flatMap((l, i) => l.stars.some(s => s.solo) ? [i] : [])")
        bad = [(i + 1, t) for i in alone if 'All three' not in (t := await solo(g, i))]
        check(f'{len(alone)} stars without undo or hints', not bad, bad)
        stars = await g.evaluate("Object.keys(localStorage).filter(k => k.startsWith('ca-p-t1-stars-')).reduce((n, k) => n + JSON.parse(localStorage[k]).length, 0)")
        check('all stars saved', stars == n * 3, stars)

        # Refresh and the Back button
        g = await page(); await g.click('#toworlds'); await g.click('#list [data-i="10"]'); await settle(g)
        await hint(g); await follow(g); await hint(g); await follow(g)
        POS = "[...document.querySelectorAll('#pcs > g')].map(x => x.style.transform).join()"; before = await g.evaluate(POS); await g.reload(); await settle(g)
        check('refresh keeps the level', await g.is_visible('#board') and await g.evaluate(POS) == before)
        await g.go_back(); check('Back goes to Worlds', await g.is_visible('#list'))
        await g.go_back(); check('Back again goes Home', await g.is_visible('#start') and 'Continue' in await g.inner_text('#start'))

        # Captured, then try again; third failure offers a move
        g = await page(); await g.evaluate("localStorage.setItem('ca-p-t1-seen-guarded-passage', '1')"); await g.click('#toworlds'); await g.click('#list [data-i="48"]')
        for i in range(3):
            await g.locator('.dest[data-watched] .pad').first.click(force=True); await g.wait_for_selector('#over:not([hidden])')
            seen = await g.is_visible('#help')
            await g.click('#retry')
        check('captured three times offers help', seen)

        # Keyboard
        await g.focus('.dest'); await g.keyboard.press('Enter'); await g.wait_for_timeout(600)
        check('keyboard focus stays on the board', await g.evaluate("document.activeElement.classList.contains('dest')"))
        await g.click('#torules'); check('focus follows the view', await g.evaluate("document.activeElement.innerText") == 'Rules', await g.evaluate("document.activeElement.outerHTML.slice(0, 80)"))

        # Damaged or blocked storage
        g = await page(init="localStorage.setItem('ca-p-t1-game','{\"hist\":[1],\"lv\":2}');localStorage.setItem('ca-p-t1-stars-hello-rook','5')")
        await g.click('#start'); await settle(g); check('damaged saves', await g.is_visible('#coach'))

        async def join(g, name, piece=0):
            await g.fill('#pname', name); await g.locator('#faces button').nth(piece).click(); await g.click('#psave')
        for name, init in {'damaged player list': "if(!window.name){window.name='x';localStorage.setItem('ca-players','{\"a\":[')}",
                           'blocked storage': "Object.defineProperty(window,'localStorage',{get(){throw new Error('no')}})"}.items():
            g = await page(init=init, player=False); await g.click('#start'); await join(g, 'Mia'); await g.click('#start'); await settle(g)
            check(name, await g.is_visible('#coach'))

        # Players: the first one inherits what was played before there were players
        g = await page(player=False)
        await g.evaluate("localStorage.setItem('ca-stars-the-bait', '[\"exit\",\"fast\"]')"); await g.reload()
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
        await g.click('#list [data-i="1"]'); await settle(g); await g.click('#tohome')
        await g.click('#toscores'); board = (await g.inner_text('#table')).split()
        rows = await g.evaluate("[...document.querySelectorAll('#table li')].map(l => [l.querySelector('div b').textContent, ...[...l.querySelectorAll('p b')].map(b => +b.textContent)])")
        check('scoreboard', rows[0][0] == 'Mia' and rows[0][1] == 2 and rows[0][2] >= 3 and rows[1][1:] == [0, 0], rows)
        await g.reload(); check('scoreboard survives a refresh', await g.locator('#table li').count() == 2)
        await g.click('#sback'); await g.click('#who'); await g.locator('#plist .pl', has_text='Mia').click()
        await g.click('#toworlds'); check('back to the first player with her stars', await g.evaluate("document.querySelectorAll('#list .star[style]').length") == rows[0][2])
        await g.click('#wback'); await g.click('#who'); await g.locator('#plist .ed').first.click(); await join(g, 'Mila', 3)
        check('rename keeps the stars', 'Mila' in await g.inner_text('#plist') and f'{rows[0][2]} stars' in await g.inner_text('#plist'))
        await g.locator('#plist .ed').first.click(); await g.click('#pgone'); still = await g.is_visible('#pname'); await g.click('#pgone')
        check('remove asks first, then forgets everything', still and await g.locator('#plist .ed').count() == 1 and not await g.evaluate("Object.keys(localStorage).some(k => k.includes('the-bait'))"))

        # Phones: board and piece buttons on one screen, nothing wider than the screen
        for w, h, lang in ((360, 740, 'en'), (360, 740, 'nl'), (360, 740, 'fr'), (390, 844, 'nl')):
            g = await page(w, h, locale=lang); await g.evaluate("WORLDS.flatMap(w => w.levels).forEach(l => localStorage.setItem('ca-p-t1-seen-' + l.id, '1'))"); await g.reload()
            bad = []
            for i in (4, 6, 15, 27, 47, 54):
                await g.click('#toworlds' if await g.is_visible('#toworlds') else '#toworlds2'); await g.click(f'#list [data-i="{i}"]'); await settle(g)
                m = await g.evaluate("[document.querySelector('#forms').getBoundingClientRect().bottom, document.documentElement.scrollWidth, Math.min(...[...document.querySelectorAll('button')].filter(b => b.offsetParent).map(b => b.offsetHeight))]")
                if m[0] > h or m[1] > w or m[2] < 44: bad.append((i + 1, m))
            check(f'phone {w}x{h} {lang}', not bad, bad)

        for lang in ('nl', 'fr'):
            g = await page(360, 740, locale=lang); wide = []
            for b in ('#who', '#toscores'):
                await g.click(b); wide.append(await g.evaluate('document.documentElement.scrollWidth')); await g.click('#pback' if b == '#who' else '#sback')
            check(f'players and scoreboard fit a phone in {lang}', max(wide) == 360, wide)

        # Languages: follow the browser, switch by hand, remember it, and leave no English behind
        for lang, start, play in (('nl', 'Start', 'Werelden'), ('fr', 'Jouer', 'Mondes')):
            g = await page(locale=lang + '-BE')
            ok = await g.inner_text('#toworlds') == play and await g.inner_text('#start') == start
            await g.click('#learn'); await g.click('#rback'); await g.click('#toworlds')
            for i in range(n):
                await g.click(f'#list [data-i="{i}"]'); await settle(g)
                while await g.is_visible('#cnext'): await g.click('#cnext')
                if await g.is_visible('#cskip'): await g.click('#cskip')
                await hint(g); await follow(g); await g.click('#toworlds2')
            missing = await g.evaluate("[...(window.missing || [])]")
            check(f'{lang}: {n} levels, no text missing', ok and not missing, missing[:5])
        await g.click('#wback'); await g.click('#langs [data-l="en"]'); await g.reload()
        check('chosen language is remembered', await g.inner_text('#learn') == 'Rules' and await g.evaluate('document.documentElement.lang') == 'en')

        fonts = await g.evaluate("document.fonts.ready.then(f => [...f].filter(x => x.status == 'loaded').length)")
        check('own fonts load', fonts >= 2, fonts)
        check('nothing loaded from other sites', not outside, outside[:3])
        check('no script errors', not errors, errors[:3])
        await browser.close()
    print('\nAll good' if not failed else f'\n{len(failed)} failed'); raise SystemExit(bool(failed))

asyncio.run(main())
