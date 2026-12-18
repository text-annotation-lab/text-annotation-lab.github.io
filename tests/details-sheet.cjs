// The standard Lab's details from a spreadsheet (components/details-sheet.tsx): what a text's details are, the year
// and groups the results chart reads from them, the columns Download Excel gives them, and that the page offers the
// link only outside research mode. No requests are sent.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createRequire}=require('node:module'),root=process.cwd(),ts=require('../node_modules/typescript'),req=createRequire(path.join(root,'package.json'));
const cache=new Map();
function load(file){
 const filename=path.join(root,file);if(cache.has(filename))return cache.get(filename);const exports={};cache.set(filename,exports);
 const code=ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true,target:ts.ScriptTarget.ES2022}}).outputText;
 const local=id=>{
  if(id==='react')return {useRef:v=>({current:v}),useState:v=>[v,()=>{}]};
  if(id==='react/jsx-runtime')return {jsx:(type,props)=>({type,props}),jsxs:(type,props)=>({type,props}),Fragment:'Fragment'};
  if(id.startsWith('@/components/ui/'))return new Proxy({},{get:(_,key)=>String(key)});
  if(id.startsWith('@/'))return load(['.ts','.tsx'].map(ext=>id.slice(2)+ext).find(f=>fs.existsSync(path.join(root,f))));
  if(id.startsWith('.'))return load(path.relative(root,path.resolve(path.dirname(filename),id))+(fs.existsSync(path.resolve(path.dirname(filename),id)+'.ts')?'.ts':'.tsx'));
  return req(id);
 };
 new Function('exports','require','module',code)(exports,local,{exports});return exports;
}

(async()=>{
 const {textDetails,detailFields}=load('lib/text-details.ts'),chart=load('lib/chart-model.ts'),{applySheet,guessKeyColumn}=load('lib/research/columns.ts');
 // A text's details are its metadata columns with a value; human labels (research mode) are not details.
 const columns=[{name:'year',role:'meta'},{name:'tone_coder',role:'label'},{name:'speaker',role:'meta'}];
 assert.deepEqual(textDetails({cells:['2009','POSITIVE','Obama']},columns),[{heading:'year',value:'2009'},{heading:'speaker',value:'Obama'}]);
 assert.deepEqual(textDetails({cells:['','x','']},columns),[]);assert.deepEqual(textDetails({},columns),[]);
 assert.deepEqual(detailFields({cells:['','x']},columns),[{heading:'year',value:''},{heading:'speaker',value:''}]);

 // A sheet keyed by file names (with or without .txt, in a path) finds its texts; every other column can be a detail.
 const docs=[{id:'a',name:'2009-01-20_inaugural.txt'},{id:'b',name:'2012-11-07_victory.txt'},{id:'c',name:'2008-06-03_primary.txt'}];
 const sheet={header:['occasion','file','copyright_year'],rows:[['Inaugural','texts/2009-01-20_inaugural.txt','2009'],['Election night','2012-11-07_victory','2012'],['Primary','2008-06-03_primary.TXT','2008'],['Other','missing.txt','2000']]};
 const key=guessKeyColumn(docs,sheet);assert.equal(key,1);
 const result=applySheet(docs,[],sheet,key,['meta','','meta']);
 assert.equal(result.matched,3);assert.deepEqual(result.unmatched,['missing.txt']);assert.deepEqual(result.columns,[{name:'occasion',role:'meta'},{name:'copyright_year',role:'meta'}]);

 // The chart reads a year from a detail named year or date (also inside a longer name), never from an empty one.
 const row=(id,fields,extra={})=>({id,name:id+'.txt',status:'done',score:'3',fields,...extra});
 assert.equal(chart.effectiveYear(row('x',[{heading:'copyright_year',value:'1873'}])),1873);
 assert.equal(chart.effectiveYear(row('1901_y',[{heading:'date',value:''},{heading:'year',value:'1887'}])),1887);
 assert.equal(chart.effectiveYear(row('1901_z',[{heading:'date',value:''}])),1901);
 assert.equal(chart.effectiveYear(row('w',[{heading:'yearbook',value:'1950'}])),undefined);
 // A detail with 2 to 8 values, each used twice, can make the groups.
 const rows=['F','M','F','M'].map((sex,i)=>row('t'+i,[{heading:'sex',value:sex},{heading:'title',value:'Title '+i}]));
 assert.deepEqual(chart.groupableFields(rows),['sex']);
 assert.deepEqual(chart.buildUnits(rows,{key:'score',label:'Score'},{latestOnly:true,combine:true,groupRule:'field:sex'}).units.map(u=>u.group),['F','M','F','M']);

 // Download Excel: a text's details follow the file name, in the order of the columns; one named like another column gets a prefix.
 const {createResultsWorkbook}=load('lib/export-results.ts'),ExcelJS=req('exceljs');
 const done=(name,fields)=>({id:name,name,status:'done',score:'4',explanation:'Because.',prompt:'P',model:'gpt-6-luna',effort:'medium',fields});
 const buffer=await createResultsWorkbook([done('a.txt',[{heading:'year',value:''},{heading:'Explanation',value:'draft'}]),done('b.txt',[{heading:'year',value:'1999'},{heading:'Explanation',value:'final'}])],{prompt:'P',model:'gpt-6-luna',effort:'medium'});
 const book=new ExcelJS.Workbook();await book.xlsx.load(buffer);const sheetOut=book.getWorksheet('Results'),headers=sheetOut.getRow(1).values.slice(1);
 assert.deepEqual(headers.slice(0,3),['Filename','year','detail_Explanation']);assert(headers.includes('Explanation'));
 assert.equal(sheetOut.getCell(3,2).value,'1999');assert.equal(sheetOut.getCell(2,3).value,'draft');
 // Without details the workbook is as before.
 const plain=new ExcelJS.Workbook();await plain.xlsx.load(await createResultsWorkbook([done('a.txt')],{prompt:'P',model:'gpt-6-luna',effort:'medium'}));
 assert.equal(plain.getWorksheet('Results').getRow(1).values[2],'Score / category');

 // The page: the link and the chart's details appear only in the standard Lab.
 const page=fs.readFileSync(path.join(root,'app/page.tsx'),'utf8');
 assert(page.includes('{!research&&docs.length>0&&<TextDetails'));assert(page.includes('<ResultsChart rows={research?rows:detailed}'));
 assert(page.includes('createResultsWorkbook(research?viewDocs:detailed,'));
 console.log('details sheet ok');
})().catch(error=>{console.error(error);process.exit(1);});
