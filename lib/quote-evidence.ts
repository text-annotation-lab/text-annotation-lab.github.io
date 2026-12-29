// Checks the passages a model quotes in its explanation against the source text it annotated.
// A passage counts as found when its letters and digits appear in the source in the same order, so
// curly and straight quotes, punctuation, letter case, line breaks, and words split by a hyphen at a
// line end do not hide a match. An ellipsis or a bracketed insertion splits a passage into parts that
// must appear in order. Short quotations (under four words) are left alone: they are usually terms or
// scare quotes, not evidence.

export type Range=[number,number];
export type QuotedPassage={start:number;end:number;quote:string};
export type CheckedPassage=QuotedPassage&{ranges:Range[]|null};

const MIN_WORDS=4,MIN_CHARS=15,MIN_PART=4;
const ALNUM=/[\p{L}\p{N}]/u;

/** Letters and digits only, lowercased and without accents, with the index in the original of each kept character. */
export function compact(text:string){
 const chars:string[]=[],map:number[]=[];
 for(let i=0;i<text.length;i++){
  const base=text[i].normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase();
  for(const c of base)if(ALNUM.test(c)){chars.push(c);map.push(i);}
 }
 return {text:chars.join(''),map};
}

// English “…” and straight "…", and the Danish and other European styles: „…“ or „…”, »…«, «…», and ”…” (the same
// mark at both ends, which opens only at the start of a word, so a closing mark is never read as an opening one).
const QUOTED=/“([^“”]+)”|"([^"]+)"|„([^„“”]+)[“”]|»([^«»]+)«|«([^«»]+)»|(?<![^\s([/—–-])”(?=\S)([^“”]*[^\s“”])”/g;

/** Passages of four words or more between double quotation marks. */
export function quotedPassages(text:string):QuotedPassage[]{
 const found:QuotedPassage[]=[];
 for(const m of text.matchAll(QUOTED)){
  const inside=m.slice(1).find(part=>part!==undefined)!,quote=inside.trim(),start=m.index!+1;
  if(quote.split(/\s+/).filter(word=>ALNUM.test(word)).length<MIN_WORDS||compact(quote).text.length<MIN_CHARS)continue;
  found.push({start,end:start+inside.length,quote});
 }
 return found;
}

/** Where a quoted passage sits in the source: one range per part, or null when any part is missing. */
export function findPassage(source:ReturnType<typeof compact>,quote:string):Range[]|null{
 const parts=quote.split(/\.\s?\.\s?\.|…|\[[^\]]*\]/).map(part=>compact(part).text).filter(part=>part.length>=MIN_PART);
 if(!parts.length)return null;
 const ranges:Range[]=[];let from=0;
 for(const part of parts){
  const at=source.text.indexOf(part,from);
  if(at<0)return null;
  ranges.push([source.map[at],source.map[at+part.length-1]+1]);from=at+part.length;
 }
 return ranges;
}

/** Each quoted passage of a text, with where it was found in the source (null when it was not). */
export function checkQuotes(text:string,source:ReturnType<typeof compact>):CheckedPassage[]{
 return quotedPassages(text).map(passage=>({...passage,ranges:findPassage(source,passage.quote)}));
}

/** The note under the explanation, or '' when nothing was quoted. */
export function evidenceSummary(passages:CheckedPassage[],options:{truncated?:boolean;pdf?:boolean}={}){
 const total=passages.length,missing=passages.filter(p=>!p.ranges).length;
 if(!total)return {text:'',missing:0,found:0};
 let text:string;
 if(!missing)text=total===1?'The quoted passage appears in the source text.':`All ${total} quoted passages appear in the source text.`;
 else if(total===1)text='This quoted passage was not found in the source text. Check it before you rely on it.';
 else if(missing===total)text=`None of the ${total} quoted passages were found in the source text. Check them before you rely on them.`;
 else text=`${missing} of ${total} quoted passages ${missing===1?'was':'were'} not found in the source text. Check ${missing===1?'it':'them'} before you rely on ${missing===1?'it':'them'}.`;
 if(missing&&options.truncated)text+=' Only the first 200,000 characters were searched.';
 if(missing&&options.pdf)text+=' In a PDF, the extracted text can differ from the page, so check the original too.';
 return {text,missing,found:total-missing};
}
