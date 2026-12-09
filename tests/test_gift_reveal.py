"""现场礼物两步揭晓：防止提前显示、重复触发、刷新恢复和移动排版。"""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT=Path(__file__).resolve().parents[1]
CONFIG=(ROOT/'js/config.js').read_text(encoding='utf-8')
BASE='http://127.0.0.1:8080'

def prepare(browser,persist):
    context=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,reduced_motion='reduce')
    config=CONFIG.replace('debug: false','debug: true')
    if persist:config=config.replace('persistProgress: false','persistProgress: true')
    context.route('**/js/config.js',lambda r:r.fulfill(status=200,content_type='application/javascript; charset=utf-8',body=config))
    page=context.new_page()
    page.goto(BASE)
    return context,page

def unlock(page):
    page.locator('[data-debug="unlock"]').click()
    page.add_style_tag(content='.debug-panel{display:none!important}')
    hold=page.locator('#hold-button')
    hold.focus()
    page.keyboard.down('Enter')
    page.wait_for_timeout(2150)
    page.keyboard.up('Enter')
    expect(page.locator('#gifts')).to_be_visible()

with sync_playwright() as p:
    browser=p.chromium.launch(channel='msedge',headless=True)
    context,page=prepare(browser,True)
    vehicle_requests=[]
    page.on('request',lambda r:vehicle_requests.append(r.url) if 'electric-scooter.svg' in r.url else None)
    reveal=page.locator('[data-reveal-gift="gift-a"]')
    reveal.evaluate('(button)=>button.click()')
    expect(page.locator('#title-gift-a')).to_have_text('这份礼物，会回应你。')
    assert not vehicle_requests
    unlock(page)
    reveal.evaluate('(button)=>button.click()')
    expect(page.locator('#detail-gift-a')).to_be_hidden()
    page.locator('[data-gift="gift-a"]').click()
    expect(page.locator('#detail-gift-a .voucher-visual img')).to_have_attribute('src','assets/images/gifts/key-envelope.svg')
    assert '电动车' not in page.locator('#detail-gift-a').inner_text()
    assert '你的车已经很旧了' not in page.locator('#detail-gift-a').inner_text()
    assert page.locator('img[src$="electric-scooter.svg"]').count()==0
    assert not vehicle_requests
    # 开了礼物但未确认，刷新仍停在钥匙画面。
    page.reload()
    page.add_style_tag(content='.debug-panel{display:none!important}')
    expect(page.locator('#detail-gift-a')).to_be_visible()
    expect(page.locator('#title-gift-a')).to_have_text('这份礼物，会回应你。')
    page.locator('#detail-gift-a').screenshot(path=str(ROOT/'previews/gift-a-key-mobile.png'))
    reveal.dblclick()
    expect(page.locator('#detail-gift-a')).to_have_class(__import__('re').compile('revealed'))
    expect(page.locator('#title-gift-a')).to_have_text('送你一辆新车，陪你继续出发。')
    expect(page.locator('#detail-gift-a .gift-description')).to_contain_text('你的车已经很旧了')
    expect(page.locator('#detail-gift-a .voucher-visual img')).to_have_attribute('src','assets/images/gifts/electric-scooter.svg')
    expect(reveal).to_have_count(0)
    assert page.locator('#title-gift-a').count()==1
    page.locator('#detail-gift-a').screenshot(path=str(ROOT/'previews/gift-a-revealed-mobile.png'))
    assert vehicle_requests
    page.locator('[data-gift="gift-a"]').click()
    expect(page.locator('#title-gift-a')).to_have_text('送你一辆新车，陪你继续出发。')
    page.reload()
    page.add_style_tag(content='.debug-panel{display:none!important}')
    expect(page.locator('#detail-gift-a')).to_be_visible()
    expect(page.locator('#title-gift-a')).to_have_text('送你一辆新车，陪你继续出发。')
    expect(page.locator('#title-gift-b')).to_have_text('送你一小束永远的春天')
    expect(page.locator('#letter-title')).to_have_text('写给我最喜欢的小宝宝')
    for width in [320,390,430,768,1440]:
        page.set_viewport_size({'width':width,'height':1000})
        page.wait_for_function('document.documentElement.scrollWidth<=innerWidth')
    page.set_viewport_size({'width':1440,'height':1000})
    page.locator('#detail-gift-a').screenshot(path=str(ROOT/'previews/gift-a-revealed-desktop.png'))
    print('PASS early guards, no vehicle preload, two-step confirmation, double click, saved stages and responsive layouts.',flush=True)
    context.close()

    # 默认配置刷新清空现场揭晓状态；也检查键盘确认。
    context,page=prepare(browser,False)
    unlock(page)
    page.locator('[data-gift="gift-a"]').click()
    page.locator('[data-reveal-gift="gift-a"]').press('Enter')
    expect(page.locator('#title-gift-a')).to_have_text('送你一辆新车，陪你继续出发。')
    page.reload()
    expect(page.locator('#gate')).to_be_visible()
    expect(page.locator('#title-gift-a')).to_have_text('这份礼物，会回应你。')
    print('PASS keyboard reveal and default refresh reset.',flush=True)
    context.close()
    browser.close()
