import React from 'react';
import './TemplateCard.css';

interface TemplateCardProps {
  id: string;
  title: string;
  description: string;
  category: string;
  downloads: number;
  lastUpdated?: Date | string;
  onGenerateDocument: () => void;
  onPreview: () => void;
}

const TemplateCard: React.FC<TemplateCardProps> = ({
  title,
  description,
  category,
  downloads,
  lastUpdated,
  onGenerateDocument,
  onPreview
}) => {
  const formatDate = (date: Date | string | undefined) => {
    if (!date) return 'N/A';
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    return dateObj.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  return <article className="template-card j-panel">
    <div className="j-between"><i className="fas fa-file-lines"/><small>{formatDate(lastUpdated)}</small></div>
    <div className="template-tag">{category}</div>
    <h3>{title}</h3>
    {description && <p>{description}</p>}
    <small>{downloads || 0} downloads</small>
    <div className="j-between">
      <button className="j-link" onClick={onPreview}>Preview</button>
      <button className="btn btn-primary" onClick={onGenerateDocument}><i className="fas fa-download"/> Download</button>
    </div>
  </article>;
};

export default TemplateCard;
