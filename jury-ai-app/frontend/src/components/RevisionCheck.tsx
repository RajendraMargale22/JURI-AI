import React from 'react';
import { ContractAnalyzeResponse, levelLabel } from '../services/contractReviewService';
import { useWorkspace } from '../contexts/Workspace';

// Highlight the range between the common prefix and suffix in linear time.
function Changes({text,other}:{text:string;other?:string}) {
  if (!other || text===other) return <>{text}</>;
  const tokens=text.split(/(\s+)/), compared=other.split(/(\s+)/);
  const n=Math.min(tokens.length,compared.length);
  let left=0, right=0;
  while (left<n && tokens[left]===compared[left]) left++;
  while (right<n-left && tokens[tokens.length-right-1]===compared[compared.length-right-1]) right++;
  const end=tokens.length-right;
  return <>{tokens.slice(0,left).join('')}<mark>{tokens.slice(left,end).join('')}</mark>{tokens.slice(end).join('')}</>;
}

export default function RevisionCheck({report}:{report:ContractAnalyzeResponse}) {
  const {baseline,setBaseline}=useWorkspace();
  if (!baseline) return <div className="revision-start">
    <button className="cr-link" onClick={()=>setBaseline(report)}><i className="fas fa-code-compare"/> Set as comparison draft</button>
    <span>Compare with the next review in this tab.</span>
  </div>;
  const before=new Map(baseline.clause_results.map(c=>[c.reference,c]));
  const after=new Map(report.clause_results.map(c=>[c.reference,c]));
  const changed=Array.from(new Set(Array.from(before.keys()).concat(Array.from(after.keys())))).filter(key=>{
    const a=before.get(key), b=after.get(key);
    return a?.clause_text!==b?.clause_text || a?.final_risk_level!==b?.final_risk_level ||
      a?.indian_risks.join('\n')!==b?.indian_risks.join('\n');
  });
  return <section className="revision">
    <div className="j-between"><b>Draft comparison</b>
      <button className="cr-link" onClick={()=>setBaseline(undefined)}>End comparison</button></div>
    {baseline===report ? <p>First draft held. Replace the text or file above and analyze again.</p> :
      <><h3>Score {baseline.risk_score} → {report.risk_score} · {changed.length} changed section{changed.length===1?'':'s'}</h3>
        <p>Matched by section number. Check renumbered or moved sections manually.</p>
        {changed.map(key=>{
          const a=before.get(key), b=after.get(key);
          return <details key={key}><summary>§ {key} · {!a ? 'Added' : !b ? 'Removed' : levelLabel(a.final_risk_level)+' → '+levelLabel(b.final_risk_level)}</summary>
            <div className="revision-pair">{[a,b].map((row,i)=><div key={i}>
              <strong>{i?'Current draft':'First draft'}</strong>
              <div className="cr-text">{row ? <Changes text={row.clause_text} other={(i?a:b)?.clause_text}/> : 'Section absent'}</div>
              {row?.indian_risks.map((note,j)=><p key={j}>{note}</p>)}
            </div>)}</div>
          </details>;
        })}</>}
  </section>;
}
