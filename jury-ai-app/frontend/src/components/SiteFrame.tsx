import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useWorkspace } from '../contexts/Workspace';
import { toast } from 'react-toastify';

const links = [['/', 'Home'], ['/contract-review', 'Contract review'], ['/chat', 'AI chat'],
  ['/templates', 'Templates'], ['/lawyers', 'Lawyers'], ['/brief', 'My brief']];
type Props = React.PropsWithChildren<{openAuthModal: (mode:'login'|'register') => void}>;

export default function SiteFrame({children, openAuthModal}: Props) {
  const {pathname} = useLocation();
  const {user, logout, isLoading} = useAuth();
  const {items,clear} = useWorkspace();
  const navigate = useNavigate();
  const [expanded, setExpanded] = useState(false);
  const [account, setAccount] = useState(false);
  useEffect(() => {
    setExpanded(false); setAccount(false); window.scrollTo({top:0, behavior:'instant'});
  }, [pathname]);
  useEffect(() => {
    const close = (e:KeyboardEvent) => {if (e.key === 'Escape') {setExpanded(false); setAccount(false);}};
    document.addEventListener('keydown',close);
    return () => document.removeEventListener('keydown',close);
  }, []);
  async function signOut() {
    try {clear(); await logout(); navigate('/', {replace:true}); toast.success('Signed out');}
    catch {toast.error('Sign out failed. Please try again.');}
  }
  if (pathname.startsWith('/admin')) return <>{children}</>;
  return <>
    <header className="site-top">
      <div className="site-width site-bar">
        <Link className="jury-logo" to="/"><i className="fa-solid fa-scale-balanced"/>Jury AI</Link>
        <nav id="site-links" className={expanded?'open':''} aria-label="Main">
          {links.map(([to,label]) => <NavLink key={to} to={to} onClick={()=>setExpanded(false)}>
            {label}{to==='/brief' && !!items.length && <small>{items.length}</small>}</NavLink>)}
        </nav>
        <div className="site-user">
          {user ? <>
            <button className="account-toggle" aria-expanded={account} aria-label="Account menu"
              onClick={()=>{setAccount(!account);setExpanded(false);}}>
              <b>{user.name?.slice(0,1).toUpperCase()}</b><span>{user.name?.split(' ')[0]}</span><i className="fas fa-chevron-down"/>
            </button>
            {account && <>
              <button className="account-shade" aria-label="Close menu" onClick={()=>setAccount(false)}/>
              <div className="account-pop">
                <strong>{user.name}</strong><small>{user.email}</small>
                {user.role==='admin' && <Link to="/admin">Admin dashboard</Link>}
                <Link to="/brief" onClick={()=>setAccount(false)}>My brief</Link>
                <button onClick={signOut}>Sign out</button>
              </div>
            </>}
          </> : !isLoading && <>
            <button className="site-signin" onClick={()=>openAuthModal('login')}>Sign in</button>
            <button className="j-button site-register" onClick={()=>openAuthModal('register')}>Get started</button>
          </>}
          <button className="site-menu" aria-label="Main menu" aria-controls="site-links" aria-expanded={expanded}
            onClick={()=>{setExpanded(!expanded); setAccount(false);}}><i className={'fas fa-'+(expanded?'xmark':'bars')}/></button>
        </div>
      </div>
    </header>
    {children}
    {pathname!=='/chat' && <footer className="site-bottom"><div className="site-width">
      <Link className="jury-logo" to="/"><i className="fa-solid fa-scale-balanced"/>Jury AI</Link>
      <span>For research and preparation. Verify important decisions with a lawyer.</span>
      <Link to="/lawyers">Find a lawyer <i className="fas fa-arrow-right"/></Link>
    </div></footer>}
  </>;
}
