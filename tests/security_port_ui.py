"""前端回歸測試：計數一次只送一筆、照順序送，網路失敗重送時用同一個操作代碼；看不到聯絡資料的人編輯卡片時不顯示聯絡欄位。
（移植自 audit-fix-2026-12，聯絡欄位部分改成檢查 main 的 .hidden-c 做法）
Run against a local server: OUTREACH_URL=http://127.0.0.1:19837 python3 tests/security_port_ui.py."""
import os
from playwright.sync_api import sync_playwright

url = os.environ.get('OUTREACH_URL', 'http://127.0.0.1:19837')
with sync_playwright() as p:
    browser = p.chromium.launch()
    for locale in ('zh-TW', 'en-US'):
        page = browser.new_page(viewport={'width': 390, 'height': 844}, locale=locale)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(url + '/?demo&notour', wait_until='networkidle')
        page.locator('.team-card').first.click()
        page.wait_for_selector('.ses-card')
        page.locator('.ses-card').first.click()
        page.wait_for_selector('#ses-head')
        if not page.locator('#counters').count():
            page.locator('#join-ses').click()
        page.wait_for_selector('#counters')

        # 慢速網路：記下同時送出的筆數與每筆內容；第一筆故意失敗一次
        page.evaluate("""() => {
          const orig = api; window.__calls = []; window.__max = 0; let inflight = 0, failed = false;
          window.api = async (action, data, opt) => {
            if (action !== 'saveCounts') return orig(action, data, opt);
            inflight++; window.__max = Math.max(window.__max, inflight);
            window.__calls.push(JSON.parse(JSON.stringify(data)));
            try {
              await new Promise(r => setTimeout(r, 1200));
              if (!failed) { failed = true; throw new Error('Failed to fetch'); }
              return await orig(action, data, opt);
            } finally { inflight--; }
          };
        }""")
        k = page.locator('#counters .counter').first.get_attribute('data-k')
        start = int(page.locator(f'[data-cnt="{k}"]').input_value())
        plus = page.locator(f'#counters [data-act=inc][data-k="{k}"]')
        plus.click()
        page.wait_for_function('window.__calls.length === 1')
        page.wait_for_function('!CNT.running')  # 第一筆失敗
        first = page.evaluate('window.__calls[0]')
        assert first['operation'], first
        assert int(page.locator(f'[data-cnt="{k}"]').input_value()) == start + 1
        # 連線恢復：用同一個操作代碼重送
        page.evaluate("dispatchEvent(new Event('online'))")
        page.wait_for_function('window.__calls.length === 2')
        second = page.evaluate('window.__calls[1]')
        assert second['operation'] == first['operation'], (first, second)
        # 送出途中又按了兩次：不會同時送兩筆，最後送出的是最新的數字
        plus.click(); page.wait_for_timeout(900); plus.click(); plus.click()
        page.wait_for_function('window.__calls.length >= 3 && !CNT.running && !CNT.timer && !Object.keys(CNT.queue).length', timeout=15000)
        calls = page.evaluate('window.__calls')
        assert page.evaluate('window.__max') == 1, calls
        assert calls[-1]['counts'][k] == start + 4, calls
        assert len({c['operation'] for c in calls[1:]}) == len(calls) - 1, calls
        state = page.locator('#cnt-state').inner_text()
        assert '已儲存' in state or 'Saved' in state, state

        # 看不到聯絡資料的人編輯卡片（main 的做法：欄位加 .ct，外框加 .hidden-c 用 CSS 藏起來，並顯示提示）
        hidden = page.evaluate("""() => {
          const box = document.createElement('div'); document.body.appendChild(box);
          box.innerHTML = cardEditHtml('C-hidden', { ...blankCard(SUB), id: 'C-hidden', name: 'x', hidden: true });
          const vis = sel => { const el = box.querySelector(sel); return !!el && el.offsetParent !== null; };
          const out = { phone: vis('[data-f="phone"]'), lineId: vis('[data-f="lineId"]'), address: vis('[data-f="address"]'), note: vis('[data-f="note"]'),
            photo: vis('.photos'), name: vis('[data-f="name"]'), text: box.innerText };
          box.innerHTML = cardEditHtml('C-vis', { ...blankCard(SUB), id: 'C-vis' });
          out.visPhone = vis('[data-f="phone"]'); out.visNote = vis('[data-f="note"]');
          box.remove(); return out;
        }""")
        for f in ('phone', 'lineId', 'address', 'note', 'photo'):
            assert not hidden[f], (f, hidden)
        assert hidden['name'] and hidden['visPhone'] and hidden['visNote'], hidden
        assert page.evaluate("t('hiddenContactsKept')") in hidden['text']
        assert not errors, errors
        page.close()
    browser.close()
print('security port ui passed')
