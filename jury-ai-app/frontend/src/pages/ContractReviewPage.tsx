import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useWorkspace } from '../contexts/Workspace';
import RevisionCheck from '../components/RevisionCheck';
import { FontAwesomeIcon as Icon } from '@fortawesome/react-fontawesome';
import { faArrowRight, faArrowUpFromBracket, faCheck, faCircleInfo, faFileLines,
  faLayerGroup, faListCheck, faMagnifyingGlass, faXmark } from '@fortawesome/free-solid-svg-icons';
import { apiBaseUrl } from '../services/api';
import { contractReviewService, ContractAnalyzeResponse, ClauseLevel, levelLabel } from '../services/contractReviewService';
import './ContractReview.css';

const tabs = ['Overview', 'Findings', 'By topic', 'All clauses'] as const;
const levels: ClauseLevel[] = ['high', 'medium', 'needs_review', 'low'];
const example = `1. The subscription renews automatically.
2. Cancellation notice is due 90 days before renewal.
3. Fee increases are announced 30 days before renewal.
4. The only cancellation portal opens 20 days before renewal.`;

function ReviewReport({ report }: {report: ContractAnalyzeResponse}) {
  const {includes, add}=useWorkspace();
  const [tab, select] = useState<typeof tabs[number]>('Overview');
  const [filter, setFilter] = useState('');
  const [query, search] = useState('');
  const [reference, focus] = useState('');
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
    title.current?.closest('.cr-report')?.scrollIntoView({ block: 'start' });
  }, []);
  useEffect(() => {
    if (reference) document.getElementById('cr-' + reference)?.focus();
  }, [reference, tab]);
  const rows = report.clause_results;
  const pending = report.needs_review_clauses ?? 0;
  const counts = [report.high_risk_clauses, report.medium_risk_clauses, pending, report.low_risk_clauses];
  const visible = rows.filter(r => (!filter || r.final_risk_level === filter) &&
    (r.topic + ' ' + r.clause_text).toLowerCase().includes(query.toLowerCase()));
  const flagged = rows.filter(r => r.final_risk_level === 'high' || r.final_risk_level === 'medium');
  const topics = Array.from(new Set(rows.map(r => r.topic)));
  function jump(ref: string) {
    search(''); setFilter(''); select('All clauses'); focus(ref);
  }
  return <section className="cr-report cr-card">
    <div className="cr-overview">
      <div className={'cr-meter ' + report.risk_level}><b>{report.risk_score}</b> / 100</div>
      <div><div className="cr-eyebrow">Screening score</div>
        <h2 ref={title} tabIndex={-1}>{pending && !report.risky_clauses ? 'Needs review' : report.risk_level + ' priority'}</h2>
        <span>{report.risky_clauses} of {rows.length} sections flagged</span></div>
      <div className="cr-counts">{levels.map((level,i) => <button type="button" key={level}
        onClick={() => {select('All clauses'); setFilter(level); search(''); focus('');}}>
        <strong className={level}>{counts[i]}</strong>{levelLabel(level)}</button>)}</div>
    </div>
    <RevisionCheck report={report}/>
    <div className="cr-tabs">{tabs.map(t => <button key={t} aria-pressed={tab === t}
      onClick={() => {select(t); focus(''); setFilter(''); search('');}}>{t}</button>)}</div>
    {tab === 'Overview' && <>
      {pending > 0 && <p>“Needs review” means the topic was unclear. Check these sections manually. They are excluded from the flagged and Low counts.</p>}
      {report.data.findings.map((f, i) => <article className={'cr-finding ' + f.level} key={i}>
        <span className="cr-pill">{f.level} priority</span>
        <h3>{f.message}</h3><p>{f.action}</p>
        {f.calculation && <details><summary>Calculation assumptions</summary><ul>
          {f.calculation.assumptions.map(a => <li key={a}>{a}</li>)}</ul></details>}
        <div className="cr-refs">Evidence {f.references.map(ref =>
          <button onClick={() => jump(ref)} key={ref}>§ {ref}</button>)}</div>
      </article>)}
      {!report.data.findings.length && <p>{report.summary}</p>}
      <h3>Contract coverage</h3>
      <div className="cr-coverage">
        {report.key_clauses_found.map(k => <span key={k}><Icon icon={faCheck}/> {k}</span>)}
        {report.missing_clauses.map(k => <span key={k} className="medium">Check for {k}</span>)}
      </div>
      {!!report.suggestions.length && <details><summary>Review checklist</summary>
        <ul>{report.suggestions.map(s => <li key={s}>{s}</li>)}</ul></details>}
    </>}
    {tab === 'All clauses' && <div className="cr-search">
      <input aria-label="Search clauses" placeholder="Search clauses or topics" type="search" value={query}
        onChange={e => search(e.target.value)}/>
      <select aria-label="Priority" value={filter} onChange={e => setFilter(e.target.value)}>
        <option value="">All priorities</option>{levels.map(l => <option key={l} value={l}>{l}</option>)}
      </select></div>}
    {((tab === 'All clauses' && !visible.length) || (tab === 'Findings' && !flagged.length)) &&
      <p>{tab === 'All clauses' ? 'No matching clauses.' : 'No sections were flagged. Verify the complete document.'}</p>}
    {tab !== 'Overview' && (tab === 'By topic' ? topics : ['']).map(topic =>
      <div key={topic}>{topic && <h3>{topic}</h3>}
        {(tab === 'Findings' ? flagged : tab === 'By topic' ? rows : visible).filter(r => !topic || r.topic === topic).map(r =>
          <article key={r.reference} id={'cr-' + r.reference} tabIndex={-1} className="cr-row">
            <div><span className={'cr-pill ' + r.final_risk_level}>{levelLabel(r.final_risk_level)}</span>
              <b>§ {r.reference}</b> · {r.topic}</div>
            {r.indian_risks.map((note,i) => <p key={i}>{note}</p>)}
            {r.evidence && <blockquote>{r.ml_signals?.includes('liability_context') ? 'Liability model' : r.ml_signals?.includes('contract_exposure') ? 'Contract model' : 'Online terms model'} · “{r.evidence}”</blockquote>}
            {tab === 'All clauses' ? <p className="cr-text">{r.clause_text}</p> :
              <button className="cr-link" onClick={() => jump(r.reference)}>Read clause <Icon icon={faArrowRight}/></button>}
            <div className="brief-pin">{includes(r) ? <Link to="/brief">View in my brief</Link> :
              <button className="cr-link" onClick={()=>add(r)}><i className="far fa-bookmark"/> Add to brief</button>}</div>
          </article>)}</div>)}
    <div className="cr-note"><Icon icon={faCircleInfo}/> Jury AI {report.data.engine} · Experimental models screen for one-sided obligations and potentially unfair online terms.
      Rules also check for conflicts, training repayment and broad IP claims. Scores reflect detected risks only. Verify the full agreement.</div>
  </section>;
}

