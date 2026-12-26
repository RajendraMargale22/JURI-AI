import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useWorkspace } from '../contexts/Workspace';
import LegalNews from '../components/LegalNews';
import LegalFacts from '../components/LegalFacts';

const tools = [
  ['/contract-review','file-contract','Contract review','Spot linked terms, compare drafts and trace costs back to the wording.'],
  ['/chat','comments','AI chat','Explore a legal question or ask about your own document.'],
  ['/templates','layer-group','Templates','Browse reusable documents by topic and preview the wording.'],
  ['/lawyers','user-tie','Lawyer network','Find a professional by location, specialty and language.']
];
interface HomePageProps {
  openAuthModal: (mode:'login'|'register') => void;
  autoOpenAuth?: 'login'|'register';
}
export default function HomePage({openAuthModal,autoOpenAuth}:HomePageProps) {
  const {isAuthenticated,user,isLoading}=useAuth();
  const {items,report}=useWorkspace();
  const [customer,setCustomer]=useState(true);
  useEffect(()=>{
    if(autoOpenAuth && !isAuthenticated && !isLoading) openAuthModal(autoOpenAuth);
  },[autoOpenAuth,isAuthenticated,isLoading,openAuthModal]);
  return <main className="site-width home">
    <section className="home-lead">
      <div><div className="j-kicker">{user ? 'Your workspace' : 'Legal workspace'}</div>
        <h1>{user ? <>Welcome back,<br/><em>{user.name.split(' ')[0]}.</em></> :
          <>Read the terms.<br/><em>See the impact.</em></>}</h1>
        <p>Review an agreement, compare the changes and prepare your questions for a lawyer.</p>
        <div className="home-actions">
          <Link to="/contract-review" className="j-button">{report?'Resume review':'Review a contract'} <i className="fas fa-arrow-right"/></Link>
          {items.length ? <Link to="/brief" className="j-button light">My brief ({items.length})</Link> :
            <Link to="/chat" className="j-button light"><i className="far fa-comment-dots"/>Ask Jury AI</Link>}
        </div>
      </div>
      <div className="home-case">
        <div className="case-tag"><i className="fas fa-fingerprint"/> Interactive example</div>
        <h2>Who pays for the copy?</h2>
        <p>Try changing one word in a fictional storage agreement.</p>
        <div className="case-sheet">
          <small>§ 9 &nbsp; Return of records</small>
          <div>The transfer workspace is assigned to the <mark>{customer?'Customer':'Provider'}</mark>.</div>
          <div className="case-toggle">{['Customer','Provider'].map((role,i)=>
            <button key={role} aria-pressed={customer===(i===0)} onClick={()=>setCustomer(i===0)}>{role}</button>)}</div>
          <div className="case-total" aria-live="polite"><span>Potential extra charge</span><strong>{customer?'₹76,800':'₹0'}</strong></div>
          <small>{customer?'1,600 extra GB × ₹4 × 12 months at peak billing.':'Provider storage stays outside the customer meter.'}</small>
        </div>
      </div>
    </section>
    <section aria-label="Workspace tools" className="home-tools">
      {tools.map(([to,icon,title,copy])=><Link to={to} key={to}>
        <div><i className={'fas fa-'+icon}/><i className="fas fa-arrow-right"/></div>
        <h2>{title}</h2><p>{copy}</p></Link>)}
    </section>
    <div className="home-reading"><LegalFacts/><LegalNews/></div>
  </main>;
}
