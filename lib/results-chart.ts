// Small helpers shared by the chart model and the Excel export.

export function validChartYear(value:unknown):value is number {
 return typeof value==='number' && Number.isInteger(value) && value>=1000 && value<=9999;
}

export function suggestedYear(filename:string):string {
 // Match complete tokens, including years separated by underscores, but never digits inside IDs.
 const stem=filename.replace(/\.[a-z][a-z0-9]{0,9}$/i,'');
 // Abbreviated spans such as 1861–65 are ambiguous. A complete ISO date still supplies one year.
 if(/(?:^|[^\p{L}\p{N}])[1-9]\d{3}\s*[-–—]\s*\d{2}(?![\p{L}\p{N}]|-\d{2}(?:$|[^\p{L}\p{N}]))/u.test(stem))return '';
 const tokens=stem.match(/[\p{L}\p{N}]+/gu) || [];
 const years=tokens.filter(token=>/^[1-9]\d{3}$/.test(token));
 // A number beyond next year is a record number (Billboard’s 4501_Artist_Title), never a year.
 return years.length===1 && Number(years[0])<=new Date().getFullYear()+1 ? years[0] : '';
}
// Whether a set's filenames may give years. When two or more hold a single four-digit number beyond next year, the
// names carry record numbers, and those that happen to look like years (1959 in 1081–4501) are not years either.
export function namesGiveYears(filenames:string[]):boolean{
 const latest=new Date().getFullYear()+1;let beyond=0;
 for(const name of new Set(filenames)){
  const numbers=(name.replace(/\.[a-z][a-z0-9]{0,9}$/i,'').match(/[\p{L}\p{N}]+/gu)||[]).filter(token=>/^[1-9]\d{3}$/.test(token));
  if(numbers.length===1&&Number(numbers[0])>latest&&++beyond>1)return false;
 }
 return true;
}

export function chartNumber(value:string):number|null{
 // Do not turn ranges, dates, commas, percentages, or prose into scores.
 if(!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(value))return null;
 const number=Number(value);return Number.isFinite(number)?number:null;
}
