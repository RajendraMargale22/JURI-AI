import React, {useEffect, useState} from 'react';

interface Story { title: string; link: string }
const search = 'https://news.google.com/rss/search?q=india+legal+news+court+judgment+law&hl=en-IN&gl=IN&ceid=IN:en';
export default function LegalNews() {
  const [stories,setStories] = useState<Story[]>();
  const [attempt,retry] = useState(0);
  useEffect(()=>{
    const request=new AbortController();
    let active=true;
    const timeout=window.setTimeout(()=>request.abort(),9000);
    fetch('https://api.rss2json.com/v1/api.json?rss_url='+encodeURIComponent(search)+'&count=10',{signal:request.signal})
      .then(response=>response.json()).then(data=>{
        if (active) setStories((data.items || []).filter((v:Story)=>typeof v?.title==='string' &&
          typeof v.link==='string' && /^https:\/\//i.test(v.link)).slice(0,4));
      }).catch(()=>{if(active)setStories([]);}).finally(()=>clearTimeout(timeout));
    return ()=>{active=false;request.abort();clearTimeout(timeout);};
  },[attempt]);
  return <section className="j-panel reading-news"><div className="j-kicker">India · Google News</div>
    <h2>Legal headlines</h2>
    {!stories ? <p role="status">Loading headlines…</p> : stories.length ? stories.map(s=>
      <a key={s.link} target="_blank" rel="noopener noreferrer" href={s.link}>{s.title}<i className="fas fa-arrow-up-right-from-square"/></a>) :
      <><p>Headlines are temporarily unavailable.</p>
        <button className="j-link" onClick={()=>{setStories(undefined);retry(attempt+1);}}>Try again</button></>}
  </section>;
}
