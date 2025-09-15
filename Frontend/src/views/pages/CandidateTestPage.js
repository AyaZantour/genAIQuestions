import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";
import {
  CCard,
  CCardHeader,
  CCardBody,
  CCardFooter,
  CProgress,
  CButton,
  CAlert,
} from "@coreui/react";

const CandidateTestPage = () => {
  const { candidateTestId } = useParams();
  const [candidateTest, setCandidateTest] = useState(null);
  const [test, setTest] = useState(null);
  const [answers, setAnswers] = useState({});
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [alert, setAlert] = useState({ show: false, color: "", message: "" });

  // Fetch candidateTest + test
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const { data: ct } = await axios.get(
          `http://localhost:5000/api/candidate-tests/${candidateTestId}`
        );
        setCandidateTest(ct);
        setTest(ct.testId);

        if (ct.status === "completed") {
  setSubmitted(true);
  setAlert({
    show: true,
    color: "success",
    message:
<>
      ✅ Votre test a été soumis avec succès.<br />
      Merci pour votre temps.<br />
      Veuillez attendre le retour de l’équipe RH.
    </>  });
}


        if (ct.testId?.totalTime) setTimeLeft(Math.floor(ct.testId.totalTime * 60));

        setLoading(false);
      } catch (err) {
        console.error("Error fetching test:", err);
        setError("Impossible de charger le test.");
        setLoading(false);
      }
    };
    fetchData();
  }, [candidateTestId]);

  // Timer countdown
  useEffect(() => {
    if (timeLeft <= 0 || submitted) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft, submitted]);

  // Auto-hide alerts after 3 seconds
  // Auto-hide only warnings/errors after 3 seconds
