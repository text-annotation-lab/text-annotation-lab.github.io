// Regressions for the bug audit of December 29, 2026: years and groups typed for the chart stay with repeated runs,
// GPT-5.6 Sol's price after its promotion, quotations in Danish and other European styles, and quotations in
// explanations written with Markdown.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createRequire}=require('node:module'),root=process.cwd(),ts=require(path.join(root,'node_modules/typescript')),req=createRequire(path.join(root,'package.json'));
const cache=new Map();
function load(file){
 const filename=path.join(root,file);if(cache.has(filename))return cache.get(filename);const exports={};cache.set(filename,exports);
 const code=ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
 const local=id=>{const target=id.startsWith('@/')?id.slice(2):id.startsWith('.')?path.relative(root,path.resolve(path.dirname(filename),id)):null;if(target===null)return req(id);return load(fs.existsSync(path.join(root,target+'.tsx'))?target+'.tsx':target+'.ts');};
 new Function('exports','require',code)(exports,local);return exports;
}
const {repeatKnowledgeItems}=load('lib/model-knowledge.ts'),{priceFor}=load('lib/cost-estimate/pricing.ts');
const {quotedPassages,checkQuotes,compact}=load('lib/quote-evidence.ts');

// --- Repeat study keeps the chart's years and groups, also when they were cleared (null) --------------------------
const item=(id,extra)=>({id,name:id,fields:[],status:'done',score:'3',runNumber:1,...extra});
const [first,second,third]=repeatKnowledgeItems([item('a',{chartYear:1700,chartGroup:'Gothic'}),item('b',{chartYear:null,chartGroup:null}),item('c')]);
assert.equal(first.chartYear,1700);assert.equal(first.chartGroup,'Gothic');assert.equal(first.score,undefined);
assert.equal(second.chartYear,null);assert.equal(second.chartGroup,null);
assert.ok(!('chartYear' in third)&&!('chartGroup' in third));

// --- GPT-5.6 Sol: the promotional price ended on November 30, 2026 ------------------------------------------------
const before=priceFor('openai','gpt-5.6-sol','2026-11-30'),after=priceFor('openai','gpt-5.6-sol','2026-12-01');
assert.deepEqual([before.input,before.output],[4,20]);assert.match(before.note,/promotional/);
assert.deepEqual([after.input,after.output,after.longInput,after.longOutput,after.cacheRead,after.note],[5,30,10,45,.1,undefined]);

// --- Quotation marks ----------------------------------------------------------------------------------------------
const words='den gamle by ved havet',quotes=text=>quotedPassages(text).map(p=>{assert.equal(text.slice(p.start,p.end).trim(),p.quote);return p.quote;});
for(const text of [`Teksten siger ”${words}” til sidst.`,`Teksten siger „${words}“ til sidst.`,`Teksten siger „${words}” til sidst.`,`Teksten siger »${words}« til sidst.`,`Le texte dit « ${words} » ici.`,`(”${words}”)`,`”${words}”`,`“${words}”`,`"${words}"`])assert.deepEqual(quotes(text),[words],text);
// The words between two English quotations are never read as a quotation of their own.
assert.deepEqual(quotes('It is “formal” and rather more elevated than “plain” speech would be.'),[]);
assert.deepEqual(quotes(`It says “${words}” and then goes on at length about “formal” matters.`),[words]);
assert.deepEqual(quotes(`Den er ”formel” og noget mere højstemt end ”jævn” tale, som i ”${words}”.`),[words]);
assert.deepEqual(quotes(`Den er »formel« og noget mere højstemt end »jævn« tale.`),[]);
assert.ok(checkQuotes(`Som i ”${words}”.`,compact('Her er Den gamle by, ved havet.'))[0].ranges);

// --- An explanation with Markdown is checked too, without its symbols, and its passages are marked ----------------
const page=fs.readFileSync(path.join(root,'app/page.tsx'),'utf8'),body=page.match(/function evidenceTexts\([^)]*\)\{(.*)\}\n/)[1];
const reply=load('lib/reply-text.ts'),{resultAnswer}=load('lib/answer-fields.ts');
const evidenceTexts=new Function('hasMarkdown','isWrittenAnswer','replyPreview','resultAnswer','row',body).bind(null,reply.hasMarkdown,()=>true,reply.replyPreview,resultAnswer);
const written=`It *stresses* this: “${words}”.`;
assert.deepEqual(evidenceTexts({explanation:written,answerFields:['Explanation'],answers:{f0:written}}),[`It stresses this: “${words}”.`],'checked once');
assert.match(fs.readFileSync(path.join(root,'components/named-answer-detail.tsx'),'utf8'),/<code>\{p\.text\}<\/code>:<QuotedText>\{p\.text\}<\/QuotedText>/);
console.log('PASS: repeated runs keep chart years and groups, GPT-5.6 Sol’s current price, European quotation marks, and Markdown explanations.');
