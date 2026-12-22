'use client';
import {useState,type ComponentType} from 'react';
import {ChartNoAxesCombined} from 'lucide-react';
import {Button} from '@/components/ui/button';
import type {ChartSourceRow} from '@/lib/chart-model';

// scope: which study the chart belongs to (its name), so a scale set for a field in one study is not used in another.
// lead: draw the button as the page's main action (the standard Lab once every text is done).
export type ResultsChartProps={lead?:boolean;rows:ChartSourceRow[];scope?:string;onInspect:(id:string)=>void;subjectLabel?:string;onSaveYears?:(years:Map<string,number|null>)=>void;onSaveGroups?:(groups:Map<string,string|null>)=>void};
export type ResultsChartDialogProps=ResultsChartProps&{open:boolean;onOpenChange:(open:boolean)=>void};
export function ResultsChart(props:ResultsChartProps){
 const [Chart,setChart]=useState<ComponentType<ResultsChartDialogProps>|null>(null),[open,setOpen]=useState(false),[loading,setLoading]=useState(false),[error,setError]=useState('');
 if(!props.rows.some(row=>row.status==='done'))return null;
 async function show(){
  setError('');if(Chart){setOpen(true);return;}setLoading(true);
  try{const module=await import('./results-chart-dialog');setChart(()=>module.default);setOpen(true);}catch{setError('Could not open the chart. Please try again.');}finally{setLoading(false);}
 }
 return <><Button variant={props.lead?'default':'outline'} disabled={loading} onClick={show}><ChartNoAxesCombined size={16} aria-hidden="true"/>{loading?'Opening chart…':'Chart results'}</Button>{error&&<span role="status" className="hint">{error}</span>}{Chart&&<Chart {...props} open={open} onOpenChange={setOpen}/>}</>;
}
