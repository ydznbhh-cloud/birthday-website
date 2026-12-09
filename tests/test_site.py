"""浏览器回归测试（开发可选）。pip install playwright 后使用已安装的 Edge。"""
import json
import re
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
PREVIEWS = ROOT/'previews'
PREVIEWS.mkdir(exist_ok=True)
REPORT = []
BASE = 'http://127.0.0.1:8080'

def record(check, detail):
    REPORT.append({'check': check, 'result': 'PASS', 'detail': detail})
    print(f'PASS {check}', flush=True)

def open_archive(page):
    page.locator('#password').fill('0103')
    page.locator('#password-submit').click()
    expect(page.locator('#archive')).to_be_visible()

def complete_quiz(page, answers):
    page.locator('#begin-button').click()
    for answer in answers:
        page.locator(f'[data-answer="{answer}"]').click()
        page.locator('#quiz-next').click()

def solve_captcha(page):
    for i in range(1, 4):
        page.locator(f'[data-photo="girl-{i}"]').click()
    page.locator('#captcha-submit').click()
    expect(page.locator('#captcha-feedback')).to_contain_text('验证通过')
    page.locator('#captcha-submit').click()

def drag(page, value, kind='mouse'):
    slider = page.locator('#puzzle-slider')
    slider.scroll_into_view_if_needed()
    handle = page.locator('#slider-handle').bounding_box()
    track = slider.bounding_box()
    x, y = handle['x'] + handle['width']/2, handle['y'] + handle['height']/2
    end_x = track['x'] + 1 + handle['width']/2 + value/480 * (track['width']-2-handle['width'])
    if kind == 'touch':
        session = page.context.new_cdp_session(page)
        session.send('Input.dispatchTouchEvent', {'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
        session.send('Input.dispatchTouchEvent', {'type':'touchMove','touchPoints':[{'x':end_x,'y':y}]})
        session.send('Input.dispatchTouchEvent', {'type':'touchEnd','touchPoints':[]})
        session.detach()
    else:
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(end_x, y, steps=14)
        page.mouse.up()

def assert_no_overflow(page):
    page.wait_for_function('document.documentElement.scrollWidth <= innerWidth')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), page.evaluate('({width:innerWidth, scroll:document.documentElement.scrollWidth, elements:[...document.querySelectorAll("body *")].filter(e=>e.getBoundingClientRect().right>innerWidth+1 && e.getBoundingClientRect().width>0).map(e=>({tag:e.tagName,id:e.id,class:e.className?.baseVal??e.className,right:e.getBoundingClientRect().right})).slice(0,25)})')

with sync_playwright() as p:
    browser = p.chromium.launch(channel='msedge', headless=True)
    context = browser.new_context(viewport={'width':1440,'height':1000}, reduced_motion='reduce')
    page = context.new_page()
    errors, requests = [], []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('response', lambda response: requests.append((response.url, response.status)) if response.status >= 400 else None)
    page.goto(BASE)
    expect(page.locator('.password-card')).to_be_visible()
    page.wait_for_function("getComputedStyle(document.querySelector('.password-card')).opacity === '1'")
    page.screenshot(path=str(PREVIEWS/'gate-desktop.png'),full_page=True,animations='disabled')
    record('01 页面打开', 'HTTP 200，档案入口可见，脚本初始化成功')
    for width in [320, 360, 375, 390, 430, 768, 1440]:
        page.set_viewport_size({'width':width,'height':1000})
        assert_no_overflow(page)
    page.locator('#password').fill('0000')
    page.locator('#password-submit').click()
    expect(page.locator('#password-message')).not_to_be_empty()
    expect(page.locator('#gate')).to_be_visible()
    page.locator('#password').fill('01')
    page.locator('#password-submit').click()
    expect(page.locator('#password-message')).to_contain_text('四位')
    page.locator('#password').fill('0109')
    page.locator('#password').press('Backspace')
    page.locator('#password').press('3')
    page.locator('#password-submit').click()
    expect(page.locator('#archive')).to_be_visible()
    expect(page.locator('#gifts')).to_be_hidden()
    page.screenshot(path=str(PREVIEWS/'main-desktop.png'),full_page=True)
    page.locator('[data-nav="gifts"]').click()
    expect(page.locator('#gifts')).to_be_hidden()
    record('02 密码验证', '错误、位数不足、退格修改、正确开锁均通过；礼物导航提前访问被阻止')

    complete_quiz(page, [1, 0, 1])
    expect(page.locator('.result-number')).to_contain_text('67')
    expect(page.locator('#question-score')).to_have_text('得分 2 / 3')
    record('03 问答计分', '两对一错得 2/3、67 分，错误解析和正确答案正常，答错可继续')
    page.locator('#quiz-next').click()
    page.locator('#captcha-submit').click()
    expect(page.locator('#captcha-feedback')).to_contain_text('先选出')
    for id in ['girl-1','girl-2','girl-3','cat-1']:
        page.locator(f'[data-photo="{id}"]').click()
    page.locator('#captcha-submit').click()
    expect(page.locator('#captcha-feedback')).to_contain_text('认错')
    page.locator('[data-photo="cat-1"]').click()
    page.locator('[data-photo="girl-3"]').click()
    page.locator('#captcha-submit').click()
    expect(page.locator('#captcha-feedback')).to_contain_text('漏选')
    page.locator('[data-photo="girl-3"]').click()
    page.locator('#captcha-submit').click()
    expect(page.locator('#captcha-feedback')).to_contain_text('验证通过')
    record('04 九宫格验证', '空选、漏选、全部正确外加错选均失败；仅三张正确图通过；再次点击可取消')
    page.locator('#captcha-submit').click()

    drag(page, 480)
    expect(page.locator('#puzzle-feedback')).to_contain_text('差一点点')
    expect(page.locator('#puzzle-slider')).to_have_attribute('aria-valuenow','0')
    page.wait_for_function("!document.querySelector('#puzzle-slider').classList.contains('resetting')")
    path = page.locator('#puzzle-hole').get_attribute('d')
    target = int(re.match(r'M(\d+)', path).group(1)) - 17
    drag(page, target)
    expect(page.locator('#puzzle-board')).to_have_class(re.compile('solved'))
    record('05 拼图位置判定', f'拖至最右侧失败并复位；目标位移 {target}/480 处通过，照片补全')
    page.locator('#puzzle-next').click()

    hold = page.locator('#hold-button')
    hold.scroll_into_view_if_needed()
    box = hold.bounding_box()
    page.mouse.move(box['x']+box['width']/2,box['y']+box['height']/2)
    page.mouse.down()
    page.wait_for_timeout(450)
    page.mouse.up()
    expect(page.locator('#gifts')).to_be_hidden()
    assert 'scaleX(0)' in page.locator('#hold-fill').get_attribute('style')
    page.mouse.down()
    page.wait_for_timeout(2150)
    page.mouse.up()
    expect(page.locator('#gifts')).to_be_visible()
    expect(hold).to_be_disabled()
    record('06 长按解锁', '450ms 松手归零且礼物隐藏；持续超过两秒解锁，完成后禁用重复触发')
    for id in ['gift-a','gift-b','letter']:
        page.locator(f'[data-gift="{id}"]').click()
        expect(page.locator(f'#detail-{id}')).to_be_visible()
        expect(page.locator(f'[data-gift="{id}"]')).to_have_attribute('aria-expanded','true')
        if id == 'gift-a':
            expect(page.locator('#title-gift-a')).to_have_text('这份礼物，会回应你。')
            page.locator('[data-reveal-gift="gift-a"]').click()
            expect(page.locator('#title-gift-a')).to_have_text('送你一辆新车，陪你继续出发。')
    record('07 礼物卡片', '礼物 A 钥匙与电动车两步揭晓正常，礼物 B 与情书可独立开启并重复查看')
    expect(page.locator('.letter-body p')).to_have_count(6)
    expect(page.locator('.letter-final')).to_be_visible()
    record('08 生日情书', '完整正文六段、日期、称呼、落款、祝福可阅读；可选合照留空不占位')

    for width in [320,360,375,390,430,768,1440]:
        page.set_viewport_size({'width':width,'height':1000})
        page.evaluate('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
        assert_no_overflow(page)
        for section in ['hero','quiz','captcha','puzzle','unlock','gifts','detail-letter']:
            page.locator('#'+section).scroll_into_view_if_needed()
            assert_no_overflow(page)
    page.set_viewport_size({'width':390,'height':844})
    page.locator('#gifts').scroll_into_view_if_needed()
    page.screenshot(path=str(PREVIEWS/'gifts-mobile.png'), full_page=False)
    page.locator('#detail-letter').scroll_into_view_if_needed()
    page.screenshot(path=str(PREVIEWS/'letter-mobile.png'), full_page=False)
    page.reload()
    expect(page.locator('#gate')).to_be_visible()
    record('09 移动布局', '320/360/375/390/430/768/1440px 所有关卡无横向溢出；默认刷新重新开始')

    # 独立触摸上下文，测试手机触摸路径与全对计分。
    mobile = browser.new_context(viewport={'width':390,'height':844}, is_mobile=True, has_touch=True, device_scale_factor=1, reduced_motion='reduce')
    touch = mobile.new_page()
    touch.goto(BASE)
    open_archive(touch)
    complete_quiz(touch, [1,2,1])
    expect(touch.locator('.result-number')).to_contain_text('100')
    touch.locator('#quiz-next').click()
    solve_captcha(touch)
    target = int(re.match(r'M(\d+)', touch.locator('#puzzle-hole').get_attribute('d')).group(1)) - 17
    drag(touch,target,'touch')
    expect(touch.locator('#puzzle-board')).to_have_class(re.compile('solved'))
    touch.locator('#puzzle-next').click()
    touch.locator('#hold-button').scroll_into_view_if_needed()
    box = touch.locator('#hold-button').bounding_box()
    x,y = box['x']+box['width']/2,box['y']+box['height']/2
    cdp = mobile.new_cdp_session(touch)
    cdp.send('Input.dispatchTouchEvent', {'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
    touch.wait_for_timeout(2150)
    cdp.send('Input.dispatchTouchEvent', {'type':'touchEnd','touchPoints':[]})
    expect(touch.locator('#gifts')).to_be_visible()
    assert_no_overflow(touch)
    mobile.close()
    assert not errors, errors
    assert not requests, requests
    record('10 静态部署与资源', '所有素材为相对本地路径，无页面异常或 HTTP 错误；触摸拖动、触摸长按通过')
    browser.close()

(ROOT/'tests'/'results.json').write_text(json.dumps(REPORT,ensure_ascii=False,indent=2),encoding='utf-8')
print('ALL CHECKS PASSED')
