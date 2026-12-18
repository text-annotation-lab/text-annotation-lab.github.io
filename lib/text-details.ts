// The standard Lab's details about each text (year, speaker, newspaper…): the metadata columns of a spreadsheet
// added under the documents (components/details-sheet.tsx). Human labels (research mode) are not details.
import type {Column} from './research/columns';

// The details a text has: the metadata columns that hold a value for it.
export function textDetails(row:{cells?:string[]},columns:Column[]){
 return columns.flatMap((column,i)=>{const value=column.role==='meta'?row.cells?.[i]?.trim():'';return value?[{heading:column.name,value}]:[];});
}
// Every detail column, in its order, also where the text has no value: the fields the results chart and the Excel
// workbook read.
export function detailFields(row:{cells?:string[]},columns:Column[]){
 return columns.flatMap((column,i)=>column.role==='meta'?[{heading:column.name,value:row.cells?.[i]??''}]:[]);
}
