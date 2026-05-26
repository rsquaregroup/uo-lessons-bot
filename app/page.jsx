'use client';

import { useState, useRef, useEffect } from 'react';
import styles from './page.module.css';

const STARTERS = [
  "We're planning a new HR system implementation with an external supplier and ~200 users across 5 departments. What should we watch out for?",
  "Our project involves migrating a legacy finance system to a cloud platform. The business case is approved but requirements aren't fully defined yet.",
  "We're delivering a digital tool for students with a very tight, non-negotiable deadline. Agile team, 3 developers.",
  "We need to roll out a security compliance solution across the whole university. IT-driven but needs wide adoption.",
];

export default function Home() {
  const [mode, setMode] = useState('chat'); // 'chat' | 'upload'
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploadedDoc, setUploadedDoc] = useState(null);
  const [docText, setDocText] = useState('');
  const [docLoading, setDocLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const autoResize = (el) => {
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 160) + 'px';
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDocLoading(true);
    setUploadedDoc(file.name);
    try {
      const arrayBuffer = await file.arrayBuffer();
      const res = await fetch('/api/extract-docx', {
        method: 'POST',
        headers: { 'Content-Type': 'application/octet-stream' },
        body: arrayBuffer,
      });
      const { text } = await res.json();
      setDocText(text);
      setMode('upload');
      // Auto-send the document
      sendMessage(null, text, file.name);
    } catch (err) {
      alert('Could not read the document. Please try again.');
      setUploadedDoc(null);
    } finally {
      setDocLoading(false);
    }
  };

  const sendMessage = async (e, overrideText, docName) => {
    e?.preventDefault();
    const text = overrideText ?? input.trim();
    if (!text || loading) return;

    const userContent = docName
      ? `I've uploaded my project business case / briefing document: "${docName}"\n\nDocument contents:\n\n${text}`
      : text;

    const userMsg = {
      role: 'user',
      content: docName ? `📄 Uploaded: **${docName}**` : text,
      rawContent: userContent,
    };

    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
    setLoading(true);

    try {
      const apiMessages = newMessages.map((m) => ({
        role: m.role,
        content: m.rawContent ?? m.content,
      }));

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: apiMessages }),
      });

      if (!res.ok) throw new Error('API error');
      const reader = res.body.getReader();
      const decoder = new TextDecoder();

      let assistantMsg = { role: 'assistant', content: '' };
      setMessages((prev) => [...prev, assistantMsg]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.text) {
                assistantMsg = {
                  ...assistantMsg,
                  content: assistantMsg.content + data.text,
                };
                setMessages((prev) => [
                  ...prev.slice(0, -1),
                  assistantMsg,
                ]);
              }
            } catch {}
          }
        }
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: '⚠️ Something went wrong. Please check your API key in `.env.local` and try again.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([]);
    setUploadedDoc(null);
    setDocText('');
    setMode('chat');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const isEmpty = messages.length === 0;

  return (
    <div className={styles.shell}>
      {/* ── Sidebar ── */}
      <aside className={styles.sidebar}>
        <div className={styles.logo}>
          <img src="/UniLogo.svg" alt="University of Oxford" className={styles.logoImg} />
          <div className={styles.logoText}>
            <div className={styles.logoTitle}>Lessons Learned</div>
            <div className={styles.logoSub}>PMO Intelligence</div>
          </div>
        </div>

        <div className={styles.sideStats}>
          <div className={styles.stat}><span className={styles.statNum}>327</span><span className={styles.statLabel}>Lessons</span></div>
          <div className={styles.statDivider} />
          <div className={styles.stat}><span className={styles.statNum}>41</span><span className={styles.statLabel}>Projects</span></div>
          <div className={styles.statDivider} />
          <div className={styles.stat}><span className={styles.statNum}>23</span><span className={styles.statLabel}>Categories</span></div>
        </div>

        <div className={styles.sideSection}>
          <div className={styles.sideSectionTitle}>How to use</div>
          <div className={styles.sideItem}>
            <span className={styles.sideIcon}>💬</span>
            <span>Describe your project and ask for relevant lessons</span>
          </div>
          <div className={styles.sideItem}>
            <span className={styles.sideIcon}>📄</span>
            <span>Upload a business case (.docx) for automatic analysis</span>
          </div>
          <div className={styles.sideItem}>
            <span className={styles.sideIcon}>🔍</span>
            <span>Ask follow-up questions to dig deeper into specific areas</span>
          </div>
        </div>

        <div className={styles.sideSection}>
          <div className={styles.sideSectionTitle}>Example questions</div>
          {STARTERS.slice(0, 2).map((s, i) => (
            <button
              key={i}
              className={styles.starterChip}
              onClick={() => { setInput(s); textareaRef.current?.focus(); }}
            >
              {s.slice(0, 72)}…
            </button>
          ))}
        </div>

        {messages.length > 0 && (
          <button className={styles.clearBtn} onClick={clearChat}>
            ↩ New conversation
          </button>
        )}
      </aside>

      {/* ── Main ── */}
      <main className={styles.main}>
        <div className={styles.messages}>
          {isEmpty ? (
            <div className={styles.welcome}>
              <h1 className={styles.welcomeTitle}>What's your project about?</h1>
              <p className={styles.welcomeSub}>
                Describe it below or upload your business case — I'll surface the most relevant lessons from 41 past Oxford projects.
              </p>
              <div className={styles.starters}>
                {STARTERS.map((s, i) => (
                  <button
                    key={i}
                    className={styles.starterCard}
                    onClick={() => setInput(s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, i) => (
              <Message key={i} msg={msg} />
            ))
          )}
          {loading && messages[messages.length - 1]?.role !== 'assistant' && (
            <div className={styles.thinking}>
              <span /><span /><span />
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* ── Input bar ── */}
        <div className={styles.inputBar}>
          {uploadedDoc && (
            <div className={styles.docPill}>
              <span>📄 {uploadedDoc}</span>
              <button onClick={() => { setUploadedDoc(null); setDocText(''); if (fileInputRef.current) fileInputRef.current.value = ''; }}>×</button>
            </div>
          )}
          <form className={styles.inputForm} onSubmit={sendMessage}>
            <textarea
              ref={textareaRef}
              className={styles.textarea}
              value={input}
              onChange={(e) => { setInput(e.target.value); autoResize(e.target); }}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(e); } }}
              placeholder="Describe your project, ask a question, or press the upload button…"
              rows={1}
              disabled={loading}
            />
            <div className={styles.inputActions}>
              <label className={styles.uploadBtn} title="Upload business case (.docx)">
                {docLoading ? <Spinner /> : '📎'}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".docx"
                  onChange={handleFileUpload}
                  style={{ display: 'none' }}
                />
              </label>
              <button
                className={styles.sendBtn}
                type="submit"
                disabled={!input.trim() || loading}
              >
                {loading ? <Spinner /> : '↑'}
              </button>
            </div>
          </form>
          <p className={styles.disclaimer}>
            Based on {327} lessons from {41} Oxford University projects · Not a substitute for professional PM judgement
          </p>
        </div>
      </main>
    </div>
  );
}

