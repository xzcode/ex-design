import {describe,it,expect} from 'vitest';
import {createDocument,createNode} from '@design-ex/document-model';
import {Editor,pageLayers,matchesLayerFilter,layerClickSelection,similarLayerIds,planLayerNames,copyVectorAppearance} from './index';

describe('competitive layer operations',()=>{
 it('matches current-page properties with canonical colors and inherited lock/visibility',()=>{
  const e=new Editor(),page=e.pageId;
  const a=e.create('rectangle',{name:'Card A',fill:'#abc',stroke:'#fff',strokeWidth:2});
  const b=e.create('ellipse',{name:'Card B',fill:'#aabbccff',stroke:'#ffffff',strokeWidth:2});
  const g=e.create('group',{name:'Hidden group'});
  const h=e.create('rectangle',{parentId:g,fill:'#abc'});e.update(g,{visible:false});
  const l=e.create('group',{name:'Locked group'});
  const k=e.create('rectangle',{parentId:l,fill:'#abc'});e.update(l,{locked:true});
  const c=e.create('rectangle',{fill:'#abc',fillGradient:{kind:'linear',start:{x:0,y:0},end:{x:1,y:1},stops:[{offset:0,color:'#abc'},{offset:1,color:'#fff'}]}});
  const p2=e.addPage('Other');e.create('rectangle',{fill:'#abc'});e.setPage(page);
  const rows=pageLayers(e.document,page);
  expect(new Set(similarLayerIds(rows,e.document.nodes[a],'fill'))).toEqual(new Set([a,b]));
  expect(new Set(similarLayerIds(rows,e.document.nodes[a],'stroke'))).toEqual(new Set([a,b]));
  expect(similarLayerIds(rows,e.document.nodes[a],'kind')).toContain(c);
  expect(rows.filter(r=>matchesLayerFilter(r,'hidden')).map(r=>r.node.id)).toEqual([g,h]);
  expect(rows.filter(r=>matchesLayerFilter(r,'locked')).map(r=>r.node.id)).toEqual([l,k]);
  expect(rows.every(r=>r.node.id!==p2)).toBe(true);
 });
 it('selects actual ranges, toggle selection and ignores inaccessible rows',()=>{
  const e=new Editor(),a=e.create('rectangle'),b=e.create('ellipse'),c=e.create('text'),d=e.create('rectangle');
  e.update(b,{locked:true});
  const rows=pageLayers(e.document,e.pageId);
  expect(layerClickSelection(rows,[d],d,a,true,false)).toEqual([d,c,a]);
  expect(layerClickSelection(rows,[d],d,a,false,true)).toEqual([d,a]);
  expect(layerClickSelection(rows,[d,a],a,d,false,true)).toEqual([a]);
  expect(layerClickSelection(rows,[a],a,b,false,false)).toEqual([a]);
 });
 it('supports literal replacement, ordered numbering and nonrecursive tokens',()=>{
  const rows=[{id:'a',name:'Card $n'},{id:'b',name:'Card B'}];
  expect(planLayerNames(rows,{mode:'pattern',pattern:'Icon/$name-$n',start:8,digits:3}).map(r=>r.name)).toEqual(['Icon/Card $n-008','Icon/Card B-009']);
  expect(planLayerNames(rows,{mode:'replace',find:'$n',replace:'1'}).map(r=>r.name)).toEqual(['Card 1','Card B']);
  expect(()=>planLayerNames([{id:'x',name:'A'}],{mode:'replace',find:'A',replace:''})).toThrow();
  expect(()=>planLayerNames(rows,{mode:'pattern',pattern:'x'.repeat(1025),start:1,digits:2})).toThrow();
 });
 it('renames 1000 layers in one graph update and one undo; failed batch is atomic',()=>{
  const d=createDocument(),page=d.nodes[d.pageIds[0]];
  for(let i=0;i<1000;i++){const n=createNode('rectangle',{id:'r-'+i,parentId:page.id,name:'Old '+i});d.nodes[n.id]=n;page.children.push(n.id);}
  const e=new Editor(d),entries=page.children.map((id,i)=>({id,name:'New '+i}));
  e.select(page.children);e.markSaved();const before=e.document,rev=e.documentRevision;
  expect(e.renameLayers(entries)).toBe(1000);expect(e.documentRevision).toBe(rev+1);
  e.undo();expect(e.document).toEqual(before);expect(e.isDirty).toBe(false);
  e.redo();expect(e.document.nodes['r-999'].name).toBe('New 999');
  expect(e.renameLayers(entries)).toBe(0);
  const saved=e.document;e.update('r-999',{locked:true});const locked=e.document;
  expect(()=>e.renameLayers([{id:'r-0',name:'Changed'},{id:'r-999',name:'Invalid'}])).toThrow();
  expect(e.document).toBe(locked);expect(e.document.nodes['r-0'].name).toBe(saved.nodes['r-0'].name);
 });
 it('pastes vector appearance in one undo without changing geometry or text',()=>{
  const e=new Editor(),source=e.create('rectangle',{fill:'#aa55cc',stroke:'#000',strokeWidth:3,opacity:.7,cornerRadius:6,fillGradient:{kind:'linear',start:{x:0,y:0},end:{x:1,y:1},stops:[{offset:0,color:'#111'},{offset:1,color:'#fff'}]}});
  const a=e.create('rectangle',{name:'Target A',width:80,height:90,transform:[1,0,0,1,20,30]});
  const b=e.create('ellipse',{name:'Target B',fill:'#eee'});
  const text=e.create('text',{text:'Keep me'});e.select([a,b,text]);
  e.markSaved();const before=e.document,appearance=copyVectorAppearance(e.document.nodes[source]),rev=e.documentRevision;
  expect(e.pasteVectorAppearance(appearance)).toBe(2);expect(e.documentRevision).toBe(rev+1);
  expect(e.document.nodes[a]).toMatchObject({fill:'#aa55cc',strokeWidth:3,opacity:.7,width:80,height:90,transform:[1,0,0,1,20,30],cornerRadius:6,name:'Target A'});
  expect(e.document.nodes[b].fillGradient).toEqual(appearance.fillGradient);
  expect(e.document.nodes[text]).toEqual(before.nodes[text]);
  expect(e.document.nodes[b].cornerRadius).toBe(before.nodes[b].cornerRadius);
  e.undo();expect(e.document).toEqual(before);expect(e.isDirty).toBe(false);
 });
});
