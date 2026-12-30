const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('file://'+path.resolve(__dirname,'../index.html'));
 await page.waitForSelector('.cell');assert.equal(await page.locator('.cell').count(),144);
 assert.equal(await page.locator('#glassTexture').getAttribute('data-etched'),'1');
 const landing=page.locator('nav button[data-crumb-on="true"]').first();
 await landing.waitFor({state:'attached',timeout:18000});
 assert.notEqual(await landing.evaluate(e=>getComputedStyle(e).transform),'matrix(1, 0, 0, 1, 0, 0)');
 assert.equal(await page.locator('dialog[open]').count(),0);
 assert.match(await page.locator('#progress').textContent(),/^0 \/ /);
 const placement=await page.evaluate(()=>{let v=JSON.parse(localStorage.getItem('lab137tv.wordsearch.v1'));return WordSearch.generate(WORD_THEMES.find(t=>t.title===v.puzzle.title),v.puzzle.level,v.puzzle.seed).placements[0]});
 await page.locator('.cell').nth(placement.start).click();await page.locator('.cell').nth(placement.end).click();assert.match(await page.locator('#progress').textContent(),/^1 \/ /);
 await page.locator('#settings').click();await page.locator('#visibility').selectOption('mystery');await page.locator('#apply').click();await page.waitForFunction(()=>document.querySelectorAll('.word').length===1);assert.equal(await page.locator('.word').count(),1);
 await page.reload();assert.match(await page.locator('#progress').textContent(),/^1 \/ /);
 const standard=await page.locator('.cell').first().evaluate(e=>parseFloat(getComputedStyle(e).fontSize));
 await page.locator('#settings').click();await page.locator('#viewMode').selectOption('contrast');await page.locator('#letterSize').selectOption('xl');await page.locator('#uiSize').selectOption('large');await page.locator('#depth').uncheck();await page.locator('#stairs').uncheck();await page.locator('#motion').uncheck();await page.locator('#apply').click();
 await page.waitForFunction(()=>document.documentElement.dataset.view==='contrast');
 assert(await page.locator('.cell').first().evaluate(e=>parseFloat(getComputedStyle(e).fontSize))>standard*1.3);
 assert.equal(await page.locator('#behind').evaluate(e=>getComputedStyle(e).visibility),'hidden');
 assert.equal(await page.locator('.cell').first().evaluate(e=>getComputedStyle(e).textShadow),'none');
 assert.equal(await page.locator('html').getAttribute('data-ui'),'large');
 assert.match(await page.locator('#progress').textContent(),/^1 \/ /);
 await page.reload();assert.equal(await page.locator('html').getAttribute('data-view'),'contrast');assert.equal(await page.locator('html').getAttribute('data-ui'),'large');assert.match(await page.locator('#progress').textContent(),/^1 \/ /);
 await page.locator('#settings').click();await page.locator('#viewMode').selectOption('comfort');await page.locator('#apply').click();await page.waitForFunction(()=>document.documentElement.dataset.view==='comfort');
 await page.locator('#settings').click();await page.locator('#viewMode').selectOption('studio');await page.locator('#letterSize').selectOption('normal');await page.locator('#uiSize').selectOption('normal');await page.locator('#depth').check();await page.locator('#stairs').check();await page.locator('#motion').check();await page.locator('#apply').click();await page.waitForFunction(()=>document.documentElement.dataset.view==='studio');

 await page.locator('#settings').click();await page.locator('#visibility').selectOption('blind');await page.locator('#apply').click();await page.waitForFunction(()=>document.getElementById('progress').textContent==='1 found');assert.equal(await page.locator('#progress').textContent(),'1 found');
 await page.locator('#settings').click();await page.locator('#visibility').selectOption('classic');await page.locator('#difficulty').selectOption('hard');await page.locator('#themeSelect').selectOption('Deep ocean');await page.locator('#apply').click();
 await page.waitForFunction(()=>document.getElementById('theme').textContent==='Deep ocean');assert.equal(await page.locator('#theme').textContent(),'Deep ocean');assert.equal(await page.locator('.cell').count(),225);
 await page.locator('.cell').nth(0).focus();await page.keyboard.press('ArrowRight');assert.equal(await page.locator(':focus').getAttribute('data-index'),'1');
 await page.keyboard.press('Enter');assert.equal(await page.locator('.selected').count(),1);await page.keyboard.press('Escape');assert.equal(await page.locator('.selected').count(),0);
 await page.locator('#hint').click();assert.equal(await page.locator('.hinted').count(),1);
 await page.locator('#settings').click();await page.locator('#difficulty').selectOption('medium');await page.locator('#themeSelect').selectOption('A picnic');await page.locator('#apply').click();
 await page.waitForFunction(()=>document.getElementById('theme').textContent==='A picnic');await page.waitForTimeout(300);await page.screenshot({path:process.env.PREVIEW_PATH||'/tmp/crumb-word-search-preview.png'});
 await page.setViewportSize({width:800,height:480});await page.waitForTimeout(250);
 assert(await page.locator('#glass').evaluate(e=>e.getBoundingClientRect().right<innerWidth));assert(await page.locator('#back').isVisible());
 assert.deepEqual(errors,[]);console.log('UI passed: glass texture, Crumb landing and button compression without activation, viewing presets, font sizes, contrast, shadows, scenery, motion, saved progress, touch/remote, modes, clue, tablet layout.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
