import type { DesignDocument,SceneNode } from '@design-ex/document-model';

/** One current-page traversal, in Layers-panel stacking order. Hidden and
 * locked ancestors are propagated rather than queried for each descendant. */
export interface LayerEntry { node:SceneNode; depth:number; visible:boolean; locked:boolean }
export function pageLayers(doc:DesignDocument,pageId:string):LayerEntry[]{
 const result:LayerEntry[]=[],page=doc.nodes[pageId];if(page?.type!=='page')return result;
 const visit=(id:string,depth:number,visible:boolean,locked:boolean)=>{
  const node=doc.nodes[id];if(!node)return;visible=visible&&node.visible;locked=locked||node.locked;
  result.push({node,depth,visible,locked});
  for(let i=node.children.length-1;i>=0;i--)visit(node.children[i],depth+1,visible,locked);
 };
 for(let i=page.children.length-1;i>=0;i--)visit(page.children[i],0,page.visible,page.locked);
 return result;
}
export type LayerFilter='all'|'shapes'|'text'|'images'|'containers'|'hidden'|'locked';
export const isVectorAppearance=(node:SceneNode|undefined)=>!!node&&['frame','rectangle','ellipse','path'].includes(node.type);
export function matchesLayerFilter(row:LayerEntry,filter:LayerFilter):boolean{
 const type=row.node.type;
 switch(filter){
 case 'all':return true;
 case 'shapes':return ['rectangle','ellipse','path'].includes(type);
 case 'text':return type==='text';
 case 'images':return type==='image'||type==='raster';
 case 'containers':return type==='group'||type==='frame';
 case 'hidden':return !row.visible;
 case 'locked':return row.locked;
 }
}
/** A visible-list range, not a DOM range: virtualization does not affect it.
 * Noneditable rows remain visible in the panel but cannot enter edit selection. */
export function layerClickSelection(rows:LayerEntry[],selection:string[],anchor:string|null,id:string,range:boolean,toggle:boolean):string[]{
 const at=rows.findIndex(r=>r.node.id===id);
 if(at<0||!rows[at].visible||rows[at].locked)return selection;
 const start=anchor?rows.findIndex(r=>r.node.id===anchor):-1;
 if(range&&start>=0){
  const ids=rows.slice(Math.min(start,at),Math.max(start,at)+1).filter(r=>r.visible&&!r.locked).map(r=>r.node.id);
  return toggle?[...new Set([...selection,...ids])]:ids;
 }
 return toggle?selection.includes(id)?selection.filter(x=>x!==id):[...selection,id]:[id];
}
export type SimilarProperty='kind'|'fill'|'stroke'|'font';
function colorKey(value:string):string{
 const c=value.toLowerCase();if(c==='transparent')return c;
 const h=c.slice(1),expanded=h.length===3||h.length===4?[...h].map(x=>x+x).join(''):h;
 const rgba=expanded.length===6?expanded+'ff':expanded;
 return rgba.endsWith('00')?'transparent':rgba;
}
function propertyKey(node:SceneNode,property:SimilarProperty):string|null{
 if(property==='kind')return node.type;
 if(property==='font')return node.type==='text'?(node.characterStyle?.fontFamily??node.fontFamily??'Noto Sans'):null;
 if(!isVectorAppearance(node))return null;
 if(property==='stroke')return node.strokeWidth===0||colorKey(node.stroke)==='transparent'?'none':JSON.stringify([colorKey(node.stroke),node.strokeWidth]);
 const g=node.fillGradient;
 return g?JSON.stringify([g.kind,g.start.x,g.start.y,g.end.x,g.end.y,g.stops.map(s=>[s.offset,colorKey(s.color)])]):colorKey(node.fill);
}
export function canMatchProperty(node:SceneNode|undefined,property:SimilarProperty):boolean{return !!node&&propertyKey(node,property)!==null;}
export function similarLayerIds(rows:LayerEntry[],source:SceneNode,property:SimilarProperty):string[]{
 const key=propertyKey(source,property);if(key===null)return [];
 return rows.filter(r=>r.visible&&!r.locked&&propertyKey(r.node,property)===key).map(r=>r.node.id);
}
export interface RenameEntry { id:string; name:string }
export type RenameOptions={mode:'pattern';pattern:string;start:number;digits:number}|{mode:'replace';find:string;replace:string};
/** Literal replacement (no regex execution); stable panel-order numbering.
 * A token replacement never recursively expands token-looking old names. */
export function planLayerNames(entries:RenameEntry[],options:RenameOptions):RenameEntry[]{
 if(options.mode==='pattern'){
  if(!options.pattern.trim()||options.pattern.length>1024||!Number.isInteger(options.start)||options.start<0||options.start>999999||!Number.isInteger(options.digits)||options.digits<1||options.digits>6)throw Error('Invalid rename pattern');
 }else if(!options.find||options.find.length>1024||options.replace.length>1024)throw Error('Enter a valid search string');
 const result=entries.map((e,i)=>({id:e.id,name:(options.mode==='pattern'?options.pattern.replace(/\$(name|n)/g,(_,key)=>key==='name'?e.name:String(options.start+i).padStart(options.digits,'0')):e.name.split(options.find).join(options.replace))}));
 if(result.some(e=>!e.name.trim()||e.name.length>1024))throw Error('Invalid layer name');
 return result;
}
export interface AppearanceSnapshot { fill:string; fillGradient:SceneNode['fillGradient']; stroke:string; strokeWidth:number; opacity:number; blendMode:SceneNode['blendMode']; cornerRadius?:number }
export function copyVectorAppearance(node:SceneNode):AppearanceSnapshot{
 if(!isVectorAppearance(node))throw Error('Select a vector shape');
 return structuredClone({fill:node.fill,fillGradient:node.fillGradient,stroke:node.stroke,strokeWidth:node.strokeWidth,opacity:node.opacity,blendMode:node.blendMode,...(['frame','rectangle'].includes(node.type)?{cornerRadius:node.cornerRadius??0}:{})});
}
export function appearancePatch(node:SceneNode,appearance:AppearanceSnapshot):Partial<SceneNode>{
 if(!isVectorAppearance(node))throw Error('Select vector shapes');
 const {cornerRadius,...paint}=appearance;
 return {...structuredClone(paint),...(['frame','rectangle'].includes(node.type)&&cornerRadius!==undefined?{cornerRadius}:{})};
}
