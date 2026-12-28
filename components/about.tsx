import {TabsContent} from '@/components/ui/tabs';
import {ResearchChanges} from '@/components/research-mode';
import {SettingsExplained} from '@/components/setting-info';
import {useRef,useState} from 'react';
import {Check,Copy} from 'lucide-react';

const CITATION='Kjeldgaard-Christiansen, Jens. 2026. Text Annotation Lab. https://asca.au.dk/annotation-lab.';

// Copies the citation as plain text. If the browser refuses, the citation is selected so it can be copied by hand.
function CopyCitation({target}:{target:React.RefObject<HTMLParagraphElement|null>}){
 const [copied,setCopied]=useState(false);
 const copy=async()=>{
  try{await navigator.clipboard.writeText(CITATION);setCopied(true);window.setTimeout(()=>setCopied(false),2000);}
  catch{const node=target.current;const selection=window.getSelection();if(node&&selection){const range=document.createRange();range.selectNodeContents(node);selection.removeAllRanges();selection.addRange(range);}}
 };
 return <button type="button" className="copy-citation" onClick={copy}>{copied?<Check size={15} aria-hidden="true"/>:<Copy size={15} aria-hidden="true"/>}<span aria-live="polite">{copied?'Copied':'Copy'}</span></button>;
}

declare const __BUILD_DATE__:string|undefined;
// Set when the site is built (vite.config.ts); absent in tests.
const lastUpdated=typeof __BUILD_DATE__==='string'?new Date(__BUILD_DATE__+'T12:00:00Z').toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'}):'';

export function About({research}:{research?:boolean}){
 const citation=useRef<HTMLParagraphElement>(null);
 return <TabsContent value="about" className="reading-panel panel reading-narrow">
  <h2 id="about" tabIndex={-1}>About Text Annotation Lab</h2>
  <p>Text Annotation Lab is a teaching and research resource for AI-assisted text annotation and content analysis. {research?'Research mode shows the annotation workspace and its research tools; the teaching material is in the standard Lab.':'It brings together an annotation workspace, example corpora, teaching guidance, and methodological resources.'}</p>
  <p>The project is based in the Department of English at Aarhus University and is associated with the American Studies Center Aarhus (ASCA). It was developed for teaching and research in the department, with examples grounded in English and American Studies. Students, teachers, and researchers elsewhere are welcome to use it wherever they find it useful.</p>
  <p>The site is free to use. To run annotations, enter an API key {research?'from your own provider account':'from your instructor or your own provider account'}. Charges and usage limits apply to the account behind that key.</p>
   <p>For questions or feedback, contact <a href="mailto:jkc@cc.au.dk">Jens Kjeldgaard-Christiansen</a>.</p>
  <article>
   <h3>People</h3>
   <p><strong><a href="https://pure.au.dk/portal/en/persons/jkc@cc.au.dk/" target="_blank" rel="noreferrer">Jens Kjeldgaard-Christiansen</a></strong><br/>Creator and developer · Department of English, Aarhus University</p>
   <p>Jens teaches English and American Studies at Aarhus University. His research connects cultural studies and psychology, examining popular media, moral and emotional responses, and political communication.</p>
   <p><strong><a href="https://edgardubourg.fr/" target="_blank" rel="noreferrer">Edgar Dubourg</a></strong><br/>Methodological advisor · Paris School of AI, PSL</p>
   <p>Edgar is an AI Research Fellow at the Paris School of AI, PSL, whose research combines cognitive science with AI-based methods to study fiction and culture.</p>
  </article>
  <article>
   <h3>How to cite Text Annotation Lab</h3>
   <p>If you use Text Annotation Lab in research or describe it in a publication, the suggested Chicago author-date citation is:</p>
   <div className="about-citation-row"><p className="about-citation" ref={citation}>Kjeldgaard-Christiansen, Jens. 2026. <em>Text Annotation Lab</em>. <a href="https://asca.au.dk/annotation-lab" target="_blank" rel="noreferrer">https://asca.au.dk/annotation-lab</a>.</p><CopyCitation target={citation}/></div>
   <p className="reading-meta">Because the site evolves, include your access date where appropriate. Citation is appreciated and is not a condition of use.</p>
   {lastUpdated&&<p className="reading-meta">Site last updated {lastUpdated}.</p>}
  </article>
  {research&&<details className="about-research"><summary><h3>What research mode adds</h3></summary><ResearchChanges/></details>}
  {research&&<SettingsExplained/>}
 </TabsContent>;
}
