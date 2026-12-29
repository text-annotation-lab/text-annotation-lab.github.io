"use client";
import {createContext,useContext,useEffect,useMemo,useState,type ReactNode} from 'react';
import {cachedSourcePreview} from '@/lib/source-preview';
import {checkQuotes,compact,evidenceSummary,quotedPassages,type CheckedPassage,type Range} from '@/lib/quote-evidence';

type Evidence={check:(text:string)=>CheckedPassage[];ranges:Range[];summary:ReturnType<typeof evidenceSummary>;reveal:number;show:()=>void};
const EvidenceContext=createContext<Evidence|null>(null);

/** Checks the quoted passages of the selected text's explanation and answers against its source file. */
export function EvidenceProvider({file,texts,children}:{file:File;texts:string[];children:ReactNode}){
 const quoting=texts.some(text=>quotedPassages(text).length>0);
 const [source,setSource]=useState<{text:string;truncated:boolean}|null>(null),[reveal,setReveal]=useState(0);
 useEffect(()=>{if(!quoting)return;let active=true;cachedSourcePreview(file).then(value=>{if(active)setSource(value);}).catch(()=>{});return()=>{active=false;};},[file,quoting]);
 const key=texts.join('\u0000'),compacted=useMemo(()=>source?.text.trim()?compact(source.text):null,[source]);
 const value=useMemo<Evidence|null>(()=>{
  if(!source||!compacted)return null;
  const checked=new Map<string,CheckedPassage[]>();
  for(const text of key.split('\u0000'))if(!checked.has(text))checked.set(text,checkQuotes(text,compacted));
  const passages=[...checked.values()].flat(),ranges=passages.flatMap(p=>p.ranges||[]).sort((a,b)=>a[0]-b[0]);
  return {check:text=>checked.get(text)??checkQuotes(text,compacted),ranges,summary:evidenceSummary(passages,{truncated:source.truncated,pdf:/\.pdf$/i.test(file.name)}),reveal,show:()=>setReveal(n=>n+1)};
 },[source,compacted,key,file,reveal]);
 return <EvidenceContext.Provider value={value}>{children}</EvidenceContext.Provider>;
}

export function useEvidence(){return useContext(EvidenceContext);}

/** A text with each quoted passage marked: highlighted when it is in the source, underlined when it is not. */
export function QuotedText({children:text}:{children:string}){
 const passages=useEvidence()?.check(text);
 if(!passages?.length)return <>{text}</>;
 const parts:ReactNode[]=[];let at=0;
 passages.forEach((p,i)=>{
  parts.push(text.slice(at,p.start));
  parts.push(p.ranges?<mark key={i} className="evidence">{text.slice(p.start,p.end)}</mark>:<span key={i} className="quote-missing">{text.slice(p.start,p.end)}<span className="sr-only"> (not found in the source text)</span></span>);
  at=p.end;
 });
 parts.push(text.slice(at));
 return <>{parts}</>;
}

/** One line under the explanation: whether the quoted passages are in the source, with a way to see them there. */
export function EvidenceNote(){
 const evidence=useEvidence();
 if(!evidence?.summary.text)return null;
 const {summary,show}=evidence;
 return <p className={'evidence-note'+(summary.missing?' missing':'')} role="status"><span className="evidence-key" aria-hidden="true"/><span>{summary.text}{summary.found>0&&<> <button type="button" className="textbutton" onClick={show}>Show in source text</button></>}</span></p>;
}

/** The source text with the found passages highlighted. */
export function HighlightedSource({text,ranges}:{text:string;ranges:Range[]}){
 if(!ranges.length)return <>{text}</>;
 const parts:ReactNode[]=[];let at=0;
 ranges.forEach(([start,end],i)=>{if(start<at)return;parts.push(text.slice(at,start));parts.push(<mark key={i} className="evidence">{text.slice(start,end)}</mark>);at=end;});
 parts.push(text.slice(at));
 return <>{parts}</>;
}
