import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

function CandidateTestPage() {
  const { candidateTestId } = useParams(); // get the ID from URL
  const [testData, setTestData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [answers, setAnswers] = useState({});

  useEffect(() => {
    async function fetchTest() {
      try {
        const res = await fetch(`http://localhost:5000/api/candidate-tests/${candidateTestId}`);
        const data = await res.json();
        setTestData(data);
        setLoading(false);
      } catch (err) {
        console.error("Error fetching candidate test:", err);
      }
    }
    fetchTest();
  }, [candidateTestId]);

  function handleAnswerChange(qId, value) {
    setAnswers(prev => ({ ...prev, [qId]: value }));
  }

  async function handleSubmit() {
    try {
      const res = await fetch(`http://localhost:5000/api/candidate-tests/${candidateTestId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      const result = await res.json();
      alert("✅ Test submitted! Thank you.");
      console.log(result);
    } catch (err) {
      console.error("Error submitting test:", err);
    }
  }

  if (loading) return <p>Loading test...</p>;

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Candidate Test</h1>
      <p className="mb-6">Test: {testData?.testId?.title}</p>

      {testData?.testId?.selectedQuestions.map((q, index) => (
        <div key={q._id} className="mb-4 p-4 border rounded">
          <p className="font-medium mb-2">
            {index + 1}. {q.text}
          </p>

          <input
            type="text"
            placeholder="Your answer"
            className="border p-2 w-full"
            value={answers[q._id] || ""}
            onChange={(e) => handleAnswerChange(q._id, e.target.value)}
          />
        </div>
      ))}

      <button
        onClick={handleSubmit}
        className="bg-blue-500 text-white px-4 py-2 rounded"
      >
        Submit Test
      </button>
    </div>
  );
}

export default CandidateTestPage;
