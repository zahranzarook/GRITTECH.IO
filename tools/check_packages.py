"""Opens every built download (downloads/packages/<id>/) in a headless browser and reports page errors.
Run: python3 tools/check_packages.py   (files are served to the browser straight from disk, no server needed)
Screenshots go to /tmp/package-<id>.png."""
import asyncio, mimetypes, pathlib, sys
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent / 'downloads/packages'
mimetypes.add_type('text/javascript', '.js')


async def serve(route):
    path = ROOT / route.request.url.split('://pkg.test/', 1)[1].split('?')[0]
    if path.is_dir(): path = path / 'index.html'
    if path.is_file(): await route.fulfill(path=str(path), content_type=mimetypes.guess_type(str(path))[0] or 'application/octet-stream')
    else: await route.fulfill(status=404, body='not found')

PAGES = ['ember-restaurant', 'atlas-travel', 'bite-food-app', 'haven-estates', 'velo-drive', 'lacquerie-nail-salon', 'grit-fit-app/preview', 'nexus-saas-theme', 'grit-ui-bundle']


async def main():
    failed = False
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        for name in PAGES:
            page = await browser.new_page(viewport={'width': 1280, 'height': 800})
            await page.route('http://pkg.test/**', serve)
            problems = []
            page.on('pageerror', lambda e, out=problems: out.append('script error: ' + str(e)[:200]))
            page.on('response', lambda r, out=problems: out.append(f'{r.status} {r.url[:120]}') if r.status >= 400 and 'pkg.test' in r.url else None)
            await page.goto(f'http://pkg.test/{name}/', wait_until='load')
            await page.wait_for_timeout(2500)
            await page.screenshot(path=f"/tmp/package-{name.replace('/', '-')}.png")
            print(name, 'OK' if not problems else problems[:8])
            failed = failed or bool(problems)
            await page.close()
        await browser.close()
    if failed: sys.exit(1)

asyncio.run(main())
