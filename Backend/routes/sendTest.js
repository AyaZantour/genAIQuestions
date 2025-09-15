const express = require("express");
const router = express.Router();
const Test = require("../models/Test");
const CandidateTest = require("../models/CandidateTest"); // ✅ import model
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

    const sentTo = [];

    // Create a CandidateTest + send email for each candidate
    for (const email of emails) {
      //  create candidate test
      const candidateTest = new CandidateTest({
        candidateEmail: email,
        testId,
        status: "sent",
        answers: [],
      });

      await candidateTest.save();

      //  generate unique link for this candidate
      const testLink = `http://localhost:3000/#/take-test/${candidateTest._id}`;

      // Email content
      const subject = `Invitation : Passez le test "${test.title}"`;
      const html = `
        <p>Vous avez été invité(e) par Whitecape à passer le test <b>${test.title}</b>.</p>
        <p>Cliquez sur le lien ci-dessous pour commencer :</p>
        <a href="${testLink}">${testLink}</a>
        <p>Bonne chance !</p>
      `;

      // Send email
      await sendEmail(email, subject, html);
      sentTo.push(email);
    }

    res.json({ message: "✅ Emails sent successfully", sentTo });
  } catch (error) {
    console.error("❌ Error in /send-test:", error);
    res.status(500).json({ message: "Error sending test emails", error });
  }
});

module.exports = router;
