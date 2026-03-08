import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { notesAPI, quizAPI, aiAPI } from '../api/endpoints';
import { FileText, Brain, MessageSquare, Plus, TrendingUp } from 'lucide-react';

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ notes: 0, quizzes: 0, sessions: 0 });
  const [recentNotes, setRecentNotes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [notesRes, quizzesRes, sessionsRes] = await Promise.all([
          notesAPI.list({ page: 1, page_size: 5 }),
          quizAPI.list(),
          aiAPI.listSessions(),
        ]);
        setStats({
          notes: notesRes.data.total,
          quizzes: quizzesRes.data.length,
          sessions: sessionsRes.data.length,
        });
        setRecentNotes(notesRes.data.notes);
      } catch {
        // Graceful fallback
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Welcome */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome back, {user?.full_name || user?.username}!
        </h1>
        <p className="text-gray-600 mt-1">Here's an overview of your study activity.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard icon={FileText} label="Study Notes" value={stats.notes} color="blue" />
        <StatCard icon={Brain} label="Quizzes Taken" value={stats.quizzes} color="purple" />
        <StatCard icon={MessageSquare} label="AI Chats" value={stats.sessions} color="green" />
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Link
            to="/notes/new"
            className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-5 hover:shadow-md transition-shadow"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
              <Plus className="h-5 w-5" />
            </div>
            <div>
              <p className="font-medium text-gray-900">New Note</p>
              <p className="text-sm text-gray-500">Upload study material</p>
            </div>
          </Link>
          <Link
            to="/chat"
            className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-5 hover:shadow-md transition-shadow"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-100 text-green-600">
              <MessageSquare className="h-5 w-5" />
            </div>
            <div>
              <p className="font-medium text-gray-900">AI Chat</p>
              <p className="text-sm text-gray-500">Ask questions about notes</p>
            </div>
          </Link>
          <Link
            to="/quizzes"
            className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-5 hover:shadow-md transition-shadow"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-100 text-purple-600">
              <Brain className="h-5 w-5" />
            </div>
            <div>
              <p className="font-medium text-gray-900">Generate Quiz</p>
              <p className="text-sm text-gray-500">Test your knowledge</p>
            </div>
          </Link>
        </div>
      </div>

      {/* Recent Notes */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Recent Notes</h2>
          <Link to="/notes" className="text-sm font-medium text-primary-600 hover:text-primary-700">
            View all →
          </Link>
        </div>
        {recentNotes.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center">
            <FileText className="mx-auto h-10 w-10 text-gray-400" />
            <p className="mt-3 text-gray-600">No notes yet. Create your first study note!</p>
            <Link
              to="/notes/new"
              className="mt-4 inline-block rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700"
            >
              Create Note
            </Link>
          </div>
        ) : (
          <div className="grid gap-3">
            {recentNotes.map((note) => (
              <Link
                key={note.id}
                to={`/notes/${note.id}`}
                className="flex items-center justify-between rounded-xl border border-gray-200 bg-white px-5 py-4 hover:shadow-md transition-shadow"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-gray-900 truncate">{note.title}</p>
                  <p className="text-sm text-gray-500 mt-0.5">
                    {note.subject && <span className="text-primary-600">{note.subject}</span>}
                    {note.subject && ' · '}
                    {new Date(note.updated_at).toLocaleDateString()}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color }) {
  const colors = {
    blue: 'bg-blue-100 text-blue-600',
    purple: 'bg-purple-100 text-purple-600',
    green: 'bg-green-100 text-green-600',
  };
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      <div className="flex items-center gap-3">
        <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${colors[color]}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          <p className="text-sm text-gray-500">{label}</p>
        </div>
      </div>
    </div>
  );
}
