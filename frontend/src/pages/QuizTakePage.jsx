import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { quizAPI } from '../api/endpoints';
import { ArrowLeft, CheckCircle, XCircle, Trophy, Loader2 } from 'lucide-react';

export default function QuizTakePage() {
  const { quizId } = useParams();
  const navigate = useNavigate();

  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [results, setResults] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    quizAPI
      .get(quizId)
      .then((res) => setQuiz(res.data))
      .catch(() => navigate('/quizzes'))
      .finally(() => setLoading(false));
  }, [quizId]);

  const handleSelect = (questionId, option) => {
    setAnswers((prev) => ({ ...prev, [questionId]: option }));
  };

  const handleSubmit = async () => {
    if (Object.keys(answers).length < quiz.questions.length) {
      if (!confirm('You haven\'t answered all questions. Submit anyway?')) return;
    }
    setSubmitting(true);
    try {
      const res = await quizAPI.submit(quizId, {
        answers: Object.entries(answers).map(([question_id, selected_answer]) => ({
          question_id,
          selected_answer,
        })),
      });
      setResults(res.data);
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to submit quiz');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!quiz) return null;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <button
        onClick={() => navigate('/quizzes')}
        className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Quizzes
      </button>

      <div>
        <h1 className="text-2xl font-bold text-gray-900">{quiz.title}</h1>
        <p className="text-gray-600 mt-1">{quiz.total_questions} questions</p>
      </div>

      {/* Results Summary */}
      {results && (
        <div className="rounded-xl bg-gradient-to-r from-primary-500 to-blue-600 p-6 text-white">
          <div className="flex items-center gap-3">
            <Trophy className="h-8 w-8" />
            <div>
              <p className="text-2xl font-bold">
                {results.score}/{results.total_questions} ({results.percentage}%)
              </p>
              <p className="text-primary-100">
                {results.percentage >= 80
                  ? 'Excellent work!'
                  : results.percentage >= 60
                  ? 'Good job! Keep studying.'
                  : 'Keep practicing, you\'ll improve!'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Questions */}
      <div className="space-y-6">
        {(results ? results.results : quiz.questions)
          .sort((a, b) => (a.order || 0) - (b.order || 0))
          .map((item, idx) => {
            const question = results ? item : item;
            const questionId = results ? item.question_id : item.id;
            const questionText = results ? item.question_text : item.question_text;
            const options = results
              ? { A: '', B: '', C: '', D: '' } // placeholder for results
              : item.options;

            return (
              <div
                key={questionId}
                className="rounded-xl border border-gray-200 bg-white p-6"
              >
                <p className="font-medium text-gray-900 mb-4">
                  <span className="text-primary-600 mr-2">Q{idx + 1}.</span>
                  {questionText}
                </p>
                <div className="space-y-2">
                  {results ? (
                    // Show results
                    <>
                      <div className="flex items-center gap-3 text-sm">
                        {item.is_correct ? (
                          <CheckCircle className="h-5 w-5 text-green-500" />
                        ) : (
                          <XCircle className="h-5 w-5 text-red-500" />
                        )}
                        <span className={item.is_correct ? 'text-green-700' : 'text-red-700'}>
                          Your answer: {item.selected_answer || 'Not answered'}
                        </span>
                      </div>
                      {!item.is_correct && (
                        <p className="text-sm text-gray-600 ml-8">
                          Correct answer: <span className="font-medium">{item.correct_answer}</span>
                        </p>
                      )}
                      {item.explanation && (
                        <p className="text-sm text-gray-500 ml-8 mt-1 italic">
                          {item.explanation}
                        </p>
                      )}
                    </>
                  ) : (
                    // Show answer options
                    Object.entries(options).map(([key, value]) => (
                      <button
                        key={key}
                        onClick={() => handleSelect(questionId, key)}
                        className={`flex w-full items-center gap-3 rounded-lg border px-4 py-3 text-left text-sm transition-colors ${
                          answers[questionId] === key
                            ? 'border-primary-500 bg-primary-50 text-primary-700'
                            : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                        }`}
                      >
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                            answers[questionId] === key
                              ? 'bg-primary-600 text-white'
                              : 'bg-gray-200 text-gray-600'
                          }`}
                        >
                          {key}
                        </span>
                        {value}
                      </button>
                    ))
                  )}
                </div>
              </div>
            );
          })}
      </div>

      {/* Submit */}
      {!results && (
        <div className="flex justify-end">
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-6 py-2.5 font-medium text-white hover:bg-primary-700 disabled:opacity-50 transition-colors"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Submitting...
              </>
            ) : (
              'Submit Answers'
            )}
          </button>
        </div>
      )}

      {/* Retake */}
      {results && (
        <div className="flex justify-center gap-4">
          <button
            onClick={() => navigate('/quizzes')}
            className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Back to Quizzes
          </button>
          <button
            onClick={() => {
              setResults(null);
              setAnswers({});
            }}
            className="rounded-lg bg-primary-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-primary-700"
          >
            Retake Quiz
          </button>
        </div>
      )}
    </div>
  );
}
