import { useWorkspace, type Message, type ChatSession } from '../contexts/Workspace';
import './Chat.css';
import { apiBaseUrl } from '../services/api';
import React, { useState, useEffect, useRef } from 'react';

import { toast } from 'react-toastify';
import { useAuth } from '../contexts/AuthContext';

const CHATBOT_API_URL = process.env.REACT_APP_CHATBOT_API_URL || 'http://localhost:8000';

const renderAiMessage = (content: string): React.ReactNode => {
  const lines = content.split('\n');
  return lines.map((line, lineIdx) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return (
      <React.Fragment key={`line-${lineIdx}`}>
        {parts.map((part, partIdx) => {
          if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
            return <strong key={`part-${lineIdx}-${partIdx}`}>{part.slice(2, -2)}</strong>;
          }
          return <React.Fragment key={`part-${lineIdx}-${partIdx}`}>{part}</React.Fragment>;
        })}
        {lineIdx < lines.length - 1 && <br />}
      </React.Fragment>
    );
  });
};

const ChatPage: React.FC = () => {
  const { user } = useAuth();
  const canUploadKnowledgeBase = user?.canPublishLegalContent === true;
  const {draft:message,setDraft:setMessage, chatHistory,setChatHistory,currentChatId,setCurrentChatId,
    isTyping,setIsTyping}=useWorkspace();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [uploadingDB, setUploadingDB] = useState(false);
  const [chatEnabled, setChatEnabled] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dbFileInputRef = useRef<HTMLInputElement>(null);
  const currentChat = chatHistory.find(chat => chat.id === currentChatId);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const apiUrl = apiBaseUrl;
        const response = await fetch(`${apiUrl}/auth/settings`);
        if (!response.ok) return;
        const data = await response.json();
        const payload = data?.data || data;
        setChatEnabled(payload?.chatEnabled !== false);
      } catch (error) {
        console.error('Failed to fetch auth settings for chat:', error);
      }
    };

    fetchSettings();
  }, []);

  useEffect(() => {
    if (currentChat) scrollToBottom();
  }, [currentChat?.messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatEnabled || isTyping || (!message.trim() && !attachedFile)) return;
    const token = localStorage.getItem('token');
    if (!token) {
      toast.error('Sign in to send a message.');
      return;
    }

    const question = message.trim() || 'What should I review in this document?';
    const chatId = currentChat?.id ?? crypto.randomUUID();
    const userMessage: Message = {
      id: crypto.randomUUID(), sender: 'user', timestamp: new Date(),
      message: attachedFile ? question + ' [📎 ' + attachedFile.name + ']' : question
    };
    setChatHistory(history => currentChat
      ? history.map(chat => chat.id === chatId ? { ...chat, messages: [...chat.messages, userMessage] } : chat)
      : [{ id: chatId, title: question.slice(0, 50), messages: [userMessage], createdAt: new Date() }, ...history]);
    setCurrentChatId(chatId);
    setMessage('');
    setAttachedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setIsTyping(true);

    try {
      const formData = new FormData();
      formData.append('question', question);
      if (attachedFile) formData.append('file', attachedFile);
      const response = await fetch(CHATBOT_API_URL + '/ask/', {
        method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: formData,
        signal: AbortSignal.timeout(120_000)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || data.detail || 'Chat is unavailable.');
      const citations = Array.isArray(data.sources)
        ? data.sources.map((source: { id: number; source: string }) => '[' + source.id + '] ' + source.source)
        : [];
      const answer = citations.length ? [data.answer, 'Sources', ...citations].join('\n\n') : data.answer;
      const reply: Message = { id: crypto.randomUUID(), sender: 'ai', message: answer, timestamp: new Date() };
      setChatHistory(history => history.map(chat =>
        chat.id === chatId ? { ...chat, messages: [...chat.messages, reply] } : chat
      ));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Chat is unavailable.');
    } finally {
      setIsTyping(false);
    }
  };

  const newChat = () => {
    setCurrentChatId(null); setMessage(''); setSidebarOpen(false); removeAttachment();
  };

  const loadChat = (chat: ChatSession) => {
    setCurrentChatId(chat.id);
    setSidebarOpen(false);
  };

  const deleteChat = (chatId: string) => {
    setChatHistory(prev => prev.filter(chat => chat.id !== chatId));
    if (currentChat?.id === chatId) {
      setCurrentChatId(null);
    }
  };

  const handleFileAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (/\.(pdf|docx|txt|md)$/i.test(file.name) && file.size > 0 && file.size <= 10 * 1024 * 1024) {
        setAttachedFile(file);
      } else {
        setAttachedFile(null);
        toast.error('Choose a PDF, DOCX, TXT or Markdown file up to 10 MB.');
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }
    }
  };

  const removeAttachment = () => {
    setAttachedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDatabaseUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!canUploadKnowledgeBase) {
      alert('Only lawyer or admin can upload documents to the knowledge base.');
      if (dbFileInputRef.current) {
        dbFileInputRef.current.value = '';
      }
      return;
    }

    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadingDB(true);
    const formData = new FormData();

    // Add all selected files
    Array.from(files).forEach(file => {
      formData.append('files', file);
    });

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('Please login as admin or lawyer to upload documents');
      }

      const response = await fetch(`${CHATBOT_API_URL}/upload/`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Upload failed');
      }

      const data = await response.json();

      // Show success message with processing info
      alert(
        `✅ Upload Started!\n\n` +
        `${files.length} document(s) queued for processing.\n\n` +
        `Processing happens in the background - you can continue chatting!\n\n` +
        `The AI will have access to these documents once processing completes (usually 1-2 minutes).`
      );

      if (dbFileInputRef.current) {
        dbFileInputRef.current.value = '';
      }
    } catch (error) {
      console.error('Error uploading to database:', error);
      alert('❌ Failed to upload documents. Please try again.');
    } finally {
      setUploadingDB(false);
    }
  };

  return (
    <main className="j-chat site-width">
      <div className="j-between chat-title">
        <div><div className="j-kicker">Research workspace</div><h1>AI chat</h1></div>
        <button className="j-button light chat-history-toggle" aria-expanded={sidebarOpen} onClick={()=>setSidebarOpen(!sidebarOpen)}>
          {sidebarOpen?'Close history':'History'}</button>
      </div>
      <div className="chat-split">
        <div className={'chat-side j-panel'+(sidebarOpen?' expanded':'')}>
          <div className="p-3" style={{ borderBottom: '1px solid var(--line)' }}>
            <div className="d-flex justify-content-between align-items-center">
              <h5 className="mb-0" style={{ color: 'var(--ink)', fontSize: 15 }}>
                <i className="fas fa-history me-2" style={{ color: '#086b5e' }}></i>
                Chat History
              </h5>
              <button className="btn btn-sm" onClick={newChat} style={{ background: 'var(--primary)', color: '#fff', border: 'none', borderRadius: 8, fontSize: 12 }}>
                <i className="fas fa-plus"></i> New
              </button>
            </div>
          </div>

          {/* Database Upload Section */}
          <div className="p-3" style={{ borderBottom: '1px solid var(--line)', background: '#fff' }}>
            <h6 className="mb-2" style={{ color: 'var(--muted)', fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              <i className="fas fa-database me-2" style={{ color: '#135655' }}></i>
              Knowledge Base
            </h6>

            {canUploadKnowledgeBase ? (
              <>
                <input
                  type="file"
                  ref={dbFileInputRef}
                  onChange={handleDatabaseUpload}
                  accept=".pdf,.docx,.txt,.md"
                  multiple
                  style={{ display: 'none' }}
                />
                <button
                  className="btn btn-sm w-100"
                  onClick={() => dbFileInputRef.current?.click()}
                  disabled={uploadingDB}
                  style={{ border: '1px solid #daeae5', color: '#135655', borderRadius: 8, fontSize: 13, background: '#edf6f3' }}
                >
                  {uploadingDB ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <i className="fas fa-upload me-2"></i>
                      Upload Documents
                    </>
                  )}
                </button>
                <small className="d-block mt-2" style={{ color: 'var(--muted)', fontSize: 11 }}>
                  Upload legal documents to expand the AI's knowledge base
                </small>
              </>
            ) : (
              <small className="d-block" style={{ color: 'var(--muted)', fontSize: 11 }}>
                Knowledge base uploads are restricted to lawyer and admin accounts.
              </small>
            )}
          </div>

          <div className="p-3">
            <h6 style={{ color: 'var(--muted)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 12 }}>Recent Chats</h6>
            {chatHistory.map((chat) => (
              <div
                key={chat.id}
                className="p-2 mb-2 rounded"
                role="button" tabIndex={0} onKeyDown={e=>{if(e.key==="Enter" && e.target===e.currentTarget) loadChat(chat);}} onClick={() => loadChat(chat)}
                style={{
                  cursor: 'pointer',
                  border: currentChat?.id === chat.id ? '1px solid #daeae5' : '1px solid var(--line)',
                  background: currentChat?.id === chat.id ? '#edf6f3' : 'transparent',
                  borderRadius: 10,
                  transition: 'all 0.15s',
                }}
              >
                <div className="d-flex justify-content-between align-items-start">
                  <div className="flex-grow-1">
                    <small className="fw-semibold d-block text-truncate" style={{ color: 'var(--ink)', fontSize: 13 }}>
                      {chat.title}
                    </small>
                    <small style={{ color: 'var(--muted)', fontSize: 11 }}>
                      {chat.messages.length} messages
                    </small>
                  </div>
                  <button aria-label="Delete conversation"
                    className="btn btn-sm ms-2"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteChat(chat.id);
                    }}
                    style={{ color: '#ab3824', border: 'none', background: 'transparent', fontSize: 12, padding: '2px 6px' }}
                  >
                    <i className="fas fa-trash"></i>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Main Chat Area */}
        <div className="chat-center j-panel">
          {/* Chat Messages */}
          <div className="flex-grow-1 overflow-auto p-3">
            {currentChat ? (
              <div>
                <div className="text-center mb-4">
                  <h5 style={{ color: 'var(--ink)' }}>{currentChat.title}</h5>
                  <small style={{ color: 'var(--muted)' }}>
                    Started {currentChat.createdAt.toLocaleString()}
                  </small>
                </div>

                {currentChat.messages.map((msg, idx) => (
                  <div
                    key={msg.id + '-' + idx}
                    className={`mb-3 d-flex ${msg.sender === 'user' ? 'justify-content-end' : 'justify-content-start'}`}
                  >
                    <div
                      className={"chat-bubble p-3 rounded-3 "+msg.sender}
                      style={{
                        maxWidth: '75%',
                        background: msg.sender === 'user'
                          ? 'linear-gradient(135deg, #086b5e, #135655)'
                          : '#fff',
                        color: msg.sender === 'user' ? '#fff' : 'var(--ink)',
                        border: msg.sender === 'user' ? 'none' : '1px solid var(--line)',
                        boxShadow: msg.sender === 'user'
                          ? '0 8px 24px #daeae5'
                          : '0 4px 16px rgba(0,0,0,0.2)',
                      }}
                    >
                      <div className="d-flex align-items-center mb-2">
                        <div
                          className="rounded-circle d-flex align-items-center justify-content-center me-2"
                          style={{
                            width: '24px',
                            height: '24px',
                            fontSize: '12px',
                            background: msg.sender === 'user' ? '#367d72' : 'linear-gradient(135deg, #086b5e, #135655)',
                            color: '#fff',
                          }}
                        >
                          {msg.sender === 'user' ? (
                            <i className="fas fa-user"></i>
                          ) : (
                            <i className="fas fa-robot"></i>
                          )}
                        </div>
                        <small style={{ color: msg.sender === 'user' ? 'var(--muted)' : 'var(--muted)' }}>
                          {msg.sender === 'user' ? 'You' : 'Jury AI'}
                        </small>
                      </div>
                      <div className="chat-message-content" style={{ whiteSpace: 'pre-wrap', lineHeight: '1.6' }}>
                        {msg.sender === 'ai' ? (
                          <div>{renderAiMessage(msg.message)}</div>
                        ) : (
                          msg.message
                        )}
                      </div>
                      <small className="d-block mt-2" style={{ color: msg.sender === 'user' ? 'var(--muted)' : 'var(--muted)' }}>
                        {msg.timestamp.toLocaleTimeString()}
                      </small>
                    </div>
                  </div>
                ))}

                {isTyping && (
                  <div className="mb-3 d-flex justify-content-start">
                    <div className="p-3 rounded-3" style={{ background: '#fff', border: '1px solid var(--line)' }}>
                      <div className="d-flex align-items-center">
                        <div className="rounded-circle d-flex align-items-center justify-content-center me-2"
                             style={{ width: '24px', height: '24px', fontSize: '12px', background: 'var(--primary)', color: '#fff' }}>
                          <i className="fas fa-robot"></i>
                        </div>
                        <span style={{ color: 'var(--muted)' }}>Jury AI is typing...</span>
                        <div className="spinner-border spinner-border-sm ms-2" role="status" style={{ color: '#086b5e', width: 16, height: 16 }}></div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="chat-welcome">
                <i className="far fa-comments"/>
                <h2>{message ? 'Refine your question' : 'What are you working on?'}</h2>
                <p>{message ? 'Review the draft below. Nothing is sent until you press send.' :
                  'Ask a question, attach a document or start with one of these prompts.'}</p>
                {!message && <div>{[
                  ['Compare clauses','Compare these two clauses. Which obligations or exceptions change?'],
                  ['Understand a notice','Summarize this notice. Identify dates and quote the wording for each deadline.'],
                  ['Prepare for a meeting','Which questions should I ask a lawyer about this agreement?']
                ].map(([label,prompt])=><button disabled={!chatEnabled} key={label} onClick={()=>setMessage(prompt)}>{label}</button>)}</div>}
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Message Input */}
          <div className="p-3" style={{ borderTop: '1px solid var(--line)', background: '#fff' }}>
            {!chatEnabled && (
              <div className="alert alert-warning mb-3" role="alert">
                AI chat is currently disabled by admin settings.
              </div>
            )}
            {/* File attachment preview */}
            {attachedFile && (
              <div className="alert alert-info alert-dismissible fade show mb-2 d-flex align-items-center" role="alert">
                <i className="fas fa-paperclip me-2"></i>
                <span className="flex-grow-1">
                  <strong>{attachedFile.name}</strong>
                  <small className="d-block text-muted">
                    {(attachedFile.size / 1024).toFixed(2)} KB
                  </small>
                </span>
                <button
                  type="button"
                  className="btn-close"
                  onClick={removeAttachment}
                  aria-label="Close"
                ></button>
              </div>
            )}

            <form onSubmit={handleSendMessage}>
              <div className="input-group">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileAttach}
                  accept=".pdf,.docx,.txt,.md"
                  style={{ display: 'none' }}
                />
                <button
                  className="btn"
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isTyping || !chatEnabled}
                  title="Attach file"
                  style={{ border: '1px solid var(--line)', color: 'var(--muted)', borderRadius: '12px 0 0 12px', background: '#fff' }}
                >
                  <i className="fas fa-paperclip"></i>
                </button>
                <textarea className="form-control" rows={message.length>100?4:2} aria-label="Question"
                  placeholder="Ask a question, or add a document…" value={message}
                  onKeyDown={e=>{if(e.key==='Enter' && !e.shiftKey && !e.nativeEvent.isComposing){
                    e.preventDefault(); e.currentTarget.form?.requestSubmit();
                  }}} onChange={e=>setMessage(e.target.value)} disabled={isTyping || !chatEnabled}/>
                <button
                  className="btn"
                  type="submit" aria-label="Send question"
                  disabled={(!message.trim() && !attachedFile) || isTyping || !chatEnabled}
                  style={{ background: 'var(--primary)', color: '#fff', border: 'none', borderRadius: '0 12px 12px 0', fontWeight: 600 }}
                >
                  <i className="fas fa-paper-plane"></i>
                </button>
              </div>
            </form>
            <small className="d-block mt-2" style={{ color: 'var(--muted)', fontSize: 12 }}>
              <i className="fas fa-info-circle me-1"></i>
              This AI provides general legal information, not specific legal advice. Consult a lawyer for your specific situation.
            </small>
          </div>
        </div>
      </div>
    </main>
  );
};

export default ChatPage;
