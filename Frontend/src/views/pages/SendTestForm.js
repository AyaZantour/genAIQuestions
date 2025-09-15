import React, { useEffect, useState } from "react";
import {
  CCard,
  CCardHeader,
  CCardBody,
  CForm,
  CFormLabel,
  CFormInput,
  CFormSelect,
  CButton,
  CRow,
  CCol,
  CSpinner,
  CAlert,
} from "@coreui/react";

export default function SendTestForm() {
  const [tests, setTests] = useState([]);
  const [selectedTestId, setSelectedTestId] = useState("");
  const [candidateEmails, setCandidateEmails] = useState([""]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  // Fetch tests
  useEffect(() => {
    const fetchTests = async () => {
      try {
        const res = await fetch("/api/tests");
        if (!res.ok) throw new Error("Impossible de récupérer les tests");

        const data = await res.json();
        setTests(data);
        if (data.length > 0) setSelectedTestId(data[0]._id);
      } catch (err) {
        console.error("Erreur lors du chargement des tests:", err);
        setMessage("⚠️ Échec du chargement des tests. Vérifiez que le serveur fonctionne.");
      }
    };

    fetchTests();
  }, []);

  // Email handlers
  const handleEmailChange = (index, value) => {
    const updated = [...candidateEmails];
    updated[index] = value;
    setCandidateEmails(updated);
  };

  const addEmailField = () => setCandidateEmails((prev) => [...prev, ""]);
  const removeEmailField = (index) =>
    setCandidateEmails((prev) => prev.filter((_, i) => i !== index));

  // Send invitations
  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");

    const emailsToSend = candidateEmails
      .flatMap((e) => e.split(","))
      .map((x) => x.trim())
      .filter(Boolean);

    if (!selectedTestId || emailsToSend.length === 0) {
      setMessage("⚠️ Veuillez sélectionner un test et saisir au moins un email candidat.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/send-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ testId: selectedTestId, emails: emailsToSend }),
      });

      const data = await res.json();
      if (res.ok) {
        setMessage(`✅ Invitations envoyées avec succès à ${emailsToSend.length} candidat(s).`);
        setCandidateEmails([""]);
      } else {
        setMessage(data?.message || data?.error || "❌ Échec de l’envoi des invitations.");
      }
    } catch (err) {
      console.error("Erreur réseau lors de l’envoi des invitations:", err);
      setMessage("❌ Erreur réseau. Impossible d’envoyer les invitations.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <CRow className="justify-content-center">
      <CCol md={8}>
        <CCard className="shadow-sm">
          <CCardHeader>
            <h5>📨 Envoyer des invitations de test</h5>
          </CCardHeader>
          <CCardBody>
            <CForm onSubmit={handleSubmit}>
              {/* Select test */}
              <CFormLabel>Choisissez un test</CFormLabel>
              <CFormSelect
                value={selectedTestId}
                onChange={(e) => setSelectedTestId(e.target.value)}
                disabled={loading || tests.length === 0}
                className="mb-3"
              >
                {[...new Map(tests.map((t) => [t.title, t])).values()].map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.title}
                  </option>
                ))}
              </CFormSelect>

              {/* Candidate emails */}
              <CFormLabel>Adresses email des candidats</CFormLabel>
              {candidateEmails.map((email, idx) => (
                <div key={idx} className="d-flex gap-2 mb-2">
                  <CFormInput
                    type="email"
                    placeholder="exemple@domaine.com"
                    value={email}
                    onChange={(e) => handleEmailChange(idx, e.target.value)}
                    disabled={loading}
                    required
                  />
                  {candidateEmails.length > 1 && (
                    <CButton
                      type="button"
                      color="danger"
                      variant="outline"
                      onClick={() => removeEmailField(idx)}
                      disabled={loading}
                    >
                      ❌
                    </CButton>
                  )}
                </div>
              ))}
              <CButton type="button" color="secondary" onClick={addEmailField} disabled={loading}>
                ➕ Ajouter un champ
              </CButton>

              {/* Submit */}
              <div className="mt-4">
                <CButton type="submit" color="primary" disabled={loading || tests.length === 0}>
                  {loading ? (
                    <>
                      <CSpinner size="sm" /> Envoi en cours...
                    </>
                  ) : (
                    "📨 Envoyer les invitations"
                  )}
                </CButton>
              </div>
            </CForm>

            {message && (
              <CAlert color={message.startsWith("✅") ? "success" : "danger"} className="mt-3">
                {message}
              </CAlert>
            )}
          </CCardBody>
        </CCard>
      </CCol>
    </CRow>
  );
}
