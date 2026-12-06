import {test,expect,devices} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {unzipSync} from 'fflate';
const open=async(page,tab)=>{if(await page.locator('#studio').isHidden())await page.locator('#studioToggle').click();await page.getByRole('tab',{name:tab}).click();};
const capture=async(page,id)=>{const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#'+id).click()]);return readFile(await download.path());};
const bitmap=(page)=>page.locator('#garden').evaluate(cv=>cv.toDataURL());

test('short word: native keys, cut, wither, clear/undo, paste and settings navigation',async({page,context})=>{
 await page.goto('/');const input=page.locator('#typeInput');await expect(input).toBeFocused();await expect(page.locator('#studio')).toBeHidden();
 await page.keyboard.type('Bud');await expect(input).toHaveValue('Bud');
 await page.keyboard.press('Space');await expect(input).toHaveValue('Bud ');
 await page.keyboard.press('Backspace');await expect(input).toHaveValue('Bud');
 await page.keyboard.press('Enter');await expect(input).toHaveValue('');
 await page.keyboard.press('Control+z');await expect(input).toHaveValue('Bud');
 await page.keyboard.press('Control+Shift+z');await expect(input).toHaveValue('');
 await context.grantPermissions(['clipboard-read','clipboard-write']);
 await page.evaluate(()=>navigator.clipboard.writeText('Fern\nField'));
 await page.keyboard.press('Control+v');await expect(input).toHaveValue('Fern\nField');
 await open(page,'Typography');const words=page.getByLabel('Words (multiline)');await words.focus();await page.keyboard.press('Control+Home');await page.keyboard.press('End');await page.keyboard.press('Enter');await page.keyboard.type('Notes');
 await expect(words).toHaveValue('Fern\nNotes\nField');
 await page.locator('#posterMode').click();await expect(page.locator('#posterWords')).toHaveValue('Fern\nNotes\nField');
 await page.locator('#typeMode').click();await expect(input).toHaveValue('Fern\nNotes\nField');
});

test.describe('touch context',()=>{
 const {defaultBrowserType, ...mobile}=devices['Pixel 7'];test.use(mobile);
 test('canvas focuses the mobile editor and IME commits once',async({page,context})=>{
  await page.goto('/');await expect(page.locator('#typeInput')).not.toBeFocused();await page.locator('#garden').tap();await expect(page.locator('#typeInput')).toBeFocused();
  const cdp=await context.newCDPSession(page);await cdp.send('Input.imeSetComposition',{text:'ni',selectionStart:2,selectionEnd:2});
  await expect(page.locator('#specimen')).toBeVisible();await cdp.send('Input.insertText',{text:'你'});
  await expect(page.locator('#typeInput')).toHaveValue('你');await expect(page.locator('#specimen')).toBeHidden();
  await cdp.send('Input.insertText',{text:'好🌱'});await expect(page.locator('#typeInput')).toHaveValue('你好🌱');
  await page.keyboard.press('Backspace');await expect(page.locator('#typeInput')).toHaveValue('你好');
  await open(page,'Flowers');const bounds=await page.locator('#studio').boundingBox();expect(bounds.y+bounds.height).toBeCloseTo(page.viewportSize().height,0);
  await page.getByRole('button',{name:'Close studio'}).tap();await expect(page.locator('#studio')).toBeHidden();
 });
});

test('multiline poster: seed, 1:1 still, vector file, transparent crop and closed loop',async({page})=>{
 await page.setViewportSize({width:2040,height:1420});await page.goto('/');await page.locator('#posterMode').click();
 await page.locator('#posterWords').fill('Wild\nGarden');await open(page,'Flowers');
 await page.getByRole('button',{name:'Mixed garden',exact:true}).click();await page.getByLabel('Seed',{exact:true}).fill('27');
 await open(page,'Motion');await page.getByLabel('Loop duration').evaluate(e=>{e.value=1;e.dispatchEvent(new Event('input',{bubbles:true}));});
 await open(page,'Export');await page.getByLabel('PNG resolution').selectOption('1');
 await expect.poll(()=>page.locator('#garden').evaluate(c=>[c.width,c.height])).toEqual([1080,1080]);
 await page.waitForTimeout(180);const preview=await bitmap(page);const png=await capture(page,'export-png');
 expect(png.equals(Buffer.from(preview.split(',')[1],'base64'))).toBe(true);
 const svg=(await capture(page,'export-svg')).toString('utf8');expect(svg).toContain('viewBox="0 0 1080 1080"');expect(svg).toContain('<path');expect(svg).not.toContain('<text');
 const zip=unzipSync(await capture(page,'export-zip'));
 expect(Object.keys(zip)).toHaveLength(30);expect(Buffer.from(zip['garden-0001.png']).equals(png)).toBe(true);
 expect(Buffer.from(zip['garden-0030.png']).equals(png)).toBe(false);
 await open(page,'Motion');await page.getByLabel('Timeline').evaluate(e=>{e.value=1;e.dispatchEvent(new Event('input',{bubbles:true}));});
 await expect.poll(async()=> (await bitmap(page))===preview).toBe(true);
 await page.reload();await page.locator('#posterMode').click();await open(page,'Export');
 await page.waitForTimeout(170);const regenerated=(await capture(page,'export-svg')).toString('utf8');expect(regenerated===svg).toBe(true);
 await page.getByLabel('Poster crop').selectOption('portrait');await expect(page.locator('#posterInfo')).toContainText('1080 × 1350');
 const transparent=await capture(page,'export-transparent');expect(transparent.readUInt32BE(16)).toBe(1080);expect(transparent.readUInt32BE(20)).toBe(1350);
 const alpha=await page.evaluate(async b64=>{const bm=await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());const c=document.createElement('canvas');const g=c.getContext('2d');g.drawImage(bm,0,0);return g.getImageData(0,0,1,1).data[3];},transparent.toString('base64'));
 expect(alpha).toBe(0);
 await page.locator('#export-zip').click();await page.locator('#cancelExport').click();await expect(page.locator('#exportStatus')).toHaveText('Export cancelled.');
 await expect(page.locator('#codecNotice')).not.toHaveText('Checking MP4 encoder…');
 if(await page.locator('#export-mp4').isEnabled()){
  const mp4=await capture(page,'export-mp4');expect(mp4.toString('ascii',4,8)).toBe('ftyp');expect(mp4.includes(Buffer.from('avc1'))).toBe(true);
 }else await expect(page.locator('#codecNotice')).toContainText('Use PNG frames ZIP');
});

test('browsers without WebCodecs have an explicit frame ZIP fallback',async({page})=>{
 await page.addInitScript(()=>Object.defineProperty(globalThis,'VideoEncoder',{value:undefined}));
 await page.goto('/');await page.locator('#posterMode').click();await page.locator('#posterExport').click();
 await expect(page.locator('#export-mp4')).toBeDisabled();
 await expect(page.locator('#codecNotice')).toContainText('MP4 encoding is unavailable');
 await expect(page.locator('#export-zip')).toBeEnabled();
});
