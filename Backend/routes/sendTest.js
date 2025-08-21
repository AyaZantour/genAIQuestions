// routes/sendtest.js
const express = require("express");
const router = express.Router();
const Test = require("../models/Test"); 
const sendEmail = require("../utils/emailService");

// POST /api/send-test
router.post("/", async (req, res) => {
  try {
    const { testId, emails } = req.body;

    if (!testId || !emails || !Array.isArray(emails)) {
      return res.status(400).json({ message: "Invalid request body" });
    }

    // Verify test exists
    const test = await Test.findById(testId);
    if (!test) {
      return res.status(404).json({ message: "Test not found" });
    }

    // Generate test link for candidates
    const testLink = `http://localhost:3000/take-test/${testId}`;

    // Email content
    const subject = `Invitation : Passez le test "${test.title}"`;
    const html = `
      <p>Vous avez été invité(e) par Whitecape à passer le test <b>${test.title}</b>.</p>
      <p>Cliquez sur le lien ci-dessous pour commencer :</p>
      <a href="${testLink}">${testLink}</a>
      <p>Bonne chance !</p>

    `;

    // Send to all candidates
    for (const email of emails) {
      await sendEmail(email, subject, html);
    }

    res.json({ message: "✅ Emails sent successfully" });
  } catch (error) {
    console.error("❌ Error in /send-test:", error);
    res.status(500).json({ message: "Error sending test emails", error });
  }
});

module.exports = router;
