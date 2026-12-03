const archived='7e6e2b8de44e1eb4888b34f012288c32e24643eafe9c350fe79e9881935cb318';
const current='20dee547e85788b809b0cb377ded1e189ca09d60e1a5e989116c75b48975f9bd';
const mismatch=()=>new Error('ECONOMY_POLICY_MISMATCH');
export function economyBuild(art,policy){
 if(!Array.isArray(art)||art.length!==262||!Array.isArray(policy?.items)||policy.items.length!==art.length)throw mismatch();
 const source=art[0]?.source_build;
 // Existing generated art predates an explicit source label. Only its archived
 // pin may be used, and only if every row is consistently unlabelled.
 const build=source===undefined?archived:source;
 if(![archived,current].includes(build)||policy.build!==build||art.some(row=>row?.source_build!==source))throw mismatch();
 const byId=new Map(art.map(row=>[row?.id,row?.category]));
 if(byId.size!==art.length||new Set(policy.items.map(row=>row?.id)).size!==art.length||
    policy.items.some(row=>typeof row?.id!=='string'||typeof row.category!=='string'||byId.get(row.id)!==row.category))throw mismatch();
 return build;
}
