"""Run against a local server: OUTREACH_URL=http://127.0.0.1:19837 python3 tests/i18n_smoke.py."""
import os
import re
from playwright.sync_api import sync_playwright

url = os.environ.get('OUTREACH_URL', 'http://127.0.0.1:19837')
with sync_playwright() as p:
    browser = p.chromium.launch()
    for width in (1280, 390):
        page = browser.new_page(viewport={'width': width, 'height': 844}, locale='en-US')
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(url + '/?demo', wait_until='networkidle')
        page.wait_for_selector('.tour-bubble')
        assert page.locator('html').get_attribute('lang') == 'en'
        assert 'Create an outreach team' in page.locator('.tour-bubble').inner_text()
        page.locator('#language-switch').click()
        page.wait_for_timeout(500)
        assert page.locator('html').get_attribute('lang') == 'zh-Hant'
        assert '建立開展隊' in page.locator('.tour-bubble').inner_text()
        page.locator('#language-switch').click()
        page.wait_for_timeout(500)
        page.locator('.tour-skip').click()
        page.wait_for_timeout(350)
        page.reload(wait_until='networkidle')
        assert page.locator('html').get_attribute('lang') == 'en'
        assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
        page.locator('.team-card').first.click()
        page.wait_for_selector('#gospel-card')
        # This card is application UI; team names, contacts and other user data are excluded.
        text = page.locator('#gospel-card').inner_text()
        assert not re.search(r'[\u3400-\u9fff]', text), f'Untranslated gospel card: {text!r}'
        heading = page.locator('.team-top .plat').inner_text()
        assert not re.search(r'[\u3400-\u9fff]', heading), f'Untranslated section heading: {heading!r}'
        assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
        if page.locator('.tour-skip').is_visible():
            page.locator('.tour-skip').click()
        page.locator('.ses-card').first.click(timeout=5000)
        page.wait_for_selector('#ses-head')
        # Navigation and session UI contain only application copy, not user records.
        for selector in ('#bnav', '#ses-head .act-row', '#my-rec .sec-h', '#new-card', '#counters', '#cnt-state'):
            for element in page.locator(selector).all():
                text = element.inner_text()
                assert not re.search(r'[\u3400-\u9fff]', text), f'Untranslated {selector}: {text!r}'
        page.locator('#new-card').click()
        editor = page.locator('.pcard.editing').last
        assert editor.count(), 'Contact editor did not open'
        editor_text = editor.inner_text()
        assert not re.search(r'[\u3400-\u9fff]', editor_text), f'Untranslated contact editor: {editor_text!r}'
        assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
        page.locator('[data-act=cancelCard]').last.click()
        page.locator('#bnav [data-k=ses]').click()
        page.wait_for_selector('#sum-ses')
        for selector in ('#sum-ses h3', '#sum-ses .tile small', '#sum-ses th', '.ses-pick > span'):
            for element in page.locator(selector).all():
                text = element.inner_text()
                assert not re.search(r'[\u3400-\u9fff]', text), f'Untranslated {selector}: {text!r}'
        page.locator('#bnav [data-k=pray]').click()
        prayer_tip = page.locator('.pray-tip').inner_text()
        assert not re.search(r'[\u3400-\u9fff]', prayer_tip), f'Untranslated prayer wall help: {prayer_tip!r}'
        page.locator('#bnav [data-k=rec]').click()
        if page.locator('#new-ses').count() == 0:
            page.locator('[data-act=backRec]').first.click()
        page.locator('#new-ses').click()
        form_text = page.locator('#ses-form').inner_text()
        assert not re.search(r'[\u3400-\u9fff]', form_text), f'Untranslated session form: {form_text!r}'
        assert not errors, errors
        page.close()
    browser.close()
