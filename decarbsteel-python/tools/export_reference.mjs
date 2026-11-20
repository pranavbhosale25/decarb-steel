/** Development-only TypeScript oracle. JSON input and output, no model writes. */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {calculate, resolveInputs} from '../../decarbsteel-web/src/engine/index.ts';
import {TIER1_INPUTS, ADVANCED_INPUTS} from '../../decarbsteel-web/src/inputs/inputConfig.ts';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const snake=s=>s.replace(/([A-Z]+)([A-Z][a-z])/g,'$1_$2').replace(/([a-z0-9])([A-Z])/g,'$1_$2').toLowerCase();
const normalize=s=>snake(s.replaceAll('₂','2').replaceAll('₃','3')).replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'');
const baseline=Object.fromEntries([...TIER1_INPUTS,...ADVANCED_INPUTS].map(s=>[s.cell,s.defaultValue]));
if(process.argv.includes('--catalog')) {
  const ts=createRequire(path.join(root,'decarbsteel-web/package.json'))('typescript');
  const source=fs.readFileSync(path.join(root,'decarbsteel-web/src/engine/resolveInputs.ts'),'utf8');
  const sf=ts.createSourceFile('resolve.ts',source,ts.ScriptTarget.Latest,true);
  const bindings={};
  function visit(n){
    if(ts.isPropertyAssignment(n)&&ts.isCallExpression(n.initializer)){
      const args=n.initializer.arguments;
      if(args[0]?.getText(sf)==='state'&&args[1]&&ts.isStringLiteral(args[1]))bindings[args[1].text]=n.name.text;
    }
    ts.forEachChild(n,visit);
  }
  visit(sf);
  const specs=[...TIER1_INPUTS.map(s=>({...s,tier:'base'})),...ADVANCED_INPUTS.map(s=>({...s,tier:'advanced'}))].map(s=>{
    const name=s.cell.startsWith('PC_')?normalize(s.label):bindings[s.cell]?snake(bindings[s.cell]):normalize(s.label);
    const group=s.tier==='base'?'base':normalize(s.group);
    const jsonPath=s.tier==='base'?['base',name]:['advanced',group,name];
    return {...s,name,path:jsonPath,engineField:bindings[s.cell]??null};
  });
  const overrides={base:{},advanced:{}};
  for(const s of specs){let o=overrides;for(const k of s.path.slice(0,-1))o=o[k]??={};const k=s.path.at(-1);if(k in o)throw Error('Duplicate path '+s.path.join('.'));o[k]=s.defaultValue;}
  const manifest={};
  function scan(dir){for(const f of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,f.name);if(f.isDirectory())scan(p);else if(/\.ts$/.test(p))manifest[path.relative(root,p)]=crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');}}
  scan(path.join(root,'decarbsteel-web/src/engine'));
  manifest['decarbsteel-web/src/inputs/inputConfig.ts']=crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'decarbsteel-web/src/inputs/inputConfig.ts'))).digest('hex');
  for (const relative of ['spec/decarbSTEEL_Fidelity_Harness.json', 'spec/decarbSTEEL v5_update.xlsx', 'spec/Introduction_to_decarbSTEEL_Version_5.md']) {
    manifest[relative] = crypto.createHash('sha256').update(fs.readFileSync(path.join(root,relative))).digest('hex');
  }
  process.stdout.write(JSON.stringify({specs,baseline,scenario:{schema:'decarbsteel.python.scenario',schema_version:1,id:'v5_defaults',baseline:'v5-defaults',overrides},manifest}));
} else {
  const scenarios=JSON.parse(fs.readFileSync(0,'utf8'));
  process.stdout.write(JSON.stringify(scenarios.map(s=>{const state={...baseline,...s};return {inputs:resolveInputs(state),...calculate(resolveInputs(state))};})));
}
