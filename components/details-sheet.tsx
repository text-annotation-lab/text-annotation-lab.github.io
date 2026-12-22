'use client';
// The standard Lab's details about the texts (year, speaker, campaign…), from a spreadsheet with one row per text.
// The Lab finds the column that names the texts and the worksheet that matches them; every other column with
// values becomes a detail (a metadata column, as in research mode). The results chart can compare groups and
// show years by them, and Download Excel lists them. A sheet with the texts' file names can be downloaded to
// fill in. The Workspace shows one quiet link (most students need no details); its window explains them.
import {useRef,useState} from 'react';
import {Button} from '@/components/ui/button';
import {Dialog,DialogContent,DialogDescription,DialogTitle} from '@/components/ui/dialog';
import {applySheet,columnIndex,guessKeyColumn,matchRows,removeColumn,resultsFileColumns,validColumnName,type CellRow,type Column,type Role,type Sheet} from '@/lib/research/columns';
import {SPREADSHEET_ACCEPT,parseSpreadsheet} from '@/lib/research/parse-table';
import {askThen} from '@/lib/ask';
import {textDetails} from '@/lib/text-details';

type Props={rows:CellRow[];columns:Column[];disabled?:boolean;onApply:(rows:CellRow[],columns:Column[],message:string)=>void};
const plural=(n:number,unit:string)=>`${n.toLocaleString('en-US')} ${unit}${n===1?'':'s'}`;
const list=(names:string[],limit=3)=>names.slice(0,limit).map(name=>`“${name}”`).join(', ')+(names.length>limit?`, and ${names.length-limit} more`:'');
const and=(names:string[])=>names.length<2?names.join(''):names.length===2?names.join(' and '):`${names.slice(0,-1).join(', ')}, and ${names[names.length-1]}`;
// A few names in full; a long list (a corpus's metadata workbook) as its first names and a count.
const some=(names:string[],limit=4)=>names.length<=limit+1?and(names):`${names.slice(0,limit).join(', ')}, and ${names.length-limit} more`;


// The worksheet whose rows name the most texts, and its column of names. A workbook with several worksheets
// (a corpus's metadata workbook) is read sheet by sheet.
async function bestSheet(file:File,rows:CellRow[]){
 const first=await parseSpreadsheet(file);
 const scored=(sheet:Sheet)=>{const key=guessKeyColumn(rows,sheet),match=matchRows(rows,sheet.rows.map(row=>row[key]||''));return {sheet,key,matched:match.rowOf.size,twice:match.ambiguous.map(row=>sheet.rows[row][key])};};
 let best=scored(first);
 for(const name of first.sheets||[]){
  if(name===first.sheetName)continue;
  const next=scored(await parseSpreadsheet(file,20,name));
  if(next.matched>best.matched)best=next;
 }
 return best;
}

