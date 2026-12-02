'use strict';
const {spawnSync}=require('node:child_process');
const fs=require('node:fs');
const groups={
  "learning-core": [
    "stage21_training_keyboard_audit",
    "stage22_answer_drafts_browser",
    "stage23_complex_answers_browser",
    "stage24_attempt_lifecycle_browser"
  ],
  "learning-matrix": [
    "v306_stage2_sequential_browser",
    "g5_sequential_paragraph30_browser_oracle"
  ],
  "quick-atomic": [
    "v306_stage2_quick_browser",
    "v306_stage2_atomic_batch_browser"
  ],
  "special-review": [
    "v306_stage2_special_browser review",
    "v306_stage2_special_browser plan",
    "v306_stage2_special_browser quickplan"
  ],
  "special-written": [
    "v306_stage2_special_browser mix",
    "v306_stage2_special_browser grade4",
    "v306_stage2_special_browser table",
    "v306_stage2_special_browser column"
  ],
  "profiles": [
    "stage25_profile_isolation_browser",
    "v306_stage3_profiles_browser profiles",
    "v306_stage3_profiles_browser pin"
  ],
  "achievements": [
    "v306_stage3_profiles_browser achievement",
    "v306_stage3_profiles_browser achievement-replay",
    "v306_stage4_legacy_pending_browser"
  ],
  "economy-race": [
    "v306_stage3_economy_browser race",
    "v306_stage3_economy_browser stale",
    "v306_stage3_remaining_browser purchase",
    "v306_stage3_remaining_browser reroll",
    "v306_stage3_quest_browser"
  ],
  "economy-chests": [
    "v306_stage3_economy_browser exhaustion",
    "v306_stage3_chest_types_browser",
    "v306_stage3_presentation_browser",
    "shop_progress_v874_browser_test"
  ],
  "visual": [
    "ux105_v107_browser",
    "ux107_firstpaint_archive_browser",
    "ux107_badge_firstpaint_browser",
    "stage30_collection_media_browser",
    "v306_stage3_economy_browser avatar"
  ],
  "mobile": [
    "v306_loading_browser",
    "stage27_compact_mobile_browser",
    "stage28_offline_pwa_browser"
  ],
  "recovery": [
    "v306_stage4_recovery_browser native",
    "v306_stage4_recovery_browser live",
    "v306_stage4_recovery_browser divergence",
    "v306_stage4_recovery_browser abort",
    "v306_stage4_recovery_browser stale"
  ],
  "backups": [
    "v306_stage4_backup_browser export",
    "v306_stage4_backup_browser replace",
    "v306_stage4_backup_browser merge",
    "v306_stage4_backup_browser draft",
    "v306_stage4_backup_browser single-draft"
  ],
  "migration": [
    "v306_stage4_schema_fence_browser",
    "v306_idb_frontend_browser",
    "v306_stage5_persistent_browser"
  ]
};
const group=process.argv[2];if(!Object.hasOwn(groups,group))throw Error('Unknown group');
const results=[];
for(const spec of groups[group]){
 const [file,...args]=spec.split(' ');const started=Date.now();
 const r=spawnSync(process.execPath,['audits/'+file+'.cjs',...args],{stdio:'inherit',timeout:240000,env:{...process.env,MATKVEST_LEGACY_REF:'6ce06069116674f5a762e062df9b3d4ed04017b0'}});
 results.push({spec,status:r.status===0?'PASS':'FAIL',exit:r.status,signal:r.signal,error:r.error?.message,ms:Date.now()-started});
}
fs.mkdirSync('audits/out',{recursive:true});fs.writeFileSync('audits/out/stage5-'+group+'.json',JSON.stringify(results,null,2));
console.log('STAGE5_GROUP',group,JSON.stringify(results));if(results.some(r=>r.status!=='PASS'))process.exitCode=1;
