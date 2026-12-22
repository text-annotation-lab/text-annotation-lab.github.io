// Quoted evidence: passages a model quotes in its explanation are found in the source text despite curly or
// straight quotes, case, punctuation, line breaks, accents, and words hyphenated across a line; an ellipsis
// splits a passage into parts that must appear in order; short quotations are left alone; and the note
// under the explanation says plainly what was and was not found. The detail panel is wired to the check.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createRequire}=require('node:module'),root=process.cwd(),ts=require(path.join(root,'node_modules/typescript')),req=createRequire(path.join(root,'package.json'));
const source=file=>fs.readFileSync(path.join(root,file),'utf8');
function load(file){
 const exports={},code=ts.transpileModule(source(file),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true,target:ts.ScriptTarget.ES2022}}).outputText;
 new Function('exports','require',code)(exports,id=>req(id));return exports;
}
const {compact,quotedPassages,findPassage,checkQuotes,evidenceSummary}=load('lib/quote-evidence.ts');

const washington='Among the vicissitudes incident to life no event could have filled me with greater anxieties. On the other hand, the magnitude and difficulty of the trust to which the voice of my country called me, being suffi-\ncient to awaken in the wisest and most experienced of her citizens a distrustful scrutiny…\n\nSuch being the impressions under which I have, in obedience to the public summons, repaired to the present station.';
const src=compact(washington);
const at=(text,quote)=>{const r=findPassage(compact(text),quote);return r&&r.map(([a,b])=>text.slice(a,b));};

// Found despite curly/straight quotes, case, punctuation, and a hyphen at a line end.
assert.deepEqual(at(washington,'The magnitude and difficulty of the trust'),['the magnitude and difficulty of the trust']);
assert.deepEqual(at(washington,'being sufficient to awaken in the wisest'),['being suffi-\ncient to awaken in the wisest']);
assert.deepEqual(at(washington,'in obedience to the public summons repaired'),['in obedience to the public summons, repaired']);
// An ellipsis or a bracketed insertion splits the passage; the parts must appear in order.
assert.deepEqual(at(washington,'the magnitude and difficulty … a distrustful scrutiny'),['the magnitude and difficulty','a distrustful scrutiny']);
assert.deepEqual(at(washington,'the voice of [his] country called me'),['the voice of','country called me']);
assert.equal(findPassage(src,'a distrustful scrutiny ... the magnitude and difficulty'),null,'parts out of order');
assert.equal(findPassage(src,'the magnitude and complexity of the trust'),null,'a changed word is not found');
// Accents do not hide a match.
assert.deepEqual(at('Le café était plein de monde ce soir-là.','le cafe etait plein de monde'),['Le café était plein de monde']);

// Which quotations are checked: four words or more, curly or straight; short ones and single quotes are skipped.
const explanation='The register is “formal” and “very elevated,” as in “the magnitude and difficulty of the trust” and "a distrustful scrutiny of my qualifications" (Washington\'s own words).';
assert.deepEqual(quotedPassages(explanation).map(p=>p.quote),['the magnitude and difficulty of the trust','a distrustful scrutiny of my qualifications']);
for(const p of quotedPassages(explanation))assert.equal(explanation.slice(p.start,p.end),p.quote,'start and end bound the quoted words');
const checked=checkQuotes(explanation,src);
assert.ok(checked[0].ranges,'first passage found');
assert.equal(checked[1].ranges,null,'second passage is not in the source');

// The note.
const found={ranges:[[0,1]]},missing={ranges:null};
assert.equal(evidenceSummary([]).text,'');
assert.equal(evidenceSummary([found]).text,'The quoted passage appears in the source text.');
assert.equal(evidenceSummary([found,found,found]).text,'All 3 quoted passages appear in the source text.');
assert.equal(evidenceSummary([missing]).text,'This quoted passage was not found in the source text. Check it before you rely on it.');
assert.equal(evidenceSummary([missing,missing]).text,'None of the 2 quoted passages were found in the source text. Check them before you rely on them.');
assert.equal(evidenceSummary([found,missing,found]).text,'1 of 3 quoted passages was not found in the source text. Check it before you rely on it.');
assert.equal(evidenceSummary([found,missing,missing]).text,'2 of 3 quoted passages were not found in the source text. Check them before you rely on them.');
assert.match(evidenceSummary([missing],{truncated:true}).text,/Only the first 200,000 characters were searched\.$/);
assert.match(evidenceSummary([missing],{pdf:true}).text,/In a PDF, the extracted text can differ from the page, so check the original too\.$/);
assert.doesNotMatch(evidenceSummary([found],{pdf:true,truncated:true}).text,/PDF|200,000/,'caveats only when something is missing');

// Wiring: the detail panel checks the selected text, marks the explanation, shows the note, and the preview highlights.
const page=source('app/page.tsx');
assert.match(page,/<EvidenceProvider key=\{current\.id\} file=\{current\.file\} texts=\{evidenceTexts\(current\)\}>/);
assert.match(page,/\{hasSeparateExplanation\(current\)&&<p><QuotedText>\{current\.explanation!\}<\/QuotedText><\/p>\}<EvidenceNote\/>/);
assert.match(source('components/source-text-preview.tsx'),/<HighlightedSource text=\{result\.text\} ranges=\{evidence\?\.ranges\|\|\[\]\}\/>/);
assert.match(source('components/named-answer-detail.tsx'),/if\(!hasMarkdown\(text\)\)return <QuotedText>\{text\}<\/QuotedText>;/);
assert.match(source('app/globals.css'),/mark\.evidence\{color:inherit;background:linear-gradient\(transparent 12%,#f2b33d80/);
console.log('PASS: quoted passages found or flagged, ellipses and hyphenation handled, short quotations skipped, the note, and the wiring.');
