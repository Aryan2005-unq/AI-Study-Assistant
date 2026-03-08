import { useState, useEffect, useRef } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { aiAPI, notesAPI } from '../api/endpoints';
import { Send, Plus, Trash2, Loader2, FileText, MessageSquare } from 'lucide-react';

export default function ChatPage() {
  const { sessionId } = useParams();
  const [searchParams] = useSearchParams();
  const noteIdFromUrl = searchParams.get('noteId');
  const navigate = useNavigate();

  const [sessions, setSessions] = useState([]);
  const [messages, setMessages] = useState([]);
  const [currentSessionId, setCurrentSessionId] = useState(sessionId || null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [notes, setNotes] = useState([]);
  const [selectedNoteId, setSelectedNoteId] = useState(noteIdFromUrl || '');
  const messagesEndRef = useRef(null);

  // Load sessions and notes on mount
  useEffect(() => {
    aiAPI.listSessions().then((res) => setSessions(res.data)).catch(() => {});
    notesAPI.list({ page: 1, page_size: 100 }).then((res) => setNotes(res.data.notes)).catch(() => {});
  }, []);

  // Load session messages when session changes
  useEffect(() => {
    if (currentSessionId) {
      aiAPI
        .getSession(currentSessionId)
        .then((res) => {
          setMessages(res.data.messages || []);
          if (res.data.note_id) setSelectedNoteId(res.data.note_id);
        })
        .catch(() => setMessages([]));
    } else {
      setMessages([]);
    }
  }, [currentSessionId]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Sync URL param
  useEffect(() => {
    if (sessionId) setCurrentSessionId(sessionId);
  }, [sessionId]);

  const handleSend = async () => {
    if (!input.trim() || sending) return;
    const userMessage = input.trim();
    setInput('');
    setSending(true);

    // Optimistic UI
    setMessages((prev) => [...prev, { id: 'temp', role: 'user', content: userMessage }]);

    try {
      const res = await aiAPI.chat({
        message: userMessage,
        session_id: currentSessionId || undefined,
        note_id: selectedNoteId || undefined,
      });

      setCurrentSessionId(res.data.session_id);
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== 'temp'),
        { id: `user-${Date.now()}`, role: 'user', content: userMessage },
        { id: `ai-${Date.now()}`, role: 'assistant', content: res.data.message },
      ]);

      // Refresh sessions
      aiAPI.listSessions().then((r) => setSessions(r.data)).catch(() => {});

      // Update URL
      if (!currentSessionId) {
        navigate(`/chat/${res.data.session_id}`, { replace: true });
      }
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== 'temp'));
      alert(err.response?.data?.detail || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const startNewChat = () => {
    setCurrentSessionId(null);
    setMessages([]);
    setSelectedNoteId('');
    navigate('/chat');
  };

  const deleteSession = async (sid, e) => {
    e.stopPropagation();
    await aiAPI.deleteSession(sid);
    setSessions((prev) => prev.filter((s) => s.id !== sid));
    if (currentSessionId === sid) startNewChat();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex h-[calc(100vh-7rem)] lg:h-[calc(100vh-4rem)] max-w-6xl mx-auto gap-4">
      {/* Sidebar - Sessions */}
      <div className="hidden md:flex w-64 flex-col rounded-xl border border-gray-200 bg-white">
        <div className="p-3 border-b">
          <button
            onClick={startNewChat}
            className="flex w-full items-center gap-2 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            <Plus className="h-4 w-4" />
            New Chat
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {sessions.map((s) => (
            <div
              key={s.id}
              onClick={() => {
                setCurrentSessionId(s.id);
                navigate(`/chat/${s.id}`);
              }}
              className={`group flex items-center justify-between rounded-lg px-3 py-2 text-sm cursor-pointer transition-colors ${
                currentSessionId === s.id
                  ? 'bg-primary-50 text-primary-700'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <span className="truncate flex-1">{s.title}</span>
              <button
                onClick={(e) => deleteSession(s.id, e)}
                className="opacity-0 group-hover:opacity-100 p-0.5 text-gray-400 hover:text-red-500"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Chat area */}
      <div className="flex flex-1 flex-col rounded-xl border border-gray-200 bg-white overflow-hidden">
        {/* Note selector */}
        <div className="flex items-center gap-3 border-b px-4 py-3">
          <FileText className="h-4 w-4 text-gray-400" />
          <select
            value={selectedNoteId}
            onChange={(e) => setSelectedNoteId(e.target.value)}
            className="flex-1 rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:border-primary-500 focus:outline-none"
          >
            <option value="">General chat (no note context)</option>
            {notes.map((n) => (
              <option key={n.id} value={n.id}>
                {n.title}
              </option>
            ))}
          </select>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <MessageSquare className="h-12 w-12 text-gray-300" />
              <p className="mt-4 text-lg font-medium text-gray-600">Start a conversation</p>
              <p className="mt-1 text-sm text-gray-400 max-w-sm">
                Ask questions about your study notes, get explanations, or just chat with the AI assistant.
              </p>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm ${
                    msg.role === 'user'
                      ? 'bg-primary-600 text-white'
                      : 'bg-gray-100 text-gray-800'
                  }`}
                >
                  {msg.role === 'assistant' ? (
                    <div className="prose prose-sm">
                      <ReactMarkdown>{msg.content}</ReactMarkdown>
                    </div>
                  ) : (
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  )}
                </div>
              </div>
            ))
          )}
          {sending && (
            <div className="flex justify-start">
              <div className="rounded-2xl bg-gray-100 px-4 py-3">
                <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="border-t p-4">
          <div className="flex items-end gap-2">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type your message..."
              rows={1}
              className="flex-1 resize-none rounded-xl border border-gray-300 px-4 py-2.5 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              style={{ maxHeight: '120px' }}
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || sending}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-600 text-white hover:bg-primary-700 disabled:opacity-50 transition-colors"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
