// Regressions for the design review of December 22, 2026: the tab bar stays on one row on a first visit at wide windows,
// the active tab's underline stays under its name, download sizes on Corpus examples match the zips, Figure 1's size
// matches its picture, Chart results leads once every text is done, and the reworked reading pages keep their parts.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createRequire}=require('node:module'),root=process.cwd(),ts=require(path.join(root,'node_modules/typescript')),req=createRequire(path.join(root,'package.json'));
const source=file=>fs.readFileSync(path.join(root,file),'utf8');
function load(file){
 const exports={},code=ts.transpileModule(source(file),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
 new Function('exports','require',code)(exports,id=>id.startsWith('@/')||id.startsWith('.')?{}:req(id));return exports;
}
const css=source('app/globals.css');

// --- Tab bar: tighter tabs whenever the "New?" hint shows from 1,350 px up, with no upper limit --------------------------
assert.match(css,/@media\(min-width:1350px\)\{\.study-tabs:has\(\.start-hint\) \[data-slot=tabs-trigger\]\{padding-left:13px;padding-right:13px\}\}/);
assert.doesNotMatch(css,/min-width:1350px\) and \(max-width:1439px\)/,'The tighter tabs must not stop at 1,439 px');
// The "Experimental" label is an inline block, so the active tab's underline does not run through it.
assert.match(css,/\.experimental-nav-label\{display:inline-block;/);
assert.doesNotMatch(css,/\.experimental-nav-label\{display:inline\}/);

// --- Corpus examples: each notes row names the real size of its download --------------------------------------------
const zips={inaugural:'inaugural-corpus.zip',debates:'presidential_debates_corpus.zip',obituaries:'obituary_pairs_corpus.zip',scouts:'scouts_campfire_corpus.zip',wpa:'wpa_narratives_women_men.zip',campaign:'campaign_speeches_2008_2016.zip',westerns:'dime_westerns_1870s.zip',billboard:'billboard_corpus.zip'};
const {collections}=load('components/corpus-chooser.tsx');
assert.equal(collections.length,8);
for(const c of collections){
 const bytes=fs.statSync(path.join(root,'public/teaching',zips[c.id])).size;
 assert.equal(c.download,`${(bytes/1e6).toFixed(1)} MB`,`${c.id}: the download size must match ${zips[c.id]}`);
 assert.ok(fs.existsSync(path.join(root,'public/teaching/pictures',c.id+'.jpg')),`${c.id}: thumbnail picture`);
 assert.match(c.thumb,/^\d+% \d+%$/);
}
const panels=source('components/teaching-panels.tsx');
for(const c of collections)assert.match(panels,new RegExp(`<summary><CorpusThumb id="${c.id}"/><h3 id="corpus-${c.id}"[^>]*>[^<]+</h3><CorpusRowLine id="${c.id}"/></summary>`));
assert.doesNotMatch(panels,/Notes &amp; download|Notes & download/);

// --- Further resources: years in their own column (no Start here tag), one table of provider pages ------------------------------------------
assert.equal((panels.match(/<article className="paper"><span className="paper-year">\d{4}<\/span>/g)||[]).length,6);
assert.doesNotMatch(panels,/Start here<\/span>/,'Jens removed the Start here tag');
assert.match(panels,/<article className="provider-docs">[\s\S]*?<th scope="row">Prompting guides<\/th>[\s\S]*?<th scope="row">Model overviews<\/th>/);
assert.match(panels,/<p className="tips-thesis">AI annotations are measurements to be evaluated\./);

// --- Get started ------------------------------------------------------------------------------------------------------
const start=source('components/get-started.tsx');
assert.match(start,/The Lab keeps it only/);assert.doesNotMatch(start,/The lab keeps/);
assert.equal((start.match(/className="teaching-tips step-list"/g)||[]).length,2);
assert.match(start,/<div className="side-notes">[\s\S]*?id="data-handling"[\s\S]*?Having trouble\?[\s\S]*?<\/div>/);

// --- Study example: Figure 1's stated size is its picture's size, and the picture is in its window frame --------------------
const html=JSON.parse(source('lib/study-example.json')).html;
const figure=html.match(/<figure class="figure-window"><a href="\/teaching\/study-example\/figure-1\.png\?v=(\d+)"[\s\S]*?<img src="[^"]+" width="(\d+)" height="(\d+)"/);
assert.ok(figure,'Figure 1 sits in the window frame');
const png=fs.readFileSync(path.join(root,'public/teaching/study-example/figure-1.png'));
assert.deepEqual([Number(figure[2]),Number(figure[3])],[png.readUInt32BE(16),png.readUInt32BE(20)],'Figure 1 width and height match the PNG');
assert.ok(fs.existsSync(path.join(root,'public/teaching/study-example/figure-1.webp')));
assert.ok(!/figure-1\.(png|webp)\?v=2/.test(html),'Every Figure 1 address uses the new version');

// --- Workspace: once every text is done, Chart results leads and the run buttons go quiet ---------------------------------
const page=source('app/page.tsx');
assert.match(page,/const allDone=!research&&docs\.length>0&&!annotating&&!batchJob&&docs\.every\(d=>d\.status==='done'\|\|d\.status==='error'\)&&docs\.some\(d=>d\.status==='done'\);/);
assert.match(page,/<ResultsChart rows=\{research\?rows:detailed\} scope=\{studyName\|\|''\} lead=\{allDone\}/);
assert.match(source('components/results-chart.tsx'),/variant=\{props\.lead\?'default':'outline'\}/);
assert.match(page,/<div className="clear-actions clear-text">/);

// --- Workspace: the selected text's details open under its row (both modes), or under the table when the row is not shown -
assert.match(page,/import \{Fragment,/);
assert.match(page,/const detailInline=Boolean\(current\)&&rows\.slice\(resultStart,resultStart\+100\)\.some\(d=>d\.id===current\?\.id\);/);
assert.match(page,/\{current&&detailInline&&d\.id===current\.id&&<TableRow className="detail-row"><TableCell colSpan=\{tableColumns\}>\{detailPanel\(true\)\}<\/TableCell><\/TableRow>\}<\/Fragment>\)\}<\/TableBody>/);
assert.match(page,/\{current&&!detailInline&&detailPanel\(false\)\}/);
assert.ok(page.includes("{!inline&&<button type=\"button\" className=\"textbutton\" onClick={()=>{const row=document.getElementById('document-row-'+current.id);row?.focus();row?.scrollIntoView({block:'nearest'});}}>Back to selected row</button>}"),'Back to selected row only when the details sit under the table');
assert.match(page,/<h3 className=\{inline\?'sr-only':undefined\}>\{current\.name\}<\/h3>/,'The name is not repeated on screen under its own row');
// The column count of the details row matches the table header.
const header=page.slice(page.indexOf('<div className="results"><Table><TableHeader>'),page.indexOf('</TableHeader>'));
assert.equal((header.match(/<TableHead[ >]/g)||[]).length,7,'Header cells: check, Document, Status, Score, field names, Run, compare');
assert.match(page,/const tableColumns=\(research\?1:0\)\+2\+\(tableFields\.showLegacy\?1:0\)\+tableFields\.names\.length\+\(research&&summaries\.length>0\?1:0\)\+\(compareSource\?1:0\);/);
assert.match(css,/\.detail\.detail-inline\{position:sticky;left:0;width:100cqw;/);

// --- About: the citation can be copied ----------------------------------------------------------------------------------
const about=source('components/about.tsx');
assert.match(about,/navigator\.clipboard\.writeText\(CITATION\)/);
assert.match(about,/const CITATION='Kjeldgaard-Christiansen, Jens\. 2026\. Text Annotation Lab\. https:\/\/asca\.au\.dk\/annotation-lab\.'/);

console.log('PASS: one-row tab bar, whole-name underline, real download sizes, Figure 1 size, Chart results lead, details under their row, and reading page parts.');
