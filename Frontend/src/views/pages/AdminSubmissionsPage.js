import React, { useEffect, useState } from "react";
import {
  CCard,
  CCardHeader,
  CCardBody,
  CTable,
  CTableHead,
  CTableRow,
  CTableHeaderCell,
  CTableBody,
  CTableDataCell,
  CButton,
  CModal,
  CModalHeader,
  CModalTitle,
  CModalBody,
  CModalFooter,
  CBadge,
} from "@coreui/react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { ArrowLeft } from "lucide-react";

const AdminSubmissionsPage = () => {
  const { testId } = useParams();
  const [submissions, setSubmissions] = useState([]);
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const navigate = useNavigate();

  const fetchSubmissions = async () => {
    if (!testId) return;
    try {
      const res = await axios.get(`/api/candidate-tests/submissions/test/${testId}`);
      setSubmissions(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchSubmissions();
  }, [testId]);

  const openModal = (submission) => {
    setSelectedSubmission(submission);
    setModalVisible(true);
  };

  const closeModal = () => {
    setSelectedSubmission(null);
    setModalVisible(false);
  };

  const evaluateAnswer = async (questionId, isCorrect) => {
    if (!selectedSubmission) return;
    try {
      const res = await axios.put(
        `/api/candidate-tests/evaluate/${selectedSubmission._id}/${questionId}`,
        { isCorrect }
      );

      const updatedSubmission = res.data.candidateTest;

      updatedSubmission.answers = updatedSubmission.answers.map(ans => {
        const question = updatedSubmission.testId.selectedQuestions.find(
          q => q._id.toString() === ans.questionId.toString() 
        );
        return { ...ans, question };
      });

      setSelectedSubmission(updatedSubmission);
      setSubmissions(prev =>
        prev.map(sub =>
          sub._id === selectedSubmission._id ? updatedSubmission : sub
        )
      );
    } catch (err) {
      console.error(err);
    }
  };

  const setPassFail = async (statusHR) => {
    if (!selectedSubmission) return;
    try {
      const res = await axios.put(
        `/api/candidate-tests/passfail/${selectedSubmission._id}`,
        { statusHR }
      );

      const updatedSubmission = res.data.candidateTest;

      updatedSubmission.answers = updatedSubmission.answers.map(ans => {
        const question = updatedSubmission.testId.selectedQuestions.find(
          q => q._id === ans.questionId.toString()
        );
        return { ...ans, question };
      });

      setSelectedSubmission(updatedSubmission);
      setSubmissions(prev =>
        prev.map(sub =>
          sub._id === selectedSubmission._id ? updatedSubmission : sub
        )
      );
    } catch (err) {
      console.error(err);
    }
  };

  const getAnswerColor = (ans) => {
    if (ans.isCorrect === true) return "green";
    if (ans.isCorrect === false) return "red";
    return "black"; 
  };

  return (
    <div>
      <div className="d-flex align-items-center mb-3">
        <CButton color="secondary" size="sm" onClick={() => navigate(-1)}>
          <ArrowLeft size={16} className="me-2" /> Retour
        </CButton>
      </div>

      <h2 className="mb-4">Soumissions du Test</h2>

      {submissions.length === 0 ? (
        <p>Aucune soumission pour ce test.</p>
      ) : (
        <CTable striped hover responsive>
          <CTableHead>
            <CTableRow>
              <CTableHeaderCell>ID de Candidat</CTableHeaderCell>
              <CTableHeaderCell>Email</CTableHeaderCell>
              <CTableHeaderCell>Status</CTableHeaderCell>
              <CTableHeaderCell>Score</CTableHeaderCell>
              <CTableHeaderCell>Soumis le</CTableHeaderCell>
              <CTableHeaderCell>Actions</CTableHeaderCell>
            </CTableRow>
          </CTableHead>
          <CTableBody>
            {submissions.map((sub) => (
              <CTableRow key={sub._id}>
                <CTableDataCell>{sub._id}</CTableDataCell>
                <CTableDataCell>{sub.candidateEmail || "N/A"}</CTableDataCell>
                <CTableDataCell>
                  {sub.statusHR ? (
                    <CBadge color={sub.statusHR === "pass" ? "success" : "danger"}>
                      {sub.statusHR.toUpperCase()}
                    </CBadge>
                  ) : (
                    <CBadge color="secondary">{sub.status.toUpperCase()}</CBadge>
                  )}
                </CTableDataCell>
                <CTableDataCell>{sub.score ?? "N/A"}</CTableDataCell>
                <CTableDataCell>
                  {sub.completedAt ? new Date(sub.completedAt).toLocaleString() : "—"}
                </CTableDataCell>
                <CTableDataCell>
                  <CButton color="primary" size="sm" onClick={() => openModal(sub)}>
                    Voir les réponses
                  </CButton>
                </CTableDataCell>
              </CTableRow>
            ))}
          </CTableBody>
        </CTable>
      )}

      {/* Modal for answers */}
      <CModal visible={modalVisible} onClose={closeModal} size="lg">
        <CModalHeader>
          <CModalTitle>Réponses du Candidat</CModalTitle>
        </CModalHeader>
        <CModalBody>
          {selectedSubmission ? (
            <>
{selectedSubmission.answers.map((ans, index) => {
  const isEvaluated = ans.isCorrect !== null; 
  return (
    <div
      key={ans.questionId?._id?.toString() || ans.questionId?.toString() || index}
      style={{
        marginBottom: "1.5rem",
        padding: "0.5rem 1rem",
        border: "1px solid #ddd",
        borderRadius: "5px",
      }}
    >
      <p>
        <strong>Q:</strong> {ans.questionId?.text || "N/A"}
      </p>
      <p style={{ color: getAnswerColor(ans) }}>
        <strong>Réponse:</strong>{" "}
        {Array.isArray(ans.answer) ? ans.answer.join(", ") : ans.answer ?? "—"}
      </p>

      {(ans.questionId?.type === "libre" || ans.questionId?.type === "code") && !isEvaluated && (
        <div className="mt-2">
          <CButton
            color="success"
            size="sm"
            onClick={() => evaluateAnswer(ans.questionId._id, true)}
          >
            Correct
          </CButton>
          <CButton
            color="danger"
            size="sm"
            className="ms-2"
            onClick={() => evaluateAnswer(ans.questionId._id, false)}
          >
            Incorrect
          </CButton>
        </div>
      )}
    </div>
  );
})}

              {/* Pass/Fail */}
              {selectedSubmission.statusHR === "pending" && (
                <div className="d-flex justify-content-end mt-3">
                  <CButton
                    color="success"
                    className="me-2"
                    onClick={() => setPassFail("pass")}
                  >
                    Pass
                  </CButton>
                  <CButton color="danger" onClick={() => setPassFail("fail")}>
                    Fail
                  </CButton>
                </div>
              )}
            </>
          ) : (
            <p>Aucune réponse à afficher.</p>
          )}
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" onClick={closeModal}>
            Fermer
          </CButton>
        </CModalFooter>
      </CModal>
    </div>
  );
};

export default AdminSubmissionsPage;
