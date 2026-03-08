import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { notesAPI, aiAPI } from '../api/endpoints';
import {
  ArrowLeft,
  Edit3,
  Trash2,
  Sparkles,
  MessageSquare,
  Brain,
  Loader2,
} from 'lucide-react';

export default function NoteViewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [note, setNote] = useState(null);
  const [loading, setLoading] = useState(true);
  const [summarizing, setSummarizing] = useState(false);

  useEffect(() => {
    notesAPI
      .get(id)
      .then((res) => setNote(res.data))
      .catch(() => navigate('/notes'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleDelete = async () => {
    if (!confirm('Delete this note? This action cannot be undone.')) return;
    await notesAPI.delete(id);
    navigate('/notes');
  };

  const handleSummarize = async () => {
    setSummarizing(true);
    try {
      const res = await aiAPI.summarize(id);
      setNote((prev) => ({ ...prev, summary: res.data.summary }));
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to generate summary');
    } finally {
      setSummarizing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!note) return null;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Back button */}
      <button
        onClick={() => navigate('/notes')}
        className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Notes
      </button>

      {/* Note Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{note.title}</h1>
          <div className="flex items-center gap-3 mt-2 text-sm text-gray-500">
            {note.subject && (
              <span className="rounded-full bg-primary-50 px-2.5 py-0.5 text-xs font-medium text-primary-700">
                {note.subject}
              </span>
            )}
            <span>Updated {new Date(note.updated_at).toLocaleDateString()}</span>
          </div>
          {note.tags && (
            <div className="flex gap-1.5 mt-2 flex-wrap">
              {note.tags.split(',').map((tag) => (
                <span
                  key={tag.trim()}
                  className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600"
                >
                  {tag.trim()}
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to={`/notes/${id}/edit`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            <Edit3 className="h-4 w-4" />
            Edit
          </Link>
          <Link
            to={`/chat?noteId=${id}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            <MessageSquare className="h-4 w-4" />
            Ask AI
          </Link>
          <Link
            to={`/quizzes?noteId=${id}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            <Brain className="h-4 w-4" />
            Quiz
          </Link>
          <button
            onClick={handleDelete}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </button>
        </div>
      </div>

      {/* AI Summary */}
      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-yellow-500" />
            AI Summary
          </h2>
          <button
            onClick={handleSummarize}
            disabled={summarizing}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-50"
          >
            {summarizing ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                {note.summary ? 'Regenerate' : 'Generate Summary'}
              </>
            )}
          </button>
        </div>
        {note.summary ? (
          <div className="prose text-gray-700">
            <ReactMarkdown>{note.summary}</ReactMarkdown>
          </div>
        ) : (
          <p className="text-gray-500 text-sm">
            Click "Generate Summary" to create an AI-powered summary of this note.
          </p>
        )}
      </div>

      {/* Note Content */}
      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Content</h2>
        <div className="prose text-gray-700 whitespace-pre-wrap">{note.content}</div>
      </div>
    </div>
  );
}
