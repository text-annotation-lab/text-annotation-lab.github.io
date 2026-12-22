// Regressions for the bug audit of December 22, 2026: record numbers that read as years, the detail that holds a text's
// year, workbooks written with a namespace prefix, long and numeric details in Excel, long group names, crowded number
// figures, Danish letters in file names, a deleted run's failed attempts, and years typed for texts that are split.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createRequire}=require('node:module'),root=process.cwd(),ts=require(path.join(root,'node_modules/typescript')),req=createRequire(path.join(root,'package.json'));
const cache=new Map();
function load(file){
 const filename=path.join(root,file);if(cache.has(filename))return cache.get(filename);const exports={};cache.set(filename,exports);
 const code=ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
 const local=id=>{const target=id.startsWith('@/')?id.slice(2):id.startsWith('.')?path.relative(root,path.resolve(path.dirname(filename),id)):null;if(target===null)return req(id);return load(fs.existsSync(path.join(root,target+'.tsx'))?target+'.tsx':target+'.ts');};
 new Function('exports','require',code)(exports,local);return exports;
}
const names=load('lib/results-chart.ts'),chart=load('lib/chart-model.ts'),figures=load('lib/chart-figures.ts'),tables=load('lib/research/parse-table.ts'),runs=load('lib/research/runs.ts');
const {slugName}=load('lib/research/export.ts'),research=load('lib/research/figure.ts'),chunks=load('lib/chunk-text.ts'),{chunkDocuments}=load('lib/chunk-documents.ts'),{createResultsWorkbook}=load('lib/export-results.ts');
const source=file=>fs.readFileSync(path.join(root,file),'utf8');
const row=(name,fields,extra={})=>({id:name,name,status:'done',score:'3',fields,...extra});