function Message({ msg }) {
  const isUser = msg.role === 'user';
  return (
    <div className={`${styles.message} ${isUser ? styles.messageUser : styles.messageAssistant}`}>
      {!isUser && <div className={styles.avatar}>LL</div>}
      <div className={styles.bubble}>
        <FormattedContent content={msg.content} isUser={isUser} />
      </div>
    </div>
  );
}

function FormattedContent({ content, isUser }) {
  if (isUser) return <p style={{ whiteSpace: 'pre-wrap' }}>{content}</p>;

  // Simple markdown-ish renderer
  const lines = content.split('\n');
  const elements = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (line.startsWith('### ')) {
      elements.push(<h3 key={i} className={styles.mdH3}>{line.slice(4)}</h3>);
    } else if (line.startsWith('## ')) {
      elements.push(<h2 key={i} className={styles.mdH2}>{line.slice(3)}</h2>);
    } else if (line.startsWith('**') && line.endsWith('**') && line.length > 4) {
      elements.push(<p key={i} className={styles.mdBold}>{line.slice(2, -2)}</p>);
    } else if (line.startsWith('- ') || line.startsWith('• ')) {
      const items = [];
      while (i < lines.length && (lines[i].startsWith('- ') || lines[i].startsWith('• '))) {
        items.push(<li key={i}>{renderInline(lines[i].slice(2))}</li>);
        i++;
      }
      elements.push(<ul key={`ul-${i}`} className={styles.mdUl}>{items}</ul>);
      continue;
    } else if (/^\d+\.\s/.test(line)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s/.test(lines[i])) {
        items.push(<li key={i}>{renderInline(lines[i].replace(/^\d+\.\s/, ''))}</li>);
        i++;
      }
      elements.push(<ol key={`ol-${i}`} className={styles.mdOl}>{items}</ol>);
      continue;
    } else if (line.trim() === '') {
      elements.push(<div key={i} className={styles.mdSpacer} />);
    } else {
      elements.push(<p key={i} className={styles.mdP}>{renderInline(line)}</p>);
    }
    i++;
  }
  return <div className={styles.mdContent}>{elements}</div>;
}

function renderInline(text) {
  // Bold **text**
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) =>
    part.startsWith('**') ? <strong key={i}>{part.slice(2, -2)}</strong> : part
  );
}

function Spinner() {
  return <span className={styles.spinner} />;
}
