import {test,expect,type Page} from '@playwright/test';
import {mkdir} from 'node:fs/promises';
async function ready(page:Page){
 await page.goto('/');await expect(page.locator('.canvas-loading')).toBeHidden({timeout:45000});
 await expect(page.locator('.canvas-error')).toHaveCount(0);
 await page.waitForFunction(()=>!!(window as any).__DESIGN_EX__?.getStage()?.getRenderer());
}
const row=(page:Page,id:string)=>page.locator('[data-node-id="'+id+'"]');
const selection=(page:Page)=>page.evaluate(()=>[...(window as any).__DESIGN_EX__.editor.selection] as string[]);
async function action(page:Page,id:string){await page.getByTestId('edit-menu').click();await page.getByTestId('action-'+id).click();}
async function names(page:Page,ids:string[]){return page.evaluate(ids=>ids.map(id=>(window as any).__DESIGN_EX__.editor.document.nodes[id].name),ids);}
test('layer filtering, contiguous and toggle selection, collapse and same properties use actual editor state',async({page})=>{
 await ready(page);
 const ids=await page.evaluate(()=>{
  const e=(window as any).__DESIGN_EX__.editor;
  const a=e.create('rectangle',{name:'Card A',fill:'#abc',stroke:'#fff',strokeWidth:2});
  const b=e.create('ellipse',{name:'Card B',fill:'#aabbccff',stroke:'#ffffff',strokeWidth:2});
  const text=e.create('text',{name:'Caption',fontFamily:'Noto Sans'});
  const title=e.create('text',{name:'Title',fontFamily:'Noto Sans'});
  const g=e.create('group',{name:'Hidden group'});
  const hidden=e.create('rectangle',{parentId:g,name:'Hidden card',fill:'#abc'});e.update(g,{visible:false});
  const locked=e.create('rectangle',{name:'Locked card',fill:'#abc'});e.update(locked,{locked:true});
  const container=e.create('group',{name:'Cards'});
  const nested=e.create('rectangle',{parentId:container,name:'Nested card',fill:'#abc'});
  e.select([]);e.markSaved();
  return {a,b,text,title,g,hidden,locked,container,nested};
 });
 await row(page,ids.b).click();await row(page,ids.a).click({modifiers:['Shift']});
 expect(new Set(await selection(page))).toEqual(new Set([ids.a,ids.b]));
 await row(page,ids.text).click({modifiers:['Control']});
 expect(new Set(await selection(page))).toEqual(new Set([ids.a,ids.b,ids.text]));
 await row(page,ids.b).click({modifiers:['Control']});
 expect(new Set(await selection(page))).toEqual(new Set([ids.a,ids.text]));
 await row(page,ids.a).click();await action(page,'sameFill');
 expect(new Set(await selection(page))).toEqual(new Set([ids.a,ids.b,ids.nested]));
 await row(page,ids.a).click();await action(page,'sameStroke');
 expect(new Set(await selection(page))).toEqual(new Set([ids.a,ids.b]));
 await row(page,ids.text).click();await action(page,'sameFont');
 expect(new Set(await selection(page))).toEqual(new Set([ids.text,ids.title]));
 await row(page,ids.a).click();await action(page,'sameKind');
 expect(new Set(await selection(page))).toEqual(new Set([ids.a,ids.nested]));
 // Collapse preserves selected ancestry; all other expanded groups close.
 await row(page,ids.nested).click();await page.getByTestId('collapse-layers').click();
 await expect(row(page,ids.nested)).toBeVisible();await expect(row(page,ids.hidden)).toHaveCount(0);
 await page.getByTestId('expand-layers').click();await expect(row(page,ids.hidden)).toBeVisible();
 await page.getByTestId('layer-filter').selectOption('text');
 await expect(row(page,ids.a)).toHaveCount(0);await expect(row(page,ids.text)).toBeVisible();
 await page.getByTestId('layer-search').fill('Title');await expect(row(page,ids.text)).toHaveCount(0);await expect(row(page,ids.title)).toBeVisible();
 await page.getByTestId('layer-search').fill('');await page.getByTestId('layer-filter').selectOption('hidden');
 await expect(row(page,ids.g)).toBeVisible();await expect(row(page,ids.hidden)).toBeVisible();
 await page.getByTestId('layer-filter').selectOption('locked');await expect(row(page,ids.locked)).toBeVisible();
 await page.getByTestId('layer-filter').selectOption('all');
 expect(await page.evaluate(()=>(window as any).__DESIGN_EX__.editor.isDirty)).toBe(false);
});
test('batch renaming preview and vector appearance clipboard preserve undo and document geometry',async({page})=>{
 await ready(page);
 const ids=await page.evaluate(()=>{
  const e=(window as any).__DESIGN_EX__.editor;
  const source=e.create('rectangle',{name:'Style',fill:'#8044ee',stroke:'#112233',strokeWidth:2,opacity:.6,cornerRadius:14});
  const a=e.create('rectangle',{name:'Card A',width:100,height:80,transform:[1,0,0,1,250,80]});
  const b=e.create('ellipse',{name:'Card B',width:90,height:90,transform:[1,0,0,1,400,80]});
  e.select([]);e.markSaved();return {source,a,b};
 });
 await row(page,ids.b).click();await row(page,ids.a).click({modifiers:['Shift']});
 await action(page,'batchRename');await expect(page.getByTestId('batch-rename-dialog')).toBeVisible();
 await page.getByTestId('rename-pattern').fill('Icon-$n');
 await expect(page.getByTestId('rename-preview')).toContainText('Icon-01');
 await expect(page.getByTestId('rename-preview')).toContainText('Icon-02');
 await mkdir('test-results/m16-productivity',{recursive:true});
 await page.screenshot({path:'test-results/m16-productivity/batch-rename.png'});
 await page.getByTestId('apply-batch-rename').click();
 expect(await names(page,[ids.b,ids.a])).toEqual(['Icon-01','Icon-02']);
 await page.getByTestId('undo').click();expect(await names(page,[ids.a,ids.b])).toEqual(['Card A','Card B']);
 await action(page,'batchRename');await page.getByTestId('rename-mode-replace').click();
 await page.getByTestId('rename-find').fill('Card');await page.getByTestId('rename-replacement').fill('Button');
 await page.getByTestId('apply-batch-rename').click();expect(await names(page,[ids.a,ids.b])).toEqual(['Button A','Button B']);
 await page.getByTestId('undo').click();
 await row(page,ids.source).click();await action(page,'copyAppearance');
 await row(page,ids.b).click();await row(page,ids.a).click({modifiers:['Shift']});
 await action(page,'pasteAppearance');
 const actual=await page.evaluate(({a,b})=>{const d=(window as any).__DESIGN_EX__.editor.document;return [d.nodes[a],d.nodes[b]];},ids);
 expect(actual[0]).toMatchObject({fill:'#8044ee',stroke:'#112233',strokeWidth:2,opacity:.6,cornerRadius:14,width:100,height:80,transform:[1,0,0,1,250,80]});
 expect(actual[1]).toMatchObject({fill:'#8044ee',width:90,height:90,transform:[1,0,0,1,400,80]});
 await page.getByTestId('undo').click();
 expect(await page.evaluate(()=>(window as any).__DESIGN_EX__.editor.isDirty)).toBe(false);
});
