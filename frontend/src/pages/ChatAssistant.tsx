import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { Layout } from '../components/Layout';
import { API_URL } from '../config';
import { MessageSquare, Send, Sparkles, AlertTriangle } from 'lucide-react';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export const ChatAssistant: React.FC = () => {
  const { token } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content: "Hello! I am your **Decision Support AI Assistant**. You can ask me questions about predictions, reviews, and analytics. Try clicking a quick command below or type your own question!"
    }
  ]);
  const [input, setInput] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll chat to bottom on new messages
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = async (messageText: string) => {
    if (!messageText.trim()) return;

    // Append user message
    const updatedMessages = [...messages, { role: 'user' as const, content: messageText }];
    setMessages(updatedMessages);
    setInput('');
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`${API_URL}/api/assistant/query`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : '',
        },
        body: JSON.stringify({
          message: messageText,
          chat_history: updatedMessages.map(m => ({ role: m.role, content: m.content }))
        }),
      });

      if (!res.ok) {
        throw new Error('Chat API returned an error');
      }

      const data = await res.json();
      setMessages(prev => [...prev, { role: 'assistant', content: data.response }]);
    } catch (err) {
      setError('Chat Assistant is currently offline. Please check API connection.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickCommand = (command: string) => {
    handleSend(command);
  };

  const parseMarkdown = (text: string) => {
    // Basic Markdown Parser helper for React display (supports strong, lists, tables, inline code)
    const lines = text.split('\n');
    let inTable = false;
    let tableHeaders: string[] = [];
    
    return lines.map((line, idx) => {
      // 1. Check table rows
      if (line.trim().startsWith('|')) {
        inTable = true;
        const cols = line.split('|').map(c => c.trim()).filter((_, i, arr) => i > 0 && i < arr.length - 1);
        
        // Skip separator line |---|---|
        if (cols.every(c => c.startsWith('-'))) {
          return null;
        }

        if (idx === 0 || (lines[idx-1] && !lines[idx-1].trim().startsWith('|'))) {
          tableHeaders = cols;
          return (
            <table key={idx} className="custom-table" style={{ fontSize: '0.85rem', margin: '0.75rem 0', width: '100%' }}>
              <thead>
                <tr>
                  {cols.map((col, cIdx) => <th key={cIdx}>{col}</th>)}
                </tr>
              </thead>
            </table>
          );
        }
        
        return (
          <table key={idx} className="custom-table" style={{ fontSize: '0.85rem', width: '100%', marginBottom: idx === lines.length - 1 || !lines[idx+1].trim().startsWith('|') ? '0.75rem' : '0' }}>
            <tbody>
              <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                {cols.map((col, cIdx) => (
                  <td key={cIdx} style={{ padding: '0.5rem' }}>
                    {col.startsWith('**') ? <b>{col.replace(/\*\*/g, '')}</b> : col}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        );
      }

      inTable = false;

      // 2. Headings
      if (line.startsWith('### ')) {
        return <h4 key={idx} style={{ fontSize: '1rem', fontWeight: 700, margin: '0.75rem 0 0.5rem 0', color: 'var(--color-primary)' }}>{line.substring(4)}</h4>;
      }
      
      // 3. Lists
      if (line.startsWith('- ') || line.startsWith('1. ')) {
        const itemText = line.substring(2);
        const formatted = itemText.replace(/\*\*(.*?)\*\*/g, '<b>$1</b>').replace(/`(.*?)`/g, '<code>$1</code>');
        return (
          <li key={idx} style={{ marginLeft: '1.25rem', fontSize: '0.9rem', marginBottom: '0.25rem' }} dangerouslySetInnerHTML={{ __html: formatted }} />
        );
      }

      // 4. Regular formatted paragraph text
      const formatted = line.replace(/\*\*(.*?)\*\*/g, '<b>$1</b>').replace(/`(.*?)`/g, '<code>$1</code>');
      return (
        <p key={idx} style={{ minHeight: line.trim() === '' ? '0.5rem' : '0', marginBottom: '0.5rem' }} dangerouslySetInnerHTML={{ __html: formatted }} />
      );
    });
  };

  return (
    <Layout>
      <div className="chat-window">
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '1rem 1.5rem', borderBottom: '1px solid var(--border-color)', backgroundColor: 'rgba(22, 30, 49, 0.4)' }}>
          <Sparkles size={16} color="var(--color-primary)" />
          <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>Decision Support Copilot</span>
        </div>

        {/* Chat message logs */}
        <div className="chat-history">
          {messages.map((msg, i) => (
            <div key={i} className={`message-bubble ${msg.role}`}>
              {msg.role === 'assistant' ? parseMarkdown(msg.content) : msg.content}
            </div>
          ))}
          {loading && (
            <div className="message-bubble assistant" style={{ fontStyle: 'italic', color: 'var(--text-secondary)' }}>
              Copilot is generating analysis...
            </div>
          )}
          {error && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', alignSelf: 'center', color: 'var(--color-danger)', fontSize: '0.85rem', backgroundColor: 'rgba(239, 68, 68, 0.1)', padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
              <AlertTriangle size={14} />
              {error}
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Quick actions panel */}
        <div style={{ display: 'flex', gap: '0.5rem', padding: '0.75rem 1.5rem', flexWrap: 'wrap', borderTop: '1px solid var(--border-color)', backgroundColor: 'rgba(15, 23, 42, 0.2)' }}>
          <button onClick={() => handleQuickCommand("Why is my last review negative?")} className="btn btn-secondary" style={{ padding: '0.25rem 0.75rem', fontSize: '0.75rem', borderRadius: '20px' }}>
            Explain last prediction
          </button>
          <button onClick={() => handleQuickCommand("Summarize all reviews in the system.")} className="btn btn-secondary" style={{ padding: '0.25rem 0.75rem', fontSize: '0.75rem', borderRadius: '20px' }}>
            Summarize reviews dataset
          </button>
          <button onClick={() => handleQuickCommand("What are the most common complaints?")} className="btn btn-secondary" style={{ padding: '0.25rem 0.75rem', fontSize: '0.75rem', borderRadius: '20px' }}>
            Most common complaints
          </button>
          <button onClick={() => handleQuickCommand("Which features are most appreciated in the reviews?")} className="btn btn-secondary" style={{ padding: '0.25rem 0.75rem', fontSize: '0.75rem', borderRadius: '20px' }}>
            Top appreciated elements
          </button>
        </div>

        {/* Input area */}
        <div className="chat-input-bar">
          <input
            type="text"
            className="form-input"
            style={{ flex: 1 }}
            placeholder="Ask a question (e.g. 'How many positive reviews do we have?')"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend(input)}
            disabled={loading}
          />
          <button 
            onClick={() => handleSend(input)} 
            className="btn btn-primary" 
            style={{ padding: '0.75rem' }}
            disabled={loading || !input.trim()}
          >
            <Send size={18} />
          </button>
        </div>
      </div>
    </Layout>
  );
};
