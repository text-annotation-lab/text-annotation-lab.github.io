"use client";
import {useEffect,useRef,useState} from 'react';
import {cachedSourcePreview} from '@/lib/source-preview';
import {HighlightedSource,useEvidence} from '@/components/quote-evidence';
export function SourceTextPreview({file,chunk=false}:{file:File;chunk?:boolean}){
 const [opened,setOpened]=useState(false),[result,setResult]=useState<{text:string;truncated:boolean}|null>(null),[error,setError]=useState('');
 const evidence=useEvidence(),box=useRef<HTMLDetailsElement>(null),reveal=evidence?.reveal||0;
 useEffect(()=>{if(!opened)return;setResult(null);setError('');let active=true;cachedSourcePreview(file).then(value=>{if(active)setResult(value);}).catch(e=>{if(active)setError(e instanceof Error?e.message:'Could not preview this file. Open the original document to check the source.');});return()=>{active=false;};},[opened,file]);
 // "Show in source text" opens the preview and brings the first highlighted passage into view.
 useEffect(()=>{if(!reveal)return;if(box.current)box.current.open=true;setOpened(true);},[reveal]);
 useEffect(()=>{if(!reveal||!result)return;const mark=box.current?.querySelector('pre mark.evidence');if(mark instanceof HTMLElement)mark.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});},[reveal,result]);
 return <details ref={box} className="chunk-preview source-preview" onToggle={event=>{if(event.currentTarget.open)setOpened(true);}}><summary>{chunk?'View source text (this chunk)':'View source text'}</summary><p className="hint">{chunk?'This is the text of the selected chunk.':'Extracted from your uploaded document in this browser.'} {/\.pdf$/i.test(file.name)?'PDF layout, images, and tables may not be represented here. ':''}Opening this preview makes no API call.</p>{error?<p role="status">{error}</p>:result?<><pre tabIndex={0} aria-label="Source text">{result.text?<HighlightedSource text={result.text} ranges={evidence?.ranges||[]}/>:'This file contains no readable text.'}</pre>{result.truncated&&<p className="hint">Showing the first 200,000 characters. Open the original file to check the rest; the annotation input is unchanged.</p>}</>:<p role="status">Reading source text…</p>}</details>;
}
