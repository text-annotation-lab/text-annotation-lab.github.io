"use client";
import {useEffect} from 'react';
import {ArrowDown} from 'lucide-react';
// download: size of the zip in public/teaching, in decimal megabytes (tests/design-dec22.cjs checks it).
export const collections=[
 {id:'inaugural',title:'Presidential inaugural addresses',size:'60 speeches',period:'1789–2025',question:'How does the language of national identity change over time?',download:'0.4 MB',thumb:'55% 50%'},
 {id:'debates',title:'Presidential debates',size:'37 debates · 290-turn sample',period:'1960–2024',question:'When do candidates answer a question, and when do they evade it?',download:'6.2 MB',thumb:'78% 45%'},
 {id:'obituaries',title:'Paired obituaries',size:'200 obituaries',period:'1880–1959',question:'How are women’s and men’s achievements remembered differently?',download:'0.4 MB',thumb:'8% 20%'},
 {id:'scouts',title:'Boy Scouts & Camp Fire Girls',size:'120 chapters',period:'1912–1919',question:'Who solves problems and takes risks in fiction for young readers?',download:'0.8 MB',thumb:'80% 40%'},
 {id:'wpa',title:'WPA slave narratives',size:'100 interviews',period:'1936–1938',question:'How do formerly enslaved people recall work, family, and freedom?',download:'0.4 MB',thumb:'22% 45%'},
 {id:'campaign',title:'Obama & Trump campaign speeches',size:'117 speeches',period:'2008 & 2016',question:'How do the two campaigns portray America and their opponents?',download:'0.8 MB',thumb:'22% 35%'},
 {id:'westerns',title:'Dime-novel westerns',size:'24 novels',period:'1870–1875',question:'How do popular westerns portray Native characters?',download:'1.6 MB',thumb:'42% 50%'},
 {id:'billboard',title:'Billboard hit-song lyrics',size:'4,547 song-year records',period:'1960–2016',question:'How do themes of love, status, and conflict change in charting hits?',download:'7.6 MB',thumb:'50% 55%'},
];
function revealCorpus(){
 const target=document.getElementById(window.location.hash.slice(1));
 const details=target?.closest<HTMLDetailsElement>('details[data-corpus]');
 if(details){details.open=true;target?.focus({preventScroll:true});target?.scrollIntoView({block:'start'});}
}
const byId=(id:string)=>collections.find(c=>c.id===id);
// The small picture and the size line on each collection's notes row.
export function CorpusThumb({id}:{id:string}){const c=byId(id);return <img className="corpus-thumb" src={`/teaching/pictures/${id}.jpg`} alt="" width={56} height={56} loading="lazy" decoding="async" style={c?{objectPosition:c.thumb}:undefined}/>;}
export function CorpusRowLine({id}:{id:string}){const c=byId(id);return <span>{c?`${c.size} · ${c.period} · ${c.download} download`:'Notes & download'}</span>;}
export function CorpusChooser(){
 useEffect(()=>{const frame=requestAnimationFrame(revealCorpus);window.addEventListener('hashchange',revealCorpus);return()=>{cancelAnimationFrame(frame);window.removeEventListener('hashchange',revealCorpus);};},[]);
 return <nav className="corpus-chooser" aria-label="Choose a corpus"><div className="corpus-chooser-heading"><h3>Find a question that interests you</h3><p>Choose a collection to see its files, sources, and study notes.</p></div><ul>{collections.map(({id,title,size,period,question})=><li key={id}><a href={'#corpus-'+id} className="corpus-card" onClick={()=>{if(window.location.hash==='#corpus-'+id)revealCorpus();}}><img className="corpus-card-picture" src={`/teaching/pictures/${id}.jpg`} alt="" width={800} height={320} loading="lazy" decoding="async"/><strong>{title}</strong><span className="corpus-card-size">{size} · {period}</span><span className="corpus-card-question">{question}</span><span className="corpus-card-link">Explore collection <ArrowDown size={15} aria-hidden="true"/></span></a></li>)}</ul></nav>;
}
