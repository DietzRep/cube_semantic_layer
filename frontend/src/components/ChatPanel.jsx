// frontend/src/components/ChatPanel.jsx
// Slide-in AI chat panel for the supplier portal.
//
// Messages are typed events streamed via SSE from the chat_service:
//   text_delta → append to current assistant bubble
//   chart      → render inline <ReactECharts> inside the bubble
//   done       → unlock input
//
// The supplier's Cube JWT is sent with every message so the chat service
// can query Cube with proper RLS — supplier only sees their own data.
//
// Layer: frontend / components

import React, { useState, useRef, useEffect } from 'react';
import ReactECharts from 'echarts-for-react';

// ── Styles ─────────────────────────────────────────────────────────────────────

const s = {
  overlay: {
    position: 'fixed',
    inset: 0,
    background: 'rgba(0,0,0,0.18)',
    zIndex: 40,
    backdropFilter: 'blur(2px)',
  },
  panel: {
    position: 'fixed',
    top: 0,
    right: 0,
    bottom: 0,
    width: 440,
    background: '#fff',
    borderLeft: '1px solid #e5e7eb',
    display: 'flex',
    flexDirection: 'column',
    zIndex: 50,
    boxShadow: '-4px 0 24px rgba(0,0,0,0.10)',
    fontFamily: 'system-ui, -apple-system, sans-serif',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '14px 18px',
    borderBottom: '1px solid #f0f0f0',
    background: '#fafafa',
  },
  headerLeft: { display: 'flex', alignItems: 'center', gap: 8 },
  aiDot: {
    width: 28,
    height: 28,
    borderRadius: 8,
    background: 'linear-gradient(135deg, #6366f1, #06b6d4)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 14,
  },
  headerTitle: { fontSize: 14, fontWeight: 700, color: '#1a1a2e' },
  headerSub: { fontSize: 11, color: '#999', marginTop: 1 },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 6,
    border: '1px solid #e5e7eb',
    background: '#fff',
    cursor: 'pointer',
    fontSize: 16,
    color: '#666',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  messages: {
    flex: 1,
    overflowY: 'auto',
    padding: '16px 14px',
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  emptyState: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    color: '#bbb',
    padding: 24,
    textAlign: 'center',
  },
  emptyIcon: { fontSize: 32, marginBottom: 4 },
  emptyTitle: { fontSize: 14, fontWeight: 600, color: '#999' },
  emptyHints: { fontSize: 12, color: '#bbb', lineHeight: 1.8 },
  userBubble: {
    alignSelf: 'flex-end',
    maxWidth: '80%',
    background: 'linear-gradient(135deg, #4f46e5, #0891b2)',
    color: '#fff',
    borderRadius: '12px 12px 2px 12px',
    padding: '9px 13px',
    fontSize: 13,
    lineHeight: 1.5,
  },
  assistantBubble: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    width: '100%',
  },
  assistantInner: {
    background: '#f8f8fb',
    border: '1px solid #ebebeb',
    borderRadius: '2px 12px 12px 12px',
    padding: '10px 13px',
    fontSize: 13,
    lineHeight: 1.6,
    color: '#333',
  },
  assistantText: { margin: 0, whiteSpace: 'pre-wrap' },
  chartWrap: {
    marginTop: 10,
    borderRadius: 8,
    overflow: 'hidden',
    border: '1px solid #ebebeb',
    background: '#fff',
    position: 'relative',
  },
  expandBtn: {
    position: 'absolute',
    top: 6,
    right: 6,
    padding: '2px 8px',
    borderRadius: 4,
    border: '1px solid #e0e0e0',
    background: 'rgba(255,255,255,0.92)',
    fontSize: 11,
    color: '#666',
    cursor: 'pointer',
    zIndex: 2,
    backdropFilter: 'blur(2px)',
  },
  lightbox: {
    position: 'fixed',
    inset: 0,
    background: 'rgba(0,0,0,0.6)',
    zIndex: 200,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backdropFilter: 'blur(3px)',
  },
  lightboxInner: {
    background: '#fff',
    borderRadius: 12,
    padding: '16px',
    width: 'min(90vw, 860px)',
    maxHeight: '90vh',
    overflowY: 'auto',
    position: 'relative',
    boxShadow: '0 24px 64px rgba(0,0,0,0.4)',
  },
  lightboxClose: {
    position: 'absolute',
    top: 10,
    right: 12,
    background: 'none',
    border: 'none',
    fontSize: 20,
    cursor: 'pointer',
    color: '#888',
    lineHeight: 1,
  },
  typingDot: {
    display: 'inline-block',
    width: 6,
    height: 6,
    borderRadius: '50%',
    background: '#aaa',
    margin: '0 2px',
    animation: 'bounce 1.2s infinite',
  },
  inputRow: {
    display: 'flex',
    gap: 8,
    padding: '12px 14px',
    borderTop: '1px solid #f0f0f0',
    background: '#fff',
  },
  input: {
    flex: 1,
    padding: '9px 12px',
    borderRadius: 8,
    border: '1.5px solid #e5e7eb',
    fontSize: 13,
    outline: 'none',
    resize: 'none',
    fontFamily: 'inherit',
    lineHeight: 1.5,
    maxHeight: 100,
  },
  sendBtn: {
    padding: '9px 14px',
    borderRadius: 8,
    border: 'none',
    background: 'linear-gradient(135deg, #4f46e5, #0891b2)',
    color: '#fff',
    fontSize: 13,
    fontWeight: 600,
    cursor: 'pointer',
    flexShrink: 0,
    transition: 'opacity 0.15s',
  },
  sendBtnDisabled: { opacity: 0.45, cursor: 'not-allowed' },
};

