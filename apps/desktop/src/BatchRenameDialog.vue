<script setup lang="ts">
import {computed,ref} from 'vue';
import {useI18n} from 'vue-i18n';
import {X,ArrowRight} from '@lucide/vue';
import {planLayerNames,type RenameEntry} from '@design-ex/editor-core';
const props=defineProps<{entries:RenameEntry[]}>();
const emit=defineEmits<{close:[];apply:[entries:RenameEntry[]]}>();
const {t}=useI18n();
const mode=ref<'pattern'|'replace'>('pattern'),pattern=ref('$name'),start=ref(1),digits=ref(2),find=ref(''),replace=ref('');
const plan=computed(()=>{try{return planLayerNames(props.entries,mode.value==='pattern'?{mode:mode.value,pattern:pattern.value,start:start.value,digits:digits.value}:{mode:mode.value,find:find.value,replace:replace.value});}catch{return null;}});
const changes=computed(()=>plan.value?.filter((e,i)=>e.name!==props.entries[i].name).length??0);
function apply(){if(plan.value&&changes.value)emit('apply',plan.value);}
</script>
<template>
 <div class="modal-backdrop" @click.self="emit('close')">
  <section class="modal batch-rename" role="dialog" aria-modal="true" :aria-label="t('batchRename')" data-testid="batch-rename-dialog">
   <header><div><h2>{{t('batchRename')}}</h2><p class="hint compact">{{t('selection',{count:entries.length})}}</p></div><button class="icon-button" :aria-label="t('close')" @click="emit('close')"><X :size="18"/></button></header>
   <div class="format-buttons"><button class="subtle-button" :aria-pressed="mode==='pattern'" @click="mode='pattern'">{{t('renamePattern')}}</button><button class="subtle-button" data-testid="rename-mode-replace" :aria-pressed="mode==='replace'" @click="mode='replace'">{{t('renameReplace')}}</button></div>
   <template v-if="mode==='pattern'">
    <label class="rename-field">{{t('renamePattern')}}<input v-model="pattern" maxlength="1024" data-testid="rename-pattern"/></label>
    <div class="rename-tokens"><button class="subtle-button" @click="pattern+='$name'">{{t('renameCurrent')}} <code>$name</code></button><button class="subtle-button" @click="pattern+='$n'">{{t('renameNumber')}} <code>$n</code></button></div>
    <div class="field-grid"><label class="rename-field">{{t('renameStart')}}<input v-model.number="start" type="number" min="0" max="999999" data-testid="rename-start"/></label><label class="rename-field">{{t('renameDigits')}}<input v-model.number="digits" type="number" min="1" max="6" data-testid="rename-digits"/></label></div>
   </template>
   <template v-else><label class="rename-field">{{t('renameFind')}}<input v-model="find" maxlength="1024" data-testid="rename-find"/></label><label class="rename-field">{{t('renameReplaceWith')}}<input v-model="replace" maxlength="1024" data-testid="rename-replacement"/></label></template>
   <h3 class="rename-preview-title">{{t('renamePreview')}}</h3>
   <div v-if="plan" class="rename-preview" data-testid="rename-preview"><div v-for="(entry,i) in plan.slice(0,8)" :key="entry.id"><span :title="entries[i].name">{{entries[i].name}}</span><ArrowRight :size="13"/><strong :title="entry.name">{{entry.name}}</strong></div><p v-if="plan.length>8" class="hint compact">+ {{plan.length-8}}</p></div>
   <p v-else class="rename-error" role="status">{{t('renameInvalid')}}</p>
   <div class="modal-actions"><button class="subtle-button" @click="emit('close')">{{t('cancel')}}</button><button class="primary-button" data-testid="apply-batch-rename" :disabled="!plan||!changes" @click="apply">{{t('rename')}} · {{changes}}</button></div>
  </section>
 </div>
</template>
<style scoped>
.batch-rename{width:520px}.rename-field{display:flex;flex-direction:column;gap:6px;margin:11px 0;color:var(--muted);font-size:12px}.rename-field input{width:100%;min-height:32px}.rename-tokens{display:flex;flex-wrap:wrap;gap:6px}.rename-tokens button{font-size:11px;padding:5px 8px}.rename-preview-title{margin-top:15px;font-size:12px}.rename-preview{margin-top:8px;padding:6px 10px;max-height:230px;overflow:auto;border:1px solid var(--border);border-radius:8px;background:var(--field)}.rename-preview>div{display:grid;grid-template-columns:minmax(0,1fr) 16px minmax(0,1fr);align-items:center;gap:6px;min-height:32px;border-bottom:1px solid var(--border)}.rename-preview span,.rename-preview strong{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px}.rename-preview span{color:var(--muted)}.rename-preview svg{color:var(--muted)}.rename-error{color:var(--danger)!important}
</style>
