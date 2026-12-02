"""End-to-end language checks with demo data; no network writes to the real backend."""
import os, re
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = os.environ.get('OUTREACH_URL', 'http://127.0.0.1:19837')
SHOTS = Path('/workspace/ui-polish-2026-12/shots/line-outreach')
SHOTS.mkdir(parents=True, exist_ok=True)
CJK = re.compile(r'[\u3400-\u9fff]')

def english(locator):
    for el in locator.all():
        if el.is_visible():
            text = el.inner_text()
            assert not CJK.search(text), f'Untranslated interface: {text!r}'

def fits(page):
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'Horizontal overflow'

with sync_playwright() as p:
    browser = p.chromium.launch()
    for width in (1280, 390):
        page = browser.new_page(locale='en-US', viewport={'width': width, 'height': 844})
        page.add_init_script("localStorage.setItem('outreach.tour.home','7'); localStorage.setItem('outreach.tour.team','7')")
        errors = []
        page.on('pageerror', lambda err: errors.append(str(err)))
        page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
        page.goto(BASE + '/?demo=team', wait_until='networkidle')
        page.wait_for_timeout(1000)
        if page.locator('.tour-skip').is_visible(): page.locator('.tour-skip').click()
        english(page.locator('#gospel-card, .sec-h, #bnav'))
        assert page.evaluate('sesName({})') == 'Outreach session'
        page.screenshot(path=str(SHOTS / f'after-{width}.png'), full_page=True)
        fits(page)
        page.locator('#new-ses').click()
        page.locator('#ses-form [name=title]').fill('A test session')
        page.locator('#language-switch').click()
        assert page.locator('#ses-form [name=title]').input_value() == 'A test session'
        assert page.locator('html').get_attribute('lang') == 'zh-Hant'
        page.locator('#language-switch').click()
        assert page.locator('#ses-form [name=title]').input_value() == 'A test session'
        english(page.locator('#ses-form'))
        page.locator('[data-act=repeat][data-k=custom]').click()
        english(page.locator('#ses-form'))
        fits(page)
        page.goto(BASE + '/?demo=session', wait_until='networkidle')
        if page.locator('.tour-skip').is_visible(): page.locator('.tour-skip').click()
        page.locator('[data-act=delSes]').click()
        english(page.locator('.modal p, .modal button'))
        page.locator('.modal [data-r="0"]').click()
        page.locator('[data-act=myQr]').first.click()
        assert page.locator('.modal.friend').is_visible()
        english(page.locator('.modal.friend'))
        page.locator('#fr-link').fill('example-id')
        page.locator('#language-switch').click()
        assert page.locator('#fr-link').input_value() == 'example-id'
        page.locator('#language-switch').click()
        assert page.locator('#fr-link').input_value() == 'example-id'
        english(page.locator('.modal.friend'))
        fits(page)
        page.reload(wait_until='networkidle')
        assert page.locator('html').get_attribute('lang') == 'en'
        page.goto(BASE + '/?demo', wait_until='networkidle')
        page.locator('#new-team').click()
        page.locator('#team-form [name=title]').fill('Draft team')
        page.locator('#language-switch').click()
        assert page.locator('#team-form [name=title]').input_value() == 'Draft team'
        assert page.locator('html').get_attribute('lang') == 'zh-Hant'
        page.locator('#language-switch').click()
        assert page.locator('#team-form [name=title]').input_value() == 'Draft team'
        english(page.locator('#team-form .field > span, #team-form [data-tone], #team-form [type=submit]'))
        page.goto(BASE + '/?demo=sum', wait_until='networkidle')
        page.locator('[data-act=sendSum]').click()
        page.wait_for_timeout(200)
        assert page.locator('#toast').inner_text(), 'Share action did not show feedback'
        english(page.locator('#toast'))
        page.goto(BASE + '/?demo=admin', wait_until='networkidle')
        english(page.locator('#adm-sum, .adm-bar, .adm-head'))
        fits(page)
        page.goto(BASE + '/?demo=join', wait_until='networkidle')
        english(page.locator('.kicker, .result-msg'))
        fits(page)
        assert not errors, errors
        page.close()
    zh = browser.new_page(locale='zh-TW', viewport={'width': 390, 'height': 844})
    zh.add_init_script("localStorage.setItem('outreach.tour.home','7'); localStorage.setItem('outreach.tour.team','7')")
    zh.goto(BASE + '/?demo', wait_until='networkidle')
    assert zh.locator('html').get_attribute('lang') == 'zh-Hant'
    assert '建立開展隊' in zh.locator('#new-team').inner_text()
    zh.locator('#new-team').click()
    assert '開展隊名稱' in zh.locator('#team-form').inner_text()
    fits(zh)
    zh.close()
    browser.close()