// ── Helpers ────────────────────────────────────────────────────────────────────

/** Parse SSE stream from a fetch() ReadableStream into typed event objects */
async function* parseSSE(response) {
  const reader  = response.body.getReader();
  const decoder = new TextDecoder();
  let   buffer  = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop(); // keep incomplete line in buffer
    for (const line of lines) {
      if (line.startsWith('data: ')) {
        try {
          yield JSON.parse(line.slice(6));
        } catch {
          // skip malformed lines
        }
      }
    }
  }
}

// ── Component ──────────────────────────────────────────────────────────────────

export default function ChatPanel({ cubeToken, isOpen, onClose }) {
  const [messages,      setMessages]      = useState([]);
  const [input,         setInput]         = useState('');
  const [isStreaming,   setIsStreaming]   = useState(false);
  const [expandedChart, setExpandedChart] = useState(null); // ECharts option to show fullscreen
  const bottomRef = useRef(null);

  // Auto-scroll to bottom on new content
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (!isOpen) return null;

  // ── Lightbox (chart fullscreen) ────────────────────────────────────────────
  const lightbox = expandedChart ? (
    <div style={s.lightbox} onClick={() => setExpandedChart(null)}>
      <div style={s.lightboxInner} onClick={e => e.stopPropagation()}>
        <button style={s.lightboxClose} onClick={() => setExpandedChart(null)}>✕</button>
        <ReactECharts
          option={expandedChart}
          style={{ height: Math.max((expandedChart._height ?? 250) * 1.8, 400) }}
          opts={{ renderer: 'canvas' }}
        />
      </div>
    </div>
  ) : null;

  // Build the history array for the chat service (only user + assistant roles)
  function buildHistory() {
    const history = [];
    for (const msg of messages) {
      if (msg.role === 'user') {
        history.push({ role: 'user', content: msg.text });
      } else if (msg.role === 'assistant') {
        const text = msg.content
          .filter((c) => c.type === 'text')
          .map((c) => c.text)
          .join('');
        if (text) history.push({ role: 'assistant', content: text });
      }
    }
    return history;
  }

  async function handleSend() {
    const text = input.trim();
    if (!text || isStreaming) return;

    // Append user message
    const userMsg = { role: 'user', text };
    const history = buildHistory();
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsStreaming(true);

    // Placeholder assistant message to stream into
    const assistantId = Date.now();
    setMessages((prev) => [
      ...prev,
      { role: 'assistant', id: assistantId, content: [], streaming: true },
    ]);

    try {
      const response = await fetch('/api/chat', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ message: text, cube_token: cubeToken, history }),
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({ detail: response.statusText }));
        throw new Error(err.detail || 'Chat service error');
      }

      // Stream SSE events into the assistant bubble
      for await (const event of parseSSE(response)) {
        if (event.type === 'text_delta') {
          setMessages((prev) =>
            prev.map((m) => {
              if (m.id !== assistantId) return m;
              const content = [...m.content];
              const last    = content[content.length - 1];
              if (last?.type === 'text') {
                // Append to existing text node
                return { ...m, content: [...content.slice(0, -1), { type: 'text', text: last.text + event.content }] };
              }
              return { ...m, content: [...content, { type: 'text', text: event.content }] };
            })
          );
        } else if (event.type === 'chart') {
          setMessages((prev) =>
            prev.map((m) =>
              m.id !== assistantId
                ? m
                : { ...m, content: [...m.content, { type: 'chart', option: event.option }] }
            )
          );
        } else if (event.type === 'done') {
          break;
        }
      }
    } catch (err) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id !== assistantId
            ? m
            : { ...m, content: [{ type: 'text', text: `Error: ${err.message}` }] }
        )
      );
    } finally {
      setMessages((prev) =>
        prev.map((m) => (m.id === assistantId ? { ...m, streaming: false } : m))
      );
      setIsStreaming(false);
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  return (
    <>
      {/* Lightbox */}
      {lightbox}

      {/* Backdrop */}
      <div style={s.overlay} onClick={onClose} />

      {/* Panel */}
      <div style={s.panel}>
        {/* Header */}
        <div style={s.header}>
          <div style={s.headerLeft}>
            <div style={s.aiDot}>✦</div>
            <div>
              <div style={s.headerTitle}>AI Assistant</div>
              <div style={s.headerSub}>Ask questions about your data</div>
            </div>
          </div>
          <button style={s.closeBtn} onClick={onClose}>✕</button>
        </div>

        {/* Messages */}
        <div style={s.messages}>
          {messages.length === 0 && (
            <div style={s.emptyState}>
              <div style={s.emptyIcon}>✦</div>
              <div style={s.emptyTitle}>Ask anything about your data</div>
              <div style={s.emptyHints}>
                "What was my best month this year?"<br />
                "Show me my top 5 products by revenue"<br />
                "How is my fulfillment rate trending?"<br />
                "Which customer segment spends the most?"
              </div>
            </div>
          )}

          {messages.map((msg, i) =>
            msg.role === 'user' ? (
              <div key={i} style={s.userBubble}>{msg.text}</div>
            ) : (
              <div key={msg.id ?? i} style={s.assistantBubble}>
                <div style={s.assistantInner}>
                  {msg.content.length === 0 && msg.streaming && (
                    <span style={{ color: '#aaa', fontSize: 12 }}>Thinking…</span>
                  )}
                  {msg.content.map((item, j) =>
                    item.type === 'text' ? (
                      <p key={j} style={s.assistantText}>{item.text}</p>
                    ) : (
                      <div key={j} style={s.chartWrap}>
                        <button
                          style={s.expandBtn}
                          onClick={() => setExpandedChart(item.option)}
                        >
                          ⛶ Expand
                        </button>
                        <ReactECharts
                          option={item.option}
                          style={{ height: item.option._height ?? 250 }}
                          opts={{ renderer: 'canvas' }}
                        />
                      </div>
                    )
                  )}
                </div>
              </div>
            )
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div style={s.inputRow}>
          <textarea
            style={s.input}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about your orders, products, customers…"
            rows={1}
            disabled={isStreaming}
          />
          <button
            style={{ ...s.sendBtn, ...(isStreaming || !input.trim() ? s.sendBtnDisabled : {}) }}
            onClick={handleSend}
            disabled={isStreaming || !input.trim()}
          >
            {isStreaming ? '…' : '↑'}
          </button>
        </div>
      </div>
    </>
  );
}
