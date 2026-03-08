import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { quizAPI, notesAPI } from '../api/endpoints';
import { Brain, Loader2, Trophy } from 'lucide-react';

export default function QuizPage() {
  const [searchParams] = useSearchParams();
  const noteIdFromUrl = searchParams.get('noteId');

  const [quizzes, setQuizzes] = useState([]);
  const [notes, setNotes] = useState([]);
  const [selectedNoteId, setSelectedNoteId] = useState(noteIdFromUrl || '');
  const [numQuestions, setNumQuestions] = useState(5);
  const [generating, setGenerating] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      quizAPI.list(),
      notesAPI.list({ page: 1, page_size: 100 }),
    ]).then(([qRes, nRes]) => {
      setQuizzes(qRes.data);
      setNotes(nRes.data.notes);
    }).catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleGenerate = async () => {
    if (!selectedNoteId) return alert('Please select a note first');
    setGenerating(true);
    try {
      const res = await quizAPI.generate({
        note_id: selectedNoteId,
        num_questions: numQuestions,
      });
      setQuizzes((prev) => [res.data, ...prev]);
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to generate quiz');
    } finally {
      setGenerating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Quizzes</h1>
        <p className="text-gray-600 mt-1">Generate AI-powered quizzes from your notes to test your knowledge.</p>
      </div>

      {/* Generate Quiz */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 space-y-4">
        <h2 className="text-lg font-semibold text-gray-900">Generate New Quiz</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Select Note</label>
            <select
              value={selectedNoteId}
              onChange={(e) => setSelectedNoteId(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            >
              <option value="">Choose a note...</option>
              {notes.map((n) => (
                <option key={n.id} value={n.id}>{n.title}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Questions</label>
            <select
              value={numQuestions}
              onChange={(e) => setNumQuestions(Number(e.target.value))}
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            >
              {[3, 5, 10, 15, 20].map((n) => (
                <option key={n} value={n}>{n} questions</option>
              ))}
            </select>
          </div>
        </div>
        <button
          onClick={handleGenerate}
          disabled={generating || !selectedNoteId}
          className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-5 py-2.5 font-medium text-white hover:bg-primary-700 disabled:opacity-50 transition-colors"
        >
          {generating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Brain className="h-4 w-4" />
              Generate Quiz
            </>
          )}
        </button>
      </div>

      {/* Quiz List */}
      {quizzes.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-12 text-center">
          <Brain className="mx-auto h-12 w-12 text-gray-400" />
          <p className="mt-4 text-lg text-gray-600">No quizzes yet</p>
          <p className="text-sm text-gray-400 mt-1">Generate your first quiz from a study note above.</p>
        </div>
      ) : (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-gray-900">Your Quizzes</h2>
          {quizzes.map((quiz) => (
            <Link
              key={quiz.id}
              to={`/quizzes/${quiz.id}`}
              className="flex items-center justify-between rounded-xl border border-gray-200 bg-white px-5 py-4 hover:shadow-md transition-shadow"
            >
              <div>
                <p className="font-medium text-gray-900">{quiz.title}</p>
                <p className="text-sm text-gray-500 mt-0.5">
                  {quiz.total_questions} questions · {new Date(quiz.created_at).toLocaleDateString()}
                </p>
              </div>
              {quiz.score !== null && quiz.score !== undefined ? (
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Trophy className="h-4 w-4 text-yellow-500" />
                  <span className="text-gray-700">
                    {quiz.score}/{quiz.total_questions} ({Math.round((quiz.score / quiz.total_questions) * 100)}%)
                  </span>
                </div>
              ) : (
                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                  Not taken
                </span>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
