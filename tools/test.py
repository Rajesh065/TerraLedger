import sys, json, re
from playwright.sync_api import sync_playwright
URL = sys.argv[1]
errs=[]; visited=0
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox','--allow-file-access-from-files'])
    pg = b.new_page(viewport={'width':1400,'height':900})
    pg.on('console', lambda m: errs.append(('console',m.type,m.text)) if m.type in ('error','warning') else None)
    pg.on('pageerror', lambda e: errs.append(('pageerror',str(e))))
    pg.on('requestfailed', lambda r: errs.append(('reqfail',r.url)))
    def go(h, wait='.page-head, .card'):
        global visited
        pg.evaluate("h=>{location.hash=h}", h)
        pg.wait_for_selector(wait, timeout=15000)
        pg.wait_for_timeout(150)
        visited+=1
        if pg.locator('text=Something went wrong').count(): errs.append(('viewerr',h))
    pg.goto(URL); pg.wait_for_selector('.kpis', timeout=20000)
    mods = pg.evaluate("AGRO.order")
    print('modules', len(mods))
    for h in ['/','/reports','/settings','/about','/search?q=wheat']:
        go(h)
    pg.wait_for_selector('#sprog', timeout=5000)
    pg.wait_for_function("document.querySelector('#sprog').textContent.includes('match') && !document.querySelector('#sprog').textContent.startsWith('Searched')", timeout=60000)
    print('search:', pg.inner_text('#sprog'))
    for m in mods:
        go('/m/'+m); pg.wait_for_selector('table.tbl')
        n = pg.locator('tbody tr').count()
        if n==0: errs.append(('empty',m))
        # first record detail, edit
        rid = pg.locator('a.idlink').first.inner_text()
        go('/m/%s/%s'%(m,rid)); pg.wait_for_selector('.kv')
        go('/m/%s/%s/edit'%(m,rid)); pg.wait_for_selector('#recform')
        go('/m/%s/new'%m); pg.wait_for_selector('#recform')
        go('/m/%s/analytics'%m); pg.wait_for_selector('.kpis')
    # reports: iterate modules
    go('/reports')
    for m in mods:
        pg.select_option('[data-rep=mod]', m); pg.wait_for_selector('#repout .card', timeout=10000)
    # interaction tests on list
    go('/m/farms'); pg.wait_for_selector('table.tbl')
    pg.click('th:nth-child(3) .th-sort'); pg.wait_for_timeout(100)
    pg.click('.pager button:has-text("Next")'); pg.wait_for_timeout(100)
    pg.fill('#lq','Nashik'); pg.wait_for_timeout(500)
    print('farms Nashik rows', pg.locator('tbody tr').count())
    pg.select_option('[data-filter=state]','Maharashtra'); pg.wait_for_timeout(100)
    pg.click('button:has-text("Reset")'); pg.wait_for_timeout(100)
    # create flow
    go('/m/farms/new'); pg.wait_for_selector('#recform')
    pg.click('#recform button[type=submit]'); pg.wait_for_timeout(200)
    print('validation errors shown:', pg.locator('.err:not(:empty)').count())
    pg.fill('#f_name','Test Farm One'); pg.fill('#f_owner','Tester'); pg.fill('#f_area_ha','12.5'); pg.select_option('#f_state','Kerala'); pg.fill('#f_phone','9876543210')
    pg.click('#recform button[type=submit]'); pg.wait_for_selector('.kv'); 
    print('created:', pg.inner_text('h1'), pg.url.split('#')[1])
    rid = pg.url.split('/')[-1]
    # edit
    pg.click('a:has-text("Edit")'); pg.wait_for_selector('#recform'); pg.fill('#f_name','Test Farm Renamed'); pg.click('#recform button[type=submit]'); pg.wait_for_selector('.kv')
    print('edited:', pg.inner_text('h1'))
    # related
    pg.wait_for_timeout(800); print('related tiles', pg.locator('.rel').count())
    pg.click('a.rel >> nth=0'); pg.wait_for_selector('#refchip .chip', timeout=10000)
    # delete from detail
    go('/m/farms/'+rid); pg.click('button:has-text("Delete")'); pg.click('#modalOk'); pg.wait_for_selector('table.tbl'); print('deleted ok, url', pg.url.split('#')[1])
    # bulk delete
    go('/m/tasks'); pg.wait_for_selector('table.tbl'); pg.locator('tbody input[type=checkbox]').nth(0).check(); pg.locator('tbody input[type=checkbox]').nth(1).check()
    pg.click('button:has-text("Delete selected")'); pg.click('#modalOk'); pg.wait_for_timeout(200); print('bulk ok', pg.inner_text('#subline'))
    # theme + sidebar nav clicks
    pg.click('[data-act=theme]'); print('theme', pg.evaluate("document.documentElement.dataset.theme"))
    links = pg.locator('#nav a.navlink'); cnt = links.count(); print('nav links', cnt)
    for i in range(cnt):
        links.nth(i).click(); pg.wait_for_timeout(120)
        pg.wait_for_selector('.page-head, .card', timeout=15000)
        if pg.locator('text=Something went wrong').count() or pg.locator('text=Page not found').count(): errs.append(('navfail', i))
    # 404s
    for h in ['/m/nope','/m/farms/NOPE-1','/zzz','/m/farms/FRM-00001/edit/x']:
        go(h)
        assert pg.locator('text=not found').count() or pg.locator('text=Page not found').count() or pg.locator('text=was not found').count(), h
    # csv export download
    go('/m/farms'); 
    with pg.expect_download() as d: pg.click('button:has-text("Export CSV")')
    print('download', d.value.suggested_filename)
    # mobile
    pg.set_viewport_size({'width':390,'height':800}); go('/'); pg.click('button[data-act=toggleSide]'); pg.wait_for_timeout(300)
    pg.screenshot(path='/tmp/mobile.png')
    pg.set_viewport_size({'width':1400,'height':900}); go('/'); pg.wait_for_timeout(300); pg.screenshot(path='/tmp/dash.png')
    go('/m/sales_orders'); pg.screenshot(path='/tmp/list.png')
    go('/m/crop_cycles/analytics'); pg.screenshot(path='/tmp/analytics.png')
    b.close()
print('visited', visited)
print('ERRORS', len(errs))
for e in errs[:30]: print(e)
