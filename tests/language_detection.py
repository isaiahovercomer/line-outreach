"""Browser language defaults and remembered preference."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

url = os.environ.get('OUTREACH_URL', 'http://127.0.0.1:19837') + '/?demo&notour'
shots = Path('/workspace/ui-polish-2026-12/shots/outreach')
shots.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    browser = p.chromium.launch()
    for locale, expected in [('zh-TW', 'zh-Hant'), ('en-US', 'en'), ('ja-JP', 'en')]:
        page = browser.new_page(locale=locale, viewport={'width': 390, 'height': 844})
        page.goto(url, wait_until='networkidle')
        assert page.locator('html').get_attribute('lang') == expected, locale
        button = page.locator('#language-switch')
        box = button.bounding_box()
        assert box and box['width'] >= 44 and box['height'] >= 44
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.screenshot(path=str(shots / f'lang-{locale}.png'), full_page=True)
        button.click()
        other = 'en' if expected == 'zh-Hant' else 'zh-Hant'
        assert page.locator('html').get_attribute('lang') == other
        page.reload(wait_until='networkidle')
        assert page.locator('html').get_attribute('lang') == other
        page.close()
    page = browser.new_page(locale='ja-JP')
    page.add_init_script("Object.defineProperty(navigator, 'languages', {get: () => ['ja-JP', 'zh-Hans']})")
    page.goto(url, wait_until='networkidle')
    assert page.locator('html').get_attribute('lang') == 'zh-Hant'
    browser.close()
print('language detection passed')