export function TextDetails({rows,columns,disabled,onApply}:Props){
 const input=useRef<HTMLInputElement>(null),[busy,setBusy]=useState(false),[open,setOpen]=useState(false),[problem,setProblem]=useState('');
 // A problem with the chosen sheet is shown in the window, which stays open; a sheet that was added closes it.
 const fail=setProblem;
 const details=columns.filter(column=>column.role==='meta'),names=details.map(column=>column.name);
 const withDetails=rows.filter(row=>textDetails(row,columns).length).length;
 async function add(file:File|undefined){
  if(!file)return;
  setBusy(true);setProblem('');
  try{
   const {sheet,key,matched,twice}=await bestSheet(file,rows);
   if(!sheet.header.length||!sheet.rows.length)return fail('This spreadsheet has no rows below its first row. Put the column names in the first row and one text per row below it.');
   if(resultsFileColumns(sheet.header).length)return fail('This is a results workbook from the Lab. Add a spreadsheet of details about your texts instead, such as a year or speaker for each file.');
   if(!matched&&twice.length)return fail(`Nothing was added: each row of “${file.name}” fits two or more of your texts, because they have the same file name (${list(twice)}). Keep one version of each text, for example only the cleaned ones, and add the spreadsheet again.`);
   if(!matched)return fail(`No row of “${file.name}” names one of your texts. One column must hold the file names, such as 1961_Kennedy.txt (with or without .txt).`);
   // Every other column that holds a value becomes a detail; a column of human labels from research mode stays one.
   const roles:Role[]=sheet.header.map((header,i)=>{
    if(i===key||!validColumnName(header)||!sheet.rows.some(row=>row[i]?.trim()))return '';
    const at=columnIndex(columns,header);return at>=0&&columns[at].role==='label'?'':'meta';
   });
   const added=sheet.header.filter((_,i)=>roles[i]);
   const long=sheet.header.filter((header,i)=>i!==key&&!validColumnName(header)&&sheet.rows.some(row=>row[i]?.trim())).map(header=>header.slice(0,40).trimEnd()+'…');
   if(!added.length&&long.length)return fail(`Nothing was added: a column name can have at most 60 characters. Shorten ${list(long)} in “${file.name}” and add it again.`);
   if(!added.length)return fail(`“${file.name}” holds only the file names. Add columns with details, such as year or speaker, and fill them in.`);
   const result=applySheet(rows,columns,sheet,key,roles);
   if(result.conflicts.length)return fail(`Nothing was added: ${result.conflicts.length===1?'one text is':`${result.conflicts.length.toLocaleString('en-US')} texts are`} listed more than once with different details (${list(result.conflicts)}). Keep one row per text.`);
   setOpen(false);
   onApply(result.docs,result.columns,[
    `Details added: ${some(added)}, for ${result.matched.toLocaleString('en-US')} of ${plural(rows.length,'text')}.`,
    // A corpus's sheet lists every text of the corpus; a few rows that match nothing are more likely typos.
    result.unmatched.length?result.unmatched.length<=10?`${plural(result.unmatched.length,'row')} of the sheet ${result.unmatched.length===1?'names':'name'} no text here: ${list(result.unmatched,10)}.`:`${result.unmatched.length.toLocaleString('en-US')} other rows of the sheet name texts that are not here.`:'',
    result.ambiguous.length?`${plural(result.ambiguous.length,'row')} matched more than one text and ${result.ambiguous.length===1?'was':'were'} skipped: ${list(result.ambiguous)}.`:'',
    long.length?`Left out, because the column name is longer than 60 characters: ${list(long)}.`:'',
    result.changed?`${plural(result.changed,'earlier value')} replaced.`:'',
   ].filter(Boolean).join(' '));
  }catch(error){fail(error instanceof Error?error.message:'This spreadsheet could not be read.');}
  finally{setBusy(false);}
 }
 function remove(){
  askThen(`Remove the details (${some(names)}) from every text? Your texts and results stay. You can add the spreadsheet again.`,()=>{
   let next={docs:rows,columns};for(const name of names)next=removeColumn(next.docs,next.columns,name);
   onApply(next.docs,next.columns,'Details removed.');
  },{title:'Remove details?',yes:'Remove details',danger:true});
 }
 // A workbook with one row per text (a chunked text once, under its document's name) and the details it has, or
 // empty year and group columns, to fill in and add again.
 async function template(){
  setBusy(true);
  try{
   const ExcelJS=(await import('exceljs')).default,workbook=new ExcelJS.Workbook(),sheet=workbook.addWorksheet('Details');
   const heads=names.length?names:['year','group'];
   sheet.columns=[{header:'file',key:'file',width:42},...heads.map((name,i)=>({header:name,key:'c'+i,width:Math.min(40,Math.max(14,name.length+4))}))];
   const seen=new Set<string>();
   for(const row of rows){
    const name=String(row.sourceName||row.name);if(seen.has(name))continue;seen.add(name);
    sheet.addRow({file:name,...Object.fromEntries(heads.map((head,i)=>[`c${i}`,names.length?row.cells?.[columnIndex(columns,head)]??'':'']))});
   }
   sheet.getRow(1).font={bold:true};sheet.views=[{state:'frozen',ySplit:1}];
   const buffer=await workbook.xlsx.writeBuffer(),url=URL.createObjectURL(new Blob([buffer],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
   const a=document.createElement('a');a.href=url;a.download='text-details.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }catch{fail('Could not prepare the spreadsheet. Please try again.');}
  finally{setBusy(false);}
 }
 const choose=<input ref={input} type="file" hidden accept={SPREADSHEET_ACCEPT} aria-label="Choose a spreadsheet of details" onChange={event=>{const file=event.target.files?.[0];event.target.value='';void add(file);}}/>;
 const show=()=>{setProblem('');setOpen(true);};
 return <div className="text-details">
  {names.length?<p className="hint text-details-line">Details: {some(names)} ({withDetails.toLocaleString('en-US')} of {plural(rows.length,'text')}) · <button type="button" className="textbutton" disabled={disabled} onClick={show}>Change</button> · <button type="button" className="textbutton" disabled={disabled} onClick={remove}>Remove</button></p>
   :<button type="button" className="textbutton" disabled={disabled||!rows.length} onClick={show}>Add details (optional)…</button>}
  {open&&<Dialog open onOpenChange={next=>{if(!next&&!busy)setOpen(false);}}>
   <DialogContent className="research-dialog text-details-dialog">
    <DialogTitle>Add details about your texts</DialogTitle>
    <DialogDescription>Details are facts about each text, such as its year, speaker, or newspaper. With them, Chart results can compare groups (such as campaign and office speeches) and show change over time, and Download Excel lists them beside the results. The model never sees them.</DialogDescription>
    <p>Use an Excel or CSV file with one row per text: one column with the file names (with or without .txt), and one column per detail, with its name in the first row. The Lab finds the column of file names itself.</p>
    <p>No such file yet? Download one with your texts already listed, fill it in, and add it here.</p>
    {choose}
    {problem&&<p className="message" role="alert">{problem}</p>}
    <div className="research-dialog-actions"><Button type="button" disabled={disabled||busy} onClick={()=>input.current?.click()}>{busy?'Reading…':'Choose spreadsheet…'}</Button><Button type="button" variant="outline" disabled={disabled||busy} onClick={()=>void template()}>Download a sheet with your file names</Button></div>
   </DialogContent>
  </Dialog>}
 </div>;
}
