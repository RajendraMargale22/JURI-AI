import React, { createContext, useContext, useState } from 'react';
import type { ClauseResult, ContractAnalyzeResponse } from '../services/contractReviewService';
import { useAuth } from './AuthContext';

export interface Message {
  id: string;
  sender: 'user' | 'ai';
  message: string;
  timestamp: Date;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  createdAt: Date;
}

export interface BriefItem {
  clause: ClauseResult;
  note: string;
  checked: boolean;
}
function useSession() {
  const [items, setItems] = useState<BriefItem[]>([]);
  const [baseline, setBaseline] = useState<ContractAnalyzeResponse>();
  const [report, setReport] = useState<ContractAnalyzeResponse>();
  const [chatHistory, setChatHistory] = useState<ChatSession[]>([]);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const [draft, setDraft] = useState('');
  const [text, setText] = useState('');
  const [file, setFile] = useState<File>();
  function clear() {
    setItems([]); setBaseline(undefined); setReport(undefined);
    setChatHistory([]); setCurrentChatId(null); setIsTyping(false);
    setDraft(''); setText(''); setFile(undefined);
  }
  const includes = (clause: ClauseResult) => items.some(i =>
    i.clause.reference === clause.reference && i.clause.clause_text === clause.clause_text);
  function add(clause: ClauseResult) {
    if (!includes(clause)) setItems(prev => [...prev, { clause, note: '', checked: false }]);
  }
  return { items, setItems, baseline, setBaseline, report, setReport, draft, setDraft,
    chatHistory,setChatHistory,currentChatId,setCurrentChatId,isTyping,setIsTyping,
    text, setText, file, setFile, clear, includes, add };
}
const Workspace = createContext<ReturnType<typeof useSession> | null>(null);
export function useWorkspace() {
  const value = useContext(Workspace);
  if (!value) throw new Error('Workspace provider missing');
  return value;
}
function Session({ children }: React.PropsWithChildren) {
  return <Workspace.Provider value={useSession()}>{children}</Workspace.Provider>;
}
export function WorkspaceProvider({ children }: React.PropsWithChildren) {
  const { user } = useAuth();
  return <Session key={user?.id || 'guest'}>{children}</Session>;
}