(async()=>{
 // --- Record numbers in file names are not years -------------------------------------------------------------------
 const next=new Date().getFullYear()+1;
 assert.equal(names.suggestedYear('4501_Artist_Title.txt'),'');assert.equal(names.suggestedYear('G-6895.txt'),'');
 assert.equal(names.suggestedYear(`${next}_forecast.txt`),String(next));assert.equal(names.suggestedYear(`${next+1}_forecast.txt`),'');
 const songs=['1081_A.txt','1959_B.txt','3001_C.txt','4501_D.txt'],score={key:'score',label:'Score'},options={latestOnly:true,combine:true};
 assert.equal(names.namesGiveYears(songs),false);
 assert.equal(names.namesGiveYears(['1959_B.txt','1960_C.txt','9999_odd.txt']),true,'One odd name does not rule out the years of the others');
 assert.equal(names.namesGiveYears(['1959_4501_A.txt','1960_4502_B.txt']),true,'Names with two numbers decide nothing');
 assert.deepEqual(chart.buildUnits(songs.map(name=>row(name)),score,options).units.map(unit=>unit.year),[undefined,undefined,undefined,undefined]);
 assert.deepEqual(chart.buildUnits(songs.map((name,i)=>row(name,[{heading:'year',value:String(1960+i)}])),score,options).units.map(unit=>unit.year),[1960,1961,1962,1963],'A year detail still counts');
 assert.deepEqual(chart.buildUnits(['1789_W.txt','1861_L.txt'].map(name=>row(name)),score,options).units.map(unit=>unit.year),[1789,1861]);

 // --- The detail that holds the year, whichever other headings come before it ----------------------------------------
 const year=(...fields)=>chart.suggestedRowYear(row('x.txt',fields.map(([heading,value])=>({heading,value}))));
 assert.equal(year(['publication','New York Times'],['year','1987']),1987);
 assert.equal(year(['Date added','2024-05-01'],['year','1987']),1987);
 assert.equal(year(['Date added','2024-05-01']),undefined);assert.equal(year(['date_accessed','2024-05-01']),undefined);
 assert.equal(year(['date','1861–1865'],['published','1870']),1870);
 assert.equal(year(['Published in','Boston'],['copyright_year','1901']),1901);

 // --- Excel workbooks another program wrote: every element prefixed, and a table under an absolute path -----------------
 const ExcelJS=req('exceljs'),JSZip=req('jszip'),book=new ExcelJS.Workbook(),sheet=book.addWorksheet('Songs');
 sheet.addTable({name:'Songs',ref:'A1',headerRow:true,columns:[{name:'file'},{name:'year'}],rows:[['a & <b>.txt',1961],['x:c.txt',1962]]});
 const plain=await book.xlsx.writeBuffer(),zip=await JSZip.loadAsync(plain);
 for(const part of ['xl/workbook.xml','xl/worksheets/sheet1.xml','xl/sharedStrings.xml','xl/styles.xml']){
  const xml=await zip.file(part).async('string');
  zip.file(part,xml.replace(/<(\/?)([A-Za-z]\w*)(?=[\s>/])/g,'<$1x:$2').replace('xmlns="http://schemas.openxmlformats.org/spreadsheetml','xmlns:x="http://schemas.openxmlformats.org/spreadsheetml'));
 }
 const rels='xl/worksheets/_rels/sheet1.xml.rels';zip.file(rels,(await zip.file(rels).async('string')).replace('../tables/','/xl/tables/'));
 const prefixed=await zip.generateAsync({type:'nodebuffer'});
 await assert.rejects(new ExcelJS.Workbook().xlsx.load(prefixed),'The reader alone still cannot take it');
 const read=await tables.parseSpreadsheet(new File([prefixed],'songs.xlsx')),expected=await tables.parseSpreadsheet(new File([plain],'songs.xlsx'));
 assert.deepEqual([read.header,read.rows],[expected.header,expected.rows]);assert.deepEqual(read.rows,[['a & <b>.txt','1961'],['x:c.txt','1962']]);
 await assert.rejects(tables.parseSpreadsheet(new File(['not a workbook'],'songs.xlsx')),/This Excel workbook could not be read\. Open it in Excel/);

 // --- Details in Download Excel: numbers as numbers, and none longer than a cell holds ----------------------------------
 const done=(name,fields)=>({id:name,name,status:'done',score:'4',explanation:'Because.',prompt:'P',model:'gpt-6-luna',effort:'medium',fields:Object.entries(fields).map(([heading,value])=>({heading,value}))});
 const out=new ExcelJS.Workbook();await out.xlsx.load(await createResultsWorkbook([done('a.txt',{year:'1961',code:'0012',mixed:'12',notes:'long '.repeat(8000)}),done('b.txt',{year:'',code:'0013',mixed:'n/a',notes:'=1+1'})],{prompt:'P',model:'gpt-6-luna',effort:'medium'}));
 const results=out.getWorksheet('Results');
 assert.deepEqual([2,3,4].map(column=>results.getCell(2,column).value),[1961,'0012','12']);
 assert(String(results.getCell(2,5).value).length<=32767);assert.equal(results.getCell(3,5).type,ExcelJS.ValueType.String,'A detail is never a formula');

 // --- Long group names: broken between words, never cut off at the left -------------------------------------------------
 assert.deepEqual(figures.nameLines('F',136,13,3),['F']);
 assert.deepEqual(figures.nameLines('Address to organization / policy speech',136,13,3).join(' '),'Address to organization / policy speech');
 const long=figures.nameLines('A very long name that goes on and on for many words and never ends',136,13,3);assert.equal(long.length,3);assert(long[2].endsWith('…'));
 assert.equal(figures.nameLines('Donaudampfschifffahrtsgesellschaft',136,13,3).length,1);

 // --- Research figures of a number field: no two labels on top of each other --------------------------------------------
 const {summarizeField}=load('lib/research/summary.ts');
 const labels=(level,allowed,values)=>{
  const field={key:'x',label:'x',level,allowed,yesNo:false},items=values.map((value,i)=>({id:String(i),status:'ok',fewer:false,meta:{},value:()=>String(value)}));
  const svg=research.fieldFigure(summarizeField(field,items),{widthMm:85,description:'x'});
  return [...svg.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)"([^>]*)>([^<]*)<\/text>/g)].map(([,x,y,rest,text])=>({x:Number(x),y:Number(y),middle:/middle/.test(rest),text}));
 };
 const apart=(list,what)=>{
  // (An estimate below the real width of a figure in 9-point Arial, so that only labels truly on top of each other count.)
  const middle=list.filter(label=>label.middle&&/^[−-]?[\d.]+%?$/.test(label.text)).sort((a,b)=>a.y-b.y||a.x-b.x);assert(middle.length>2,what+': labels found');
  middle.forEach((label,i)=>{const before=middle[i-1];if(before&&before.y===label.y)assert(label.x-before.x>=(label.text.length+before.text.length)/2*4,`${what}: “${before.text}” and “${label.text}” overlap`);});
 };
 apart(labels('interval',[],[1901,1902,1903,1904,1905,1910,1915,1920,1925,1926]),'Uneven years');
 apart(labels('interval',[],Array.from({length:12},(_,i)=>12000+500*i)),'Large numbers');
 const scale=Array.from({length:21},(_,i)=>i-10);apart(labels('ordinal',scale.map(String),scale),'A scale from −10 to 10');
 assert.deepEqual(labels('ordinal',['1','2','3','4','5'],[1,2,3,4,5]).filter(label=>/^\d$/.test(label.text)).map(label=>label.text),['1','2','3','4','5'],'A short scale keeps every label');

 // --- Danish letters in file names --------------------------------------------------------------------------------------
 assert.equal(slugName('Skræk og humor'),'skraek-og-humor');assert.equal(slugName('Rød Grød Å'),'rod-grod-a');assert.equal(slugName('Café “Noir”'),'cafe-noir');
 assert.match(source('components/study-manager.tsx'),/name\.normalize\('NFC'\)\.replace\(\/\[\^\\p\{L\}\\p\{N\}_-\]\+\/gu,'_'\)/);

 // --- Deleting a run takes its failed attempts along --------------------------------------------------------------------
 const kept=runs.deleteRun([
  {id:'a',status:'pending',history:[{runNo:1,status:'error'},{runNo:2,status:'error'}]},
  {id:'b',status:'done',runNo:2,history:[{runNo:1,status:'error'}]},
  {id:'c',status:'done',runNo:2,earlier:[{runNo:1,status:'done'}]},
 ],[{number:1},{number:2}],1).docs;
 assert.deepEqual(kept[0].history,[{runNo:2,status:'error'}]);assert(!kept[1].history?.length);assert.equal(kept[1].runNo,2);assert(!kept[2].earlier?.length);

 // --- A year or group typed for the chart survives splitting and restoring ------------------------------------------------
 const text={id:'s',name:'long.txt',file:new File(['one two three four'],'long.txt'),status:'pending',chartYear:1901,chartGroup:null};
 const parts=(await chunkDocuments([text],2)).docs;assert.deepEqual(parts.map(part=>[part.chartYear,part.chartGroup]),[[1901,null],[1901,null]]);
 assert.deepEqual(chunks.restoreWholeDocuments(parts),[text]);
 const differing=chunks.restoreWholeDocuments([{...parts[0],chartYear:1902},parts[1]]);assert.equal(differing.length,1);assert(!('chartYear' in differing[0]));

 // --- Wording: the chart names the details link as the Workspace shows it ---------------------------------------------------
 const dialog=source('components/results-chart-dialog.tsx');
 assert(!dialog.includes('Add details from a spreadsheet'));assert.equal(dialog.split('the “details” link under your documents').length,3);
 assert(source('components/details-sheet.tsx').includes('Add details (optional)…'));
 console.log('audit dec22 ok');
})().catch(error=>{console.error(error);process.exit(1);});