useEffect(() => {
  if (alert.show && alert.color !== "success") {
    const timeout = setTimeout(
      () => setAlert({ show: false, color: "", message: "" }),
      5000
    );
    return () => clearTimeout(timeout);
  }
}, [alert.show, alert.color]);

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, "0");
    const s = (seconds % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const handleAnswerChange = (questionId, value, multiple = false) => {
    if (submitted) return;
    setAnswers((prev) => {
      if (multiple) {
        const prevAnswers = prev[questionId] || [];
        if (prevAnswers.includes(value)) {
          return { ...prev, [questionId]: prevAnswers.filter((a) => a !== value) };
        } else {
          return { ...prev, [questionId]: [...prevAnswers, value] };
        }
      } else {
        return { ...prev, [questionId]: value };
      }
    });
  };

  const handleNext = () => {
    if (currentQIndex < test.selectedQuestions.length - 1) setCurrentQIndex(currentQIndex + 1);
  };

  const handlePrev = () => {
    if (currentQIndex > 0) setCurrentQIndex(currentQIndex - 1);
  };

  const handleSubmit = async () => {
    if (!test || submitted) return;

    setAlert({ show: false, color: "", message: "" });

    // Validate all answers
    for (const q of test.selectedQuestions) {
      const ans = answers[q._id];

      if ((q.type === "libre" || q.type === "code") && (!ans || ans.trim() === "")) {
        setAlert({
          show: true,
          color: "warning",
          message: `⚠️ La question "${q.text}" nécessite une réponse.`,
        });
        return;
      }

      if ((q.type === "qcm_radio" || q.type === "vf") && !ans) {
        setAlert({
          show: true,
          color: "warning",
          message: `⚠️ Veuillez sélectionner une option pour la question "${q.text}".`,
        });
        return;
      }

      if (q.type === "qcm_checkbox" && (!ans || ans.length === 0)) {
        setAlert({
          show: true,
          color: "warning",
          message: `⚠️ Veuillez sélectionner au moins une option pour la question "${q.text}".`,
        });
        return;
      }
    }

    try {
      const payload = Object.entries(answers).map(([questionId, ans]) => ({
        questionId,
        answer: ans,
      }));

      await axios.post(
        `http://localhost:5000/api/candidate-tests/${candidateTestId}/submit`,
        { answers: payload }
      );
/*
      setAlert({
        show: true,
        color: "success",
        message:
          "✅ Votre test a été soumis avec succès. Merci pour votre temps. \n Veuillez attendre le retour de l’équipe RH.",
      }); */
      setSubmitted(true);
    } catch (err) {
      console.error("Error submitting test:", err);
      setAlert({
        show: true,
        color: "danger",
        message: "❌ Une erreur est survenue. Veuillez contacter le support.",
      });
    }
  };

  if (loading) return <p>⏳ Chargement du test...</p>;
  if (error) return <p className="text-danger">{error}</p>;
  if (!test) return <p>Aucun test trouvé.</p>;

  if (submitted) {
    return (
      <div className="d-flex justify-content-center align-items-center vh-100">
        <CCard className="shadow-lg p-4 text-center" style={{ maxWidth: "600px", width: "100%" }}>
          {alert.show && <CAlert color={alert.color}>{alert.message}</CAlert>}
        </CCard>
      </div>
    );
  }

  const q = test.selectedQuestions[currentQIndex];
  const type = q.type?.toLowerCase();
  const progress = ((currentQIndex + 1) / test.selectedQuestions.length) * 100;

  return (
    <div className="d-flex justify-content-center align-items-center vh-100">
      <CCard className="shadow-lg p-4" style={{ maxWidth: "700px", width: "100%" }}>
        <CCardHeader>
          <h5>{test.title}</h5>
          {test.totalTime && (
            <div className="d-flex justify-content-between align-items-center mt-2">
              <span>
                ⏱ Temps restant : <b>{formatTime(timeLeft)}</b>
              </span>
              <CProgress value={progress} height="10px" className="flex-grow-1 ms-3" />
            </div>
          )}
        </CCardHeader>

        <CCardBody>
          {alert.show && <CAlert color={alert.color}>{alert.message}</CAlert>}

          <div className="mb-3">
            <p>
              <b>
                {currentQIndex + 1}. {q.text}
              </b>
            </p>

            {/* QCM single choice */}
            {type === "qcm_radio" &&
              q.options?.map((opt, i) => (
                <div key={i} className="form-check">
                  <input
                    className="form-check-input"
                    type="radio"
                    name={q._id}
                    value={opt}
                    checked={answers[q._id] === opt}
                    onChange={(e) => handleAnswerChange(q._id, e.target.value)}
                  />
                  <label className="form-check-label">{opt}</label>
                </div>
              ))}

            {/* QCM multiple choice */}
            {type === "qcm_checkbox" &&
              q.options?.map((opt, i) => (
                <div key={i} className="form-check">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    name={`${q._id}-${i}`}
                    value={opt}
                    checked={answers[q._id]?.includes(opt) || false}
                    onChange={(e) => handleAnswerChange(q._id, e.target.value, true)}
                  />
                  <label className="form-check-label">{opt}</label>
                </div>
              ))}

            {/* Vrai/Faux */}
            {type === "vf" && (
              <>
                <div className="form-check">
                  <input
                    className="form-check-input"
                    type="radio"
                    name={q._id}
                    value="Vrai"
                    checked={answers[q._id] === "Vrai"}
                    onChange={(e) => handleAnswerChange(q._id, e.target.value)}
                  />
                  <label className="form-check-label">Vrai</label>
                </div>
                <div className="form-check">
                  <input
                    className="form-check-input"
                    type="radio"
                    name={q._id}
                    value="Faux"
                    checked={answers[q._id] === "Faux"}
                    onChange={(e) => handleAnswerChange(q._id, e.target.value)}
                  />
                  <label className="form-check-label">Faux</label>
                </div>
              </>
            )}

            {/* Réponse libre */}
            {type === "libre" && (
              <textarea
                className="form-control"
                rows="3"
                value={answers[q._id] || ""}
                onChange={(e) => handleAnswerChange(q._id, e.target.value)}
              />
            )}

            {/* Code question */}
            {type === "code" && (
              <textarea
                className="form-control font-monospace"
                rows="6"
                placeholder={`Écrivez votre code en ${q.language } ici...`}
                value={answers[q._id] || ""}
                onChange={(e) => handleAnswerChange(q._id, e.target.value)}
              />
            )}
          </div>
        </CCardBody>

        <CCardFooter className="d-flex justify-content-between">
          <CButton color="secondary" onClick={handlePrev} disabled={currentQIndex === 0}>
            Précédent
          </CButton>

          {currentQIndex < test.selectedQuestions.length - 1 ? (
            <CButton color="primary" onClick={handleNext}>
              Suivant
            </CButton>
          ) : (
            <CButton color="success" onClick={handleSubmit}>
              Soumettre le test
            </CButton>
          )}
        </CCardFooter>
      </CCard>
    </div>
  );
};

export default CandidateTestPage;
