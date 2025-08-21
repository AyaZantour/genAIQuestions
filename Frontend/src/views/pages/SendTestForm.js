// frontend/src/views/SendTestForm.jsx
import React, { useEffect, useState } from "react";

export default function SendTestForm() {
  const [tests, setTests] = useState([]);
  const [selectedTestId, setSelectedTestId] = useState("");
  const [candidateEmails, setCandidateEmails] = useState([""]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  // Charger les tests au montage du composant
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

  // Gestion des changements d’email
  const handleEmailChange = (index, value) => {
    const updated = [...candidateEmails];
    updated[index] = value;
    setCandidateEmails(updated);
  };

  const addEmailField = () => setCandidateEmails((prev) => [...prev, ""]);
  const removeEmailField = (index) =>
    setCandidateEmails((prev) => prev.filter((_, i) => i !== index));

  // Envoi des invitations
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
        setMessage(` Invitations envoyées avec succès à ${emailsToSend.length} candidat(s).`);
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
    <div style={{ maxWidth: 720, margin: "0 auto", padding: 20 }}>
      <h2 style={{ marginBottom: 16 }}>Envoyer des invitations de test</h2>

      <form onSubmit={handleSubmit}>
        {/* Sélection du test */}
        <label style={{ display: "block", marginBottom: 12 }}>
          <b>Choisissez un test :</b>
          <select
            value={selectedTestId}
            onChange={(e) => setSelectedTestId(e.target.value)}
            disabled={loading || tests.length === 0}
            style={{ marginLeft: 8, padding: 6 }}
          >
            {tests.map((t) => (
              <option key={t._id} value={t._id}>
                {t.title}
              </option>
            ))}
          </select>
        </label>

        {/* Emails candidats */}
        <div style={{ marginTop: 16 }}>
          <label><b>Adresses email des candidats :</b></label>
          {candidateEmails.map((email, idx) => (
            <div key={idx} style={{ display: "flex", gap: 8, marginTop: 8 }}>
              <input
                type="email"
                placeholder="exemple@domaine.com"
                value={email}
                onChange={(e) => handleEmailChange(idx, e.target.value)}
                disabled={loading}
                required
                style={{ flex: 1, padding: 8 }}
              />
              {candidateEmails.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeEmailField(idx)}
                  disabled={loading}
                  style={{ padding: "8px 12px" }}
                  title="Supprimer cet email"
                >
                  ❌
                </button>
              )}
            </div>
          ))}
          <div style={{ marginTop: 8 }}>
            <button type="button" onClick={addEmailField} disabled={loading}>
              ➕ Ajouter un champ
            </button>
          </div>
        </div>

        {/* Bouton soumission */}
        <div style={{ marginTop: 20 }}>
          <button type="submit" disabled={loading || tests.length === 0}>
            {loading ? "⏳ Envoi en cours..." : "📨 Envoyer les invitations"}
          </button>
        </div>
      </form>

      {message && <p style={{ marginTop: 16 }}>{message}</p>}
    </div>
  );
}
