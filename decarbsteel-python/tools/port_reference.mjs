/** One-time, development-only syntax migration. Outputs an apply_patch patch.
 * Arithmetic and source cell comments are retained. Python has no JS runtime dependency.
 * Do not rerun over manually maintained Python modules.
 */
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const require = createRequire(path.join(root, 'decarbsteel-web/package.json'));
const ts = require('typescript');
const files = {
  'types.ts': 'constants/defaults.py',
  'constants/molecularWeights.ts': 'constants/molecular_weights.py',
  'constants/materialPrices.ts': 'constants/material_prices.py',
  'constants/hotMetalComposition.ts': 'constants/hot_metal_composition.py',
  'constants/pathwayRegistry.ts': 'constants/pathways.py',
  'sheets/sheet01-blastFurnace.ts': 'sheets/sheet01_blast_furnace.py',
  'sheets/sheet02-directReduction.ts': 'sheets/sheet02_direct_reduction.py',
  'sheets/sheet03-esf.ts': 'sheets/sheet03_esf.py',
  'sheets/sheet04-bof.ts': 'sheets/sheet04_bof.py',
  'sheets/sheet05-eaf.ts': 'sheets/sheet05_eaf.py',
  'sheets/sheet06-productionCost.ts': 'sheets/sheet06_production_cost.py',
  'sheets/sheet07-hydrogenOptions.ts': 'sheets/sheet07_hydrogen_options.py',
  'sheets/sheet08-hydrogenProduction.ts': 'sheets/sheet08_hydrogen_production.py',
  'sheets/sheet09-bfOperationalConstraints.ts': 'sheets/sheet09_bf_operational_constraints.py',
  'sheets/sheet10-driMassEnergyBalance.ts': 'sheets/sheet10_dri_mass_energy_balance.py',
  'sheets/sheet11-esfMassEnergyBalance.ts': 'sheets/sheet11_esf_mass_energy_balance.py',
  'sheets/sheet12-eafMassEnergyBalance.ts': 'sheets/sheet12_eaf_mass_energy_balance.py',
  'sheets/sheet13-bofMassBalance.ts': 'sheets/sheet13_bof_mass_balance.py',
  'sheets/sheet14-enthalpy.ts': 'sheets/sheet14_enthalpy.py',
  'resolveInputs.ts': '_resolve.py',
  'exhaustiveResults.ts': '_engine.py',
};
const snake = s => /^[A-Z_0-9]+$/.test(s) ? s : s.replace(/([A-Z]+)([A-Z][a-z])/g,'$1_$2').replace(/([a-z0-9])([A-Z])/g,'$1_$2').toLowerCase();
const names = s => ({num:'_number', bool:'_boolean', str:'_string', Number:'float', undefined:'None', Infinity:'math.inf'}[s] ?? snake(s));
let sf, serial=0, prelude=[];
const clean = s => s.replace(/[\u2013\u2014]/g, ':');
function typename(t) {
  if (!t) return 'Any';
  const s=t.getText(sf);
  if (s==='number') return 'float';
  if (s==='boolean') return 'bool';
  if (s==='string') return 'str';
  if (s.includes('number') && s.includes("'MAX'")) return 'float | str';
  if (s==='number | undefined' || s==='number | null') return 'float | None';
  return 'Any';
}
function expr(n) {
  if (!n) return 'None';
  if (ts.isIdentifier(n)) return names(n.text);
  if (ts.isNumericLiteral(n)) return n.text;
  if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) return JSON.stringify(n.text);
  if(n.kind===ts.SyntaxKind.TrueKeyword) return 'True';
  if(n.kind===ts.SyntaxKind.FalseKeyword) return 'False';
  if(n.kind===ts.SyntaxKind.NullKeyword) return 'None';
  if(ts.isParenthesizedExpression(n)||ts.isAsExpression(n)||ts.isNonNullExpression(n)||ts.isTypeAssertionExpression(n)) return `(${expr(n.expression)})`;
  if(ts.isPropertyAccessExpression(n)) return `${expr(n.expression)}[${JSON.stringify(n.name.text)}]`;
  if(ts.isElementAccessExpression(n)) {
    const b=expr(n.expression),k=expr(n.argumentExpression);
    return ['production_cost_by_config_row','bof_source_by_row'].includes(b)?`${b}.get(${k})`:`${b}[${k}]`;
  }
  if(ts.isArrayLiteralExpression(n)) return '['+n.elements.map(e=>ts.isSpreadElement(e)?'*'+expr(e.expression):expr(e)).join(', ')+']';
  if(ts.isObjectLiteralExpression(n)) return '{'+n.properties.map(p=>{
    if(ts.isSpreadAssignment(p)) return '**'+expr(p.expression);
    if(ts.isShorthandPropertyAssignment(p)) return JSON.stringify(p.name.text)+': '+expr(p.name);
    const key=ts.isNumericLiteral(p.name)?p.name.text:JSON.stringify(p.name.text);
    return key+': '+expr(p.initializer);
  }).join(', ')+'}';
  if(ts.isPrefixUnaryExpression(n)) return '('+({[ts.SyntaxKind.ExclamationToken]:'not ',[ts.SyntaxKind.MinusToken]:'-',[ts.SyntaxKind.PlusToken]:'+'}[n.operator])+expr(n.operand)+')';
  if(ts.isConditionalExpression(n)) return `(${expr(n.whenTrue)} if ${expr(n.condition)} else ${expr(n.whenFalse)})`;
  if(ts.isBinaryExpression(n)) {
    if(n.operatorToken.kind===ts.SyntaxKind.QuestionQuestionToken){
      const l=ts.isPropertyAccessExpression(n.left)?`${expr(n.left.expression)}.get(${JSON.stringify(n.left.name.text)})`:expr(n.left);
      return `(${l} if ${l} is not None else ${expr(n.right)})`;
    }
    const op={'===':'==','!==':'!=','&&':'and','||':'or'}[n.operatorToken.getText(sf)]??n.operatorToken.getText(sf);
    return `(${expr(n.left)} ${op} ${expr(n.right)})`;
  }
  if(ts.isTemplateExpression(n)) return '('+[JSON.stringify(n.head.text),...n.templateSpans.flatMap(s=>[`str(${expr(s.expression)})`,JSON.stringify(s.literal.text)])].join(' + ')+')';
  if(ts.isArrowFunction(n)) {
    if(ts.isBlock(n.body)) {
      const id='_mapped_'+(++serial); prelude.push(...func(n,id)); return id;
    }
    return `(lambda ${n.parameters.map(p=>names(p.name.text)).join(', ')}: ${expr(n.body)})`;
  }
  if(ts.isCallExpression(n)) {
    if(ts.isPropertyAccessExpression(n.expression)) {
      const b=n.expression.expression,m=n.expression.name.text;
      if(b.getText(sf)==='Math')return `${({abs:'abs',max:'max',min:'min',sqrt:'math.sqrt',log:'math.log',round:'js_round'}[m])}(${n.arguments.map(expr).join(', ')})`;
      if(b.getText(sf)==='Number'&&m==='isNaN')return `math.isnan(${expr(n.arguments[0])})`;
      if(b.getText(sf)==='Object'&&m==='entries')return `${expr(n.arguments[0])}.items()`;
      if(m==='trim')return `${expr(b)}.strip()`;
      if(m==='find') {const a=n.arguments[0],v=names(a.parameters[0].name.text);return `next((${v} for ${v} in ${expr(b)} if ${expr(a.body)}), None)`;}
      if(m==='map')return `list(map(${expr(n.arguments[0])}, ${expr(b)}))`;
    }
    return `${expr(n.expression)}(${n.arguments.map(expr).join(', ')})`;
  }
  if(ts.isNewExpression(n)) return `ValueError(${n.arguments.map(expr).join(', ')})`;
  throw Error('Unsupported expression '+ts.SyntaxKind[n.kind]+' '+n.getText(sf));
}
function indent(lines){return lines.map(l=>'    '+l);}
function comments(n){return (ts.getLeadingCommentRanges(sf.text,n.pos)||[]).flatMap(r=>sf.text.slice(r.pos,r.end).replace(/^\/\*\*?|\*\/$/g,'').split('\n').map(s=>s.replace(/^\s*\*?\s?/,'').trim()).filter(Boolean).map(s=>'# '+clean(s)));}
function func(n,override) {
  const name=override??names(n.name.text);
  const ps=n.parameters.map(p=>`${p.dotDotDotToken?'*':''}${names(p.name.text)}: ${typename(p.type)}${p.initializer?' = '+expr(p.initializer):''}`);
  const ret=typename(n.type);
  const save=currentReturn; currentReturn=ret;
  const body=ts.isBlock(n.body)?statements(n.body.statements):['return '+expr(n.body)];
  currentReturn=save;
  const line=sf.getLineAndCharacterOfPosition(n.getStart(sf)).line+1;
  return [`def ${name}(${ps.join(', ')}) -> ${ret}:`,...indent([`"""Port of ${n.name?.text??'local expression'}; source line ${line}. See module source reference."""`,...body])];
}
let currentReturn='Any';
function statement(n) {
  if(ts.isVariableStatement(n))return n.declarationList.declarations.flatMap(d=>{
    const v=expr(d.initializer);
    if(ts.isObjectBindingPattern(d.name)) {const temp='_unpacked_'+(++serial); return [temp+' = '+v,...d.name.elements.map(e=>`${names(e.name.text)} = ${temp}[${JSON.stringify(e.propertyName?.text??e.name.text)}]`)];}
    return [`${names(d.name.text)} = ${v}`];
  });
  if(ts.isFunctionDeclaration(n))return func(n);
  if(ts.isReturnStatement(n)){const v=expr(n.expression);return ['return '+(currentReturn==='float'?`float(${v})`:v)];}
  if(ts.isExpressionStatement(n)) {
    const e=n.expression;
    if(ts.isBinaryExpression(e)&&[ts.SyntaxKind.EqualsToken,ts.SyntaxKind.PlusEqualsToken,ts.SyntaxKind.MinusEqualsToken].includes(e.operatorToken.kind))return [`${expr(e.left)} ${e.operatorToken.getText(sf)} ${expr(e.right)}`];
    return [expr(e)];
  }
  if(ts.isIfStatement(n))return [`if ${expr(n.expression)}:`,...indent(body(n.thenStatement)),...(n.elseStatement?['else:',...indent(body(n.elseStatement))]:[])];
  if(ts.isForOfStatement(n)) {
    const v=n.initializer.declarations[0].name;
    const binding=ts.isArrayBindingPattern(v)?v.elements.map(e=>names(e.name.text)).join(', '):names(v.text);
    return [`for ${binding} in ${expr(n.expression)}:`,...indent(body(n.statement))];
  }
  if(ts.isThrowStatement(n))return ['raise '+expr(n.expression)];
  if(ts.isTypeAliasDeclaration(n)||ts.isInterfaceDeclaration(n)||ts.isExportDeclaration(n))return [];
  throw Error('Unsupported statement '+ts.SyntaxKind[n.kind]+' '+n.getText(sf));
}
function body(n){return ts.isBlock(n)?statements(n.statements):statement(n);}
function statements(ns){return ns.flatMap(n=>{const old=prelude;prelude=[];const out=statement(n),p=prelude;prelude=old;return [...comments(n),...p,...out];});}
let patch='*** Begin Patch\n';
function output(dest,text){const p=path.join(root,'decarbsteel-python',dest);const old=fs.existsSync(p)?fs.readFileSync(p,'utf8'):null;patch+=old===null?'*** Add File: '+p+'\n':'*** Update File: '+p+'\n@@\n'+old.trimEnd().split('\n').map(l=>'-'+l).join('\n')+'\n';patch+=text.trimEnd().split('\n').map(l=>'+'+l).join('\n')+'\n';}
for(const [source,target] of Object.entries(files)) {
  const filename=path.join(root,'decarbsteel-web/src/engine',source);
  sf=ts.createSourceFile(filename,fs.readFileSync(filename,'utf8'),ts.ScriptTarget.Latest,true);
  let imports=['from __future__ import annotations','import math','from typing import Any'];
  imports.push(target.includes('/')?'from .._numeric import js_round': 'from ._numeric import js_round');
  for(const n of sf.statements.filter(ts.isImportDeclaration)) {
    if(n.importClause?.isTypeOnly)continue;
    const bindings=n.importClause?.namedBindings;
    if(!bindings||!ts.isNamedImports(bindings))continue;
    const symbols=bindings.elements.filter(e=>!e.isTypeOnly).map(e=>names(e.propertyName?.text??e.name.text)+(e.propertyName?' as '+names(e.name.text):''));
    if(!symbols.length)continue;
    const input=path.posix.normalize(path.posix.join(path.posix.dirname(source),n.moduleSpecifier.text));
    const mapped=input==='sheets/materialsCostHelper.ts'?'sheets/materials_cost_helper.py':files[input];
    if(!mapped)throw Error('Unknown import '+input);
    const rel=path.posix.relative(path.posix.dirname(target),mapped.replace(/\.py$/,''));
    const ups=rel.split('/').filter(p=>p==='..').length;
    const mod='.'.repeat(ups+1)+rel.split('/').filter(p=>p!=='..').join('.');
    imports.push(`from ${mod} import ${symbols.join(', ')}`);
  }
  let nodes=sf.statements.filter(n=>!ts.isImportDeclaration(n));
  if(source==='resolveInputs.ts')nodes=nodes.filter(n=>!ts.isFunctionDeclaration(n)||!['num','bool','str','numOrMax'].includes(n.name.text));
  let code=`"""Calculations ported from decarbsteel-web/src/engine/${source}.\n\nAll original arithmetic, assumptions, and workbook references are preserved.\nInternal record keys follow the source for numerical conformance.\n"""\n\n`+imports.join('\n')+'\n\n';
  if(source==='resolveInputs.ts') {
    code=code.replace('from .types import DEFAULT_ADVANCED_INPUTS','from .constants.defaults import DEFAULT_ADVANCED_INPUTS');
    code+='def _number(state: Any, cell: str, fallback: Any) -> Any:\n    return state.get(cell, fallback)\n\ndef _boolean(state: Any, cell: str, fallback: Any) -> Any:\n    return state.get(cell, fallback)\n\ndef _string(state: Any, cell: str, fallback: Any) -> Any:\n    return state.get(cell, fallback)\n\ndef num_or_max(state: Any, cell: str, fallback: Any) -> Any:\n    return state.get(cell, fallback)\n\n';
  }
  code+=statements(nodes).join('\n')+'\n';
  output('src/decarbsteel/'+target,code);
}
patch+='*** End Patch'; process.stdout.write(patch);
