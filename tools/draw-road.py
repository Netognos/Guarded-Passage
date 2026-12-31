"""Draws the road of Expert once, and saves it as pictures in art/. Run it after a change in road.js.

    pip install playwright pillow && playwright install chromium
    python3 tools/draw-road.py

It prints the line with the places of the levels, for ROADS in game.js. test.js checks that both still agree.
"""
import asyncio, io, json, pathlib, re
from PIL import Image
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
ART = ROOT / 'art'
game = (ROOT / 'game.js').read_text(encoding='utf8')
cut = lambda a, z: game[game.index(a):game.index(z, game.index(a))]
PIECE = 'let uid=0;' + cut('const SKIN=', 'const STAR=') + cut('const BODY=', 'let uid=0') + cut('const MARK=', '// In some levels a captured')

async def main():
    ART.mkdir(exist_ok=True)
    async with async_playwright() as p:
        browser = await p.chromium.launch(); page = await browser.new_page()
        await page.set_content('<body style="margin:0;background:none"></body>')
        await page.add_script_tag(content=PIECE + (ROOT / 'tools/road.js').read_text(encoding='utf8') + ';window.R=ROAD(piece)')
        data = {}
        # name, wide screen?, pixels per unit, height of one picture. A phone shows two or three of them at a time.
        for name, wide, zoom, part in (('phone', 'false', 2.5, 480), ('wide', 'true', 2, 500)):
            m = await page.evaluate(f'(()=>{{const{{W,H,spots,board,door}}=R.mountain({wide});return{{W,H,spots:spots.map(p=>[Math.round(p.x),Math.round(p.y)]),board,door}}}})()')
            data[name] = m; n = -(-m['H'] // part)
            for old in ART.glob(f'road-{name}-*'): old.unlink()
            for k in range(n):
                y, h = k * part, min(part + 2, m['H'] - k * part)  # two units more than needed, so that no line shows between two pictures
                shot = await browser.new_page(viewport={'width': m['W'], 'height': h}, device_scale_factor=zoom)
                await shot.set_content('<body style="margin:0"></body>')
                await shot.evaluate('([s, b]) => { document.body.innerHTML = `<svg width="${b[2]}" height="${b[3]}" viewBox="${b.join(" ")}" style="display:block">${s}</svg>` }', [await page.evaluate(f'R.mountain({wide}).svg()'), [0, y, m['W'], h]])
                save(await shot.screenshot(), f'road-{name}-{k + 1}.webp'); await shot.close()
        # The castle twice: with the red king, and after the last level, when your own piece stands on it. That piece is drawn by the game.
        for name, js in (('castle-red', "R.castle(false,piece('K','foe'))"), ('castle-blue', "R.castle(true,'')")):
            shot = await browser.new_page(viewport={'width': 344, 'height': 354}, device_scale_factor=3)
            await shot.set_content('<body style="margin:0;background:none"></body>')
            await shot.evaluate('s => { document.body.innerHTML = `<svg width="344" height="354" viewBox="-172 -330 344 354" style="display:block">${s}</svg>` }', await page.evaluate(js))
            save(await shot.screenshot(omit_background=True), f'{name}.webp'); await shot.close()
        await browser.close()
    row = lambda m: f"{{W:{m['W']},H:{m['H']},board:{[round(m['board'][k]) for k in 'xyw']},door:[{round(m['door']['x'])},{round(m['door']['y'])},{m['door']['z']}],spots:{m['spots']}}}".replace(' ', '')
    print('const ROADS={phone:' + row(data['phone']) + ',wide:' + row(data['wide']) + '};')

def save(png, name):
    Image.open(io.BytesIO(png)).save(ART / name, 'WEBP', quality=82, method=6, use_sharp_yuv=True)

asyncio.run(main())