export default function ContractReviewPage() {
  const {text,setText,file,setFile,report:result,setReport:setResult,baseline,setBaseline}=useWorkspace();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const [enabled, setEnabled] = useState(true);
  const [drag, setDrag] = useState(false);
  const reviewRequest = useRef<AbortController | null>(null);
  useEffect(()=>()=>reviewRequest.current?.abort(),[]);
  const picker = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch(apiBaseUrl + '/auth/settings', { signal: controller.signal })
      .then(r => r.json()).then(v => setEnabled((v?.data || v)?.documentAnalysisEnabled !== false))
      .catch(() => {}); // The authenticated endpoint also enforces availability.
    return () => controller.abort();
  }, []);
  function changeFile(f?: File) {
    if (busy || !enabled) return;
    setResult(undefined); setError(''); setFile(undefined);
    if (picker.current) picker.current.value = '';
    if (!f) return;
    if (!/\.(pdf|docx|txt|md)$/i.test(f.name) || !f.size || f.size > 10485760) {
      setError('Choose a non-empty PDF, DOCX, TXT or Markdown file up to 10 MB.'); return;
    }
    setFile(f);
  }
  async function analyze() {
    if (busy || !enabled || !(text.trim() || file)) return;
    setError(''); setResult(undefined); setBusy(true);
    const request = new AbortController();
    reviewRequest.current = request;
    try {
      const next = await contractReviewService.analyzeContract(text, file, request.signal);
      if (!request.signal.aborted) setResult(next);
    }
    catch (e) { if (!request.signal.aborted) setError(e instanceof Error ? e.message : 'The review could not be completed.'); }
    finally { setBusy(false); }
  }
  return <div className="cr-work">
    <main className="cr-wrap">
      <div className="cr-heading"><div className="cr-eyebrow">Document analysis</div>
        <h1>Contract review</h1>
        <p>Find obligations, hidden costs and terms worth a closer look.</p></div>
      {baseline && !result && <div className="revision j-between">First draft held · Review a second version to compare.
        <button className="cr-link" onClick={()=>setBaseline(undefined)}>End comparison</button></div>}
      <div className="cr-layout">
        <section className="cr-card cr-editor">
          <div className="cr-between"><h2>Your document</h2>
            <button disabled={!enabled || busy} className="cr-link" onClick={() => {
              changeFile(); setText(text || file ? '' : example);
            }}>{text || file ? 'Clear' : 'Try an example'}</button></div>
          <input hidden ref={picker} type="file" accept=".pdf,.docx,.txt,.md" aria-label="Upload contract"
            disabled={busy || !enabled} onChange={e => changeFile(e.target.files?.[0])}/>
          <button className={'cr-drop' + (drag ? ' dragging' : '')} disabled={busy || !enabled}
            onClick={() => file ? changeFile() : picker.current?.click()}
            onDragOver={e => {e.preventDefault(); setDrag(true);}} onDragLeave={() => setDrag(false)}
            onDrop={e => {e.preventDefault(); setDrag(false); changeFile(e.dataTransfer.files[0]);}}>
            <Icon icon={file ? faFileLines : faArrowUpFromBracket}/>
            <span><strong>{file ? file.name : 'Drop a file or browse'}</strong>
            <small>{file ? 'Remove file' : 'PDF, DOCX, TXT or MD · Up to 10 MB'}</small></span>{file && <Icon icon={faXmark}/>}
          </button>
          <div className="cr-between"><label htmlFor="cr-input">{file ? 'Additional text (optional)' : 'Or paste contract text'}</label>
            <small>{text.length.toLocaleString()} characters</small></div>
          <textarea id="cr-input" disabled={busy || !enabled} value={text} rows={6} maxLength={250000}
            placeholder="Paste your agreement or a specific clause here…"
            onChange={e => {setText(e.target.value); setResult(undefined); setError('');}}/>
          {(!enabled || error) && <p role="alert">{!enabled ? 'Contract review is disabled by the administrator.' : error}</p>}
          <button className="cr-run" disabled={!enabled || busy || !(text.trim() || file)} onClick={analyze}>
            {busy ? 'Reviewing document…' : 'Analyze contract'} <Icon icon={faArrowRight}/></button>
        </section>
        <aside className="cr-card cr-guide">
          <svg aria-hidden="true" viewBox="0 0 360 154" fill="none">
            <g stroke="#70ccbc" opacity=".23"><circle cx="180" cy="83" r="125"/><circle cx="180" cy="83" r="98"/><circle cx="180" cy="83" r="72"/></g>
            <g transform="rotate(-12 155 89)"><rect x="112" y="28" width="95" height="122" rx="7" fill="#77b6af"/></g>
            <g transform="rotate(7 179 68)"><rect x="135" y="18" width="95" height="127" rx="7" fill="#fffdf3"/>
              <path stroke="#23464a" strokeWidth="5" d="M150 38h38"/><path stroke="#bed0cd" strokeWidth="3" d="M150 52h65M150 61h59M150 91h65M150 100h49M150 109h65M150 118h30"/>
              <rect x="149" y="70" width="67" height="11" fill="#ffdb8d"/></g>
            <path stroke="#91e0cd" strokeLinecap="round" strokeWidth="12" d="M235 111l29 27"/>
            <circle cx="216" cy="91" r="30" fill="#b8f7ec" fillOpacity=".4" stroke="#133f42" strokeWidth="9"/>
            <circle cx="216" cy="91" r="30" stroke="#99e1cf" strokeWidth="5"/>
          </svg>
          <h2>What you’ll get</h2>
          {[[faListCheck,'Review priorities','See which sections deserve attention first.'],
            [faMagnifyingGlass,'Linked evidence','Trace fees and deadlines to the original wording.'],
            [faLayerGroup,'Clause breakdown','Explore topics, exceptions and missing terms.']].map(([icon,title,copy]) =>
              <div className="cr-benefit" key={String(title)}><Icon icon={icon as typeof faListCheck}/>
                <div><strong>{String(title)}</strong><p>{String(copy)}</p></div></div>)}
        </aside>
      </div>
      <div className="cr-note"><Icon icon={faCircleInfo}/> This pilot assists human review. Use documents you’re authorized to share.</div>
      {result && <ReviewReport report={result}/>}
    </main>
  </div>;
}
