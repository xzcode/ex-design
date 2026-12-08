import {test,expect,type Page} from '@playwright/test';
import {mkdir} from 'node:fs/promises';

async function ready(page:Page){
 await page.goto('/');
 await expect(page.locator('.canvas-loading')).toBeHidden({timeout:45000});
 await expect(page.locator('.canvas-error')).toHaveCount(0);
 await page.waitForFunction(()=>!!(window as any).__DESIGN_EX__?.getStage()?.getRenderer());
}
async function settings(page:Page,theme:string,locale?:string){
 await page.getByTestId('settings').click();
 await page.getByTestId('theme-'+theme).click();
 if(locale)await page.getByTestId('language-select').selectOption(locale);
 await page.locator('.popover-dismiss').click({position:{x:Math.floor(page.viewportSize()!.width/2),y:240}});
 await expect(page.locator('html')).toHaveAttribute('data-theme',theme);
}
const shotDir='test-results/ui-polish';
test('four themes have readable controls, clear selection and a stable workbench',async({page})=>{
 test.setTimeout(120000);
 await page.setViewportSize({width:1440,height:940});
 await ready(page);
 await mkdir(shotDir,{recursive:true});
 await expect(page.locator('.canvas-empty')).toBeVisible();
 await page.screenshot({path:shotDir+'/empty-gray.png'});
 await page.getByTestId('file-menu').click();
 await page.getByTestId('open-example').click();
 await page.getByTestId('fit-canvas').click();
 await page.getByTestId('layer-rectangle').first().click();
 await expect(page.getByTestId('node-name')).toBeVisible();
 await expect(page.getByTestId('tool-select')).toHaveAttribute('aria-pressed','true');
 await expect(page.getByTestId('layers-tab')).toHaveAttribute('aria-pressed','true');
 const initial=await page.evaluate(()=>JSON.stringify((window as any).__DESIGN_EX__.editor.document));
 for(const theme of ['gray','black','white','soft']){
  await settings(page,theme,'en');
  await expect(page.getByTestId('layer-rectangle').first()).toHaveClass(/selected/);
  const contrast=await page.evaluate(()=>{
   const css=getComputedStyle(document.documentElement);
   const rgb=(v:string)=>{const hex=v.trim().slice(1);const full=hex.length===3?hex.split('').map(c=>c+c).join(''):hex;return full.match(/.{2}/g)!.map(x=>parseInt(x,16)/255);};
   const lum=(v:string)=>rgb(css.getPropertyValue(v)).reduce((sum,c,i)=>sum+(c<=.04045?c/12.92:((c+.055)/1.055)**2.4)*[.2126,.7152,.0722][i],0);
   const ratio=(a:string,b:string)=>{const [x,y]=[lum(a),lum(b)].sort((a,b)=>b-a);return (x+.05)/(y+.05);};
   return {panelText:ratio('--text','--panel'),panelMuted:ratio('--muted','--panel'),selected:ratio('--active-text','--accent-soft'),primary:ratio('--on-accent','--accent-fill')};
  });
  for(const [name,value] of Object.entries(contrast))expect(value,theme+' '+name).toBeGreaterThanOrEqual(4.5);
  await page.waitForTimeout(180);
  await page.screenshot({path:shotDir+'/workbench-'+theme+'.png'});
 }
 expect(await page.evaluate(()=>JSON.stringify((window as any).__DESIGN_EX__.editor.document))).toBe(initial);
 // Actual hierarchy: selected object first, primary properties precede advanced controls.
 const order=await page.evaluate(()=>{
  const names=['.selection-identity','[data-testid=property-width]','[data-testid=fill-hex]','[data-testid=edit-vector-nodes]'];
  return names.slice(1).every((name,i)=>!!(document.querySelector(names[i])!.compareDocumentPosition(document.querySelector(name)!)&Node.DOCUMENT_POSITION_FOLLOWING));
 });
 expect(order).toBe(true);
 await page.getByTestId('export').click();
 await expect(page.getByTestId('confirm-export')).toBeVisible();
 await page.screenshot({path:shotDir+'/export-soft.png'});
 await page.locator('.export-modal').getByRole('button',{name:'Close',exact:true}).click();
 await page.getByTestId('settings').click();
 await page.screenshot({path:shotDir+'/settings-soft.png'});
 await page.locator('.popover-dismiss').click({position:{x:Math.floor(page.viewportSize()!.width/2),y:240}});
});
test('compact editor keeps tools reachable, inspector tabs sticky and localized labels contained',async({page})=>{
 test.setTimeout(90000);
 await page.setViewportSize({width:980,height:700});
 await ready(page);
 await page.getByTestId('file-menu').click();await page.getByTestId('open-example').click();
 await page.getByTestId('fit-canvas').click();await page.getByTestId('layer-rectangle').first().click();
 await settings(page,'gray','de');
 const geometry=()=>page.evaluate(()=>{
  const bounds=(s:string)=>{const r=document.querySelector(s)!.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom};};
  const toolbar=bounds('.toolbar'),last=bounds('[data-testid=export]');
  const tabs=[...document.querySelectorAll('.panel-tabs button,.inspector-modes button')].map(e=>{const r=e.getBoundingClientRect(),p=e.parentElement!.getBoundingClientRect();return r.left>=p.left-1&&r.right<=p.right+1;});
  return {toolbarFits:last.left>=toolbar.left&&last.right<=toolbar.right,tabsFit:tabs.every(Boolean),canvasWidth:document.querySelector('.canvas-viewport')!.getBoundingClientRect().width};
 });
 let g=await geometry();expect(g.toolbarFits).toBe(true);expect(g.tabsFit).toBe(true);expect(g.canvasWidth).toBeGreaterThan(300);
 await page.getByTestId('properties-panel').evaluate(e=>e.scrollTop=e.scrollHeight);
 await expect(page.getByTestId('mode-design')).toBeVisible();
 const sticky=await page.getByTestId('mode-design').evaluate(e=>{const r=e.getBoundingClientRect();const panel=e.closest('.right-panel')!.getBoundingClientRect();return r.top>=panel.top&&r.bottom<panel.top+50;});
 expect(sticky).toBe(true);
 await page.getByTestId('mode-pixel').click();await expect(page.getByTestId('mode-pixel')).toHaveAttribute('aria-pressed','true');
 await page.getByTestId('mode-design').click();
 await page.getByTestId('properties-panel').evaluate(e=>e.scrollTop=0);
 await page.screenshot({path:shotDir+'/compact-de.png'});
 await settings(page,'white','ar');
 g=await geometry();expect(g.toolbarFits).toBe(true);expect(g.tabsFit).toBe(true);
 await expect(page.locator('html')).toHaveAttribute('dir','rtl');
 await page.screenshot({path:shotDir+'/compact-ar.png'});
});
