// routes/sendtest.js
const express = require("express");
const router = express.Router();
const Test = require("../models/Test"); // adjust path if needed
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
    const subject = `Invitation: Take the test "${test.title}"`;
    const html = `
      <p>You have been invited to take the test <b>${test.title}</b>.</p>
      <p>Click the link below to start:</p>
      <a href="${testLink}">${testLink}</a>
      <p>Good luck!</p>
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
