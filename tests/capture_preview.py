"""使用正常动画设置捕捉页面静止后的视觉预览。"""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
ROOT=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge',headless=True)
    page=b.new_page(viewport={'width':1440,'height':1000})
    page.goto('http://127.0.0.1:8080')
    page.wait_for_function("getComputedStyle(document.querySelector('.password-card')).opacity === '1'")
    print(page.locator('.password-card').evaluate('(e)=>({opacity:getComputedStyle(e).opacity,box:e.getBoundingClientRect().toJSON(),animation:getComputedStyle(e).animation})'))
    page.screenshot(path=str(ROOT/'previews/gate-desktop.png'),animations='disabled')
    page.set_viewport_size({'width':390,'height':844})
    page.screenshot(path=str(ROOT/'previews/gate-mobile.png'),animations='disabled')
    page.locator('#password').fill('0103')
    page.locator('#password-submit').click()
    expect(page.locator('#archive')).to_be_visible()
    page.evaluate('window.scrollTo(0,0)')
    page.screenshot(path=str(ROOT/'previews/main-mobile.png'),animations='disabled')
    b.close()
