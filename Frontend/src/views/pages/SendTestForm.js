// frontend/src/views/SendTestForm.jsx
import React, { useEffect, useState } from "react";

export default function SendTestForm() {
  // State for tests, selected test, candidate emails, loading, and messages
  const [tests, setTests] = useState([]);
  const [selectedTestId, setSelectedTestId] = useState("");
  const [candidateEmails, setCandidateEmails] = useState([""]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  // --- 1️⃣ Load tests from backend on component mount ---
  useEffect(() => {
    const fetchTests = async () => {
      try {
        const res = await fetch("/api/tests"); // must match your backend route
        if (!res.ok) throw new Error("Failed to fetch tests");

        const data = await res.json();
        setTests(data); // save all tests
        if (data.length > 0) setSelectedTestId(data[0]._id); // default selection
      } catch (err) {
        console.error("Error fetching tests:", err);
        setMessage("Failed to load tests. Check backend is running.");
      }
    };

    fetchTests();
  }, []);

  // --- 2️⃣ Handle candidate email input changes ---
  const handleEmailChange = (index, value) => {
    const updated = [...candidateEmails];
    updated[index] = value;
    setCandidateEmails(updated);
  };

  const addEmailField = () => setCandidateEmails((prev) => [...prev, ""]);
  const removeEmailField = (index) =>
    setCandidateEmails((prev) => prev.filter((_, i) => i !== index));

  // --- 3️⃣ Submit the test to candidates ---
  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");

    // Flatten emails in case user uses commas
    const emailsToSend = candidateEmails
      .flatMap((e) => e.split(","))
      .map((x) => x.trim())
      .filter(Boolean);

    if (!selectedTestId || emailsToSend.length === 0) {
      setMessage("Select a test and enter at least one candidate email.");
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
        setMessage(`✅ Invitations sent to ${emailsToSend.length} candidate(s).`);
        setCandidateEmails([""]); // reset inputs
      } else {
        setMessage(data?.message || data?.error || "Failed to send invitations.");
      }
    } catch (err) {
      console.error("Network error sending invitations:", err);
      setMessage("Network error while sending invitations.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 720, margin: "0 auto", padding: 16 }}>
      <h2>Send Test Invitations</h2>

      <form onSubmit={handleSubmit}>
        {/* --- Test dropdown --- */}
        <label style={{ display: "block", marginBottom: 12 }}>
          Select Test:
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

        {/* --- Candidate emails --- */}
        <div style={{ marginTop: 12 }}>
          <label>Candidate Emails:</label>
          {candidateEmails.map((email, idx) => (
            <div key={idx} style={{ display: "flex", gap: 8, marginTop: 8 }}>
              <input
                type="email"
                placeholder="candidate@example.com"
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
                >
                  Remove
                </button>
              )}
            </div>
          ))}
          <div style={{ marginTop: 8 }}>
            <button type="button" onClick={addEmailField} disabled={loading}>
              + Add another
            </button>
          </div>

          <p style={{ marginTop: 8, fontSize: 12, opacity: 0.8 }}>
            Tip: you can also paste multiple emails in one field separated by commas.
          </p>
        </div>

        {/* --- Submit button --- */}
        <div style={{ marginTop: 16 }}>
          <button type="submit" disabled={loading || tests.length === 0}>
            {loading ? "Sending..." : "Send Invitations"}
          </button>
        </div>
      </form>

      {message && <p style={{ marginTop: 16 }}>{message}</p>}
    </div>
  );
}
