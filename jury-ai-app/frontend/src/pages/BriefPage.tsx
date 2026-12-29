import React, {useState} from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useWorkspace, BriefItem } from '../contexts/Workspace';
import { levelLabel } from '../services/contractReviewService';

function question(item:BriefItem) {
  const topic=item.clause.topic === 'Unclassified' ? 'this provision' : item.clause.topic.toLowerCase();
  return 'What obligations and exceptions in '+topic+' should I clarify before signing?';
}

export default function BriefPage() {
  const {items,setItems,clear,setDraft,setCurrentChatId,draft} = useWorkspace();
  const [includeText,setIncludeText] = useState(false);
  const navigate=useNavigate();
  const update=(index:number, change:Partial<BriefItem>) =>
    setItems(prev=>prev.map((item,i)=>index===i?{...item,...change}:item));
  function download() {
    const content=['Jury AI | Consultation brief','Verify each point against the original agreement.',
      ...items.map(({clause,checked,note},i)=>[
        '',(checked?'[Discussed] ':'[Open] ')+'Section '+clause.reference+' - '+clause.topic,
        'Review priority - '+levelLabel(clause.final_risk_level),
        ...clause.indian_risks, note.trim() || question(items[i]),
        includeText ? clause.clause_text : ''
      ].join('\n'))].join('\n');
    const url=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}));
    const a=document.createElement('a');
    a.href=url; a.download='Jury-AI-consultation-brief.txt'; a.click();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  return <main className="site-width j-page brief">
    <div className="j-heading"><div className="j-kicker">Consultation prep</div><h1>My brief</h1>
      <p>Collect the clauses you want to discuss. This workspace clears on refresh or sign-out.</p></div>
    <div className="brief-grid">
      <section>
        {!items.length && <div className="j-panel brief-empty"><i className="fas fa-bookmark"/>
          <h2>Start with a clause</h2>
          <p>Open a review and choose “Add to brief” under Findings or All clauses.</p>
          <Link className="j-button" to="/contract-review">Open contract review <i className="fas fa-arrow-right"/></Link>
        </div>}
        {items.map((item,i)=><article className="j-panel brief-item" key={i}>
          <div className="j-between"><div className="j-kicker">Section {item.clause.reference} · {levelLabel(item.clause.final_risk_level)}</div>
            <button className="j-link" onClick={()=>setItems(items.filter((_,x)=>i!==x))}>Remove</button></div>
          <h2>{item.clause.topic==='Unclassified'?'Clause for discussion':item.clause.topic}</h2>
          <details><summary>Show original wording</summary><p>{item.clause.clause_text}</p></details>
          {item.clause.indian_risks.map((n,x)=><p key={x}>{n}</p>)}
          <label htmlFor={'question-'+i}>Your question or note</label>
          <textarea id={'question-'+i} className="form-control" rows={3} placeholder={question(item)}
            value={item.note} onChange={e=>update(i,{note:e.target.value})}/>
          <div className="j-between"><label><input type="checkbox" checked={item.checked}
            onChange={e=>update(i,{checked:e.target.checked})}/> Discussed</label>
            <button className="j-link" onClick={()=>{
              if (draft && !window.confirm('Replace the unsent AI chat draft?')) return;
              setCurrentChatId(null);
              setDraft((item.note.trim()||question(item))+'\n\nSection '+item.clause.reference+'\n'+item.clause.clause_text);
              navigate('/chat');
            }}>Draft in AI chat <i className="fas fa-arrow-right"/></button></div>
        </article>)}
      </section>
      <aside className="j-panel">
        <div className="j-kicker">Meeting checklist</div>
        <h2>{items.filter(i=>!i.checked).length} open questions</h2>
        <p>Download a text brief with findings and notes. Review it for sensitive details before sharing.</p>
        <label><input type="checkbox" checked={includeText} onChange={e=>setIncludeText(e.target.checked)}/> Include full clause text</label>
        <button className="j-button" disabled={!items.length} onClick={download}><i className="fas fa-download"/> Download brief</button>
        <Link className="j-button light" to="/lawyers">Find a lawyer</Link>
        <button className="j-link" onClick={()=>{if(window.confirm('Clear your review, comparison, chat history, draft and all brief notes?')) clear();}}>Clear workspace</button>
      </aside>
    </div>
  </main>;
}
