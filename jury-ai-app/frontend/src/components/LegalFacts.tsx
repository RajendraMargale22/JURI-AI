import React, { useState, useEffect } from 'react';


const legalFactsData = [
  {
    icon: 'fas fa-balance-scale',
    title: 'Constitution of India',
    text: 'The original Constitution of India contained 395 articles. Its structure has changed over time through amendments.',
    color: '#5dd0ff',
  },
  {
    icon: 'fas fa-gavel',
    title: 'Supreme Court',
    text: 'The Supreme Court of India is the highest court in the Indian judicial system.',
    color: '#7c5dff',
  },
  {
    icon: 'fas fa-landmark',
    title: 'High Courts',
    text: 'India has 25 High Courts, with the Calcutta High Court being the oldest, established in 1862.',
    color: '#ff9f7c',
  },
  {
    icon: 'fas fa-book-reader',
    title: 'Legal System',
    text: 'India follows a common law system based on recorded judicial precedents, inherited from the British legal system.',
    color: '#2dd4bf',
  },
  {
    icon: 'fas fa-university',
    title: 'Fundamental Rights',
    text: 'The Constitution guarantees six fundamental rights to Indian citizens, including the right to equality and freedom.',
    color: '#f59e0b',
  },
  {
    icon: 'fas fa-file-contract',
    title: 'Contract Law',
    text: 'The Indian Contract Act, 1872, governs contracts in India and is based on English common law principles.',
    color: '#ec4899',
  },
];

const LegalFacts: React.FC = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);


  useEffect(() => {
    if (!isAutoPlaying) return;

    const interval = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % legalFactsData.length);
    }, 4000);

    return () => clearInterval(interval);
  }, [isAutoPlaying]);

  const handleNext = () => {
    setIsAutoPlaying(false);
    setCurrentIndex((prevIndex) => (prevIndex + 1) % legalFactsData.length);
  };

  const handlePrev = () => {
    setIsAutoPlaying(false);
    setCurrentIndex((prevIndex) => (prevIndex - 1 + legalFactsData.length) % legalFactsData.length);
  };

  const fact=legalFactsData[currentIndex];
  return <section className="j-panel reading-facts">
    <div className="j-kicker">Legal essentials &nbsp; / &nbsp; {currentIndex+1} of {legalFactsData.length}</div>
    <h2>{fact.title}</h2><p aria-live="polite">{fact.text}</p>
    <div className="fact-actions">
      <button onClick={handlePrev} aria-label="Previous fact"><i className="fas fa-arrow-left"/></button>
      <button onClick={handleNext} aria-label="Next fact"><i className="fas fa-arrow-right"/></button>
      <button onClick={()=>setIsAutoPlaying(!isAutoPlaying)}>{isAutoPlaying?'Pause':'Play'}</button>
    </div>
  </section>;
};
export default LegalFacts;
