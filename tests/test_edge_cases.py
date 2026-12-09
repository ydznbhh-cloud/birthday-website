"""本地保存、无障碍操作、文件直开与资源回退的补充回归。"""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT=Path(__file__).resolve().parents[1]
CONFIG=(ROOT/'js/config.js').read_text(encoding='utf-8')
BASE='http://127.0.0.1:8080'

def configure(context, text):
    context.route('**/js/config.js', lambda route: route.fulfill(status=200,content_type='application/javascript; charset=utf-8',body=text))

with sync_playwright() as p:
    browser=p.chromium.launch(channel='msedge',headless=True)
    # 持久化与配置变更：通过临时 HTTP 响应覆盖，不改动正式配置文件。
    context=browser.new_context(reduced_motion='reduce')
    configure(context,CONFIG.replace('persistProgress: false','persistProgress: true'))
    page=context.new_page()
    page.goto(BASE)
    page.locator('#password').fill('0103')
    page.locator('#password-submit').click()
    expect(page.locator('#archive')).to_be_visible()
    page.locator('#begin-button').click()
    page.locator('[data-answer="1"]').click()
    # disabled 的选项保持第一次的结果，重复点击不能计分。
    expect(page.locator('[data-answer="1"]')).to_be_disabled()
    page.reload()
    expect(page.locator('#archive')).to_be_visible()
    expect(page.locator('#question-count')).to_contain_text('02 / 03')
    expect(page.locator('#question-score')).to_have_text('得分 1 / 3')
    context.unroute('**/js/config.js')
    configure(context,CONFIG.replace('persistProgress: false','persistProgress: true').replace("password: '0103'","password: '0601'"))
    page.reload()
    expect(page.locator('#gate')).to_be_visible()
    print('PASS persistent progress and invalidation',flush=True)
    context.close()

    context=browser.new_context(reduced_motion='reduce')
    configure(context,CONFIG.replace('debug: false','debug: true'))
    page=context.new_page()
    page.goto(BASE)
    page.locator('[data-debug="puzzle"]').click()
    slider=page.locator('#puzzle-slider')
    slider.focus()
    # 短键盘路径确认：Home 失败，End 仍失败；位置微调支持键盘。
    slider.press('End')
    slider.press('Enter')
    expect(page.locator('#puzzle-feedback')).to_contain_text('差一点点')
    page.wait_for_function("!document.querySelector('#puzzle-slider').classList.contains('resetting')")
    slider.press('ArrowRight')
    expect(slider).to_have_attribute('aria-valuenow','5')
    page.locator('[data-debug="unlock"]').click()
    hold=page.locator('#hold-button')
    hold.focus()
    page.keyboard.down('Space')
    page.wait_for_timeout(300)
    page.keyboard.up('Space')
    expect(page.locator('#gifts')).to_be_hidden()
    page.keyboard.down('Enter')
    page.wait_for_timeout(2100)
    page.keyboard.up('Enter')
    expect(page.locator('#gifts')).to_be_visible()
    page.locator('[data-gift="gift-a"]').click()
    page.locator('[data-gift="gift-a"]').click()
    expect(page.locator('#detail-gift-a')).to_be_visible()
    print('PASS keyboard control and repeated gift opening',flush=True)
    context.close()

    context=browser.new_context(reduced_motion='reduce')
    configure(context,CONFIG.replace('debug: false','debug: true').replace("image: 'assets/images/puzzle/memory.jpg'","image: 'assets/images/puzzle/does-not-exist.jpg'"))
    page=context.new_page()
    page.goto(BASE)
    page.locator('[data-debug="puzzle"]').click()
    expect(page.locator('#puzzle-photo')).to_have_attribute('data-fallback','true')
    expect(page.locator('#puzzle-piece-image')).to_have_attribute('href','assets/images/placeholder.svg')
    assert page.locator('#puzzle-photo').evaluate('(img) => img.complete && img.naturalWidth > 0')
    print('PASS broken puzzle image fallback',flush=True)
    context.close()

    context=browser.new_context(reduced_motion='reduce')
    page=context.new_page()
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto((ROOT/'index.html').as_uri())
    page.locator('#password').fill('0103')
    page.locator('#password-submit').click()
    expect(page.locator('#archive')).to_be_visible()
    assert page.locator('#hero-image').evaluate('(img) => img.complete && img.naturalWidth > 0')
    assert not errors,errors
    print('PASS file URL direct open',flush=True)
    context.close()
    browser.close()
