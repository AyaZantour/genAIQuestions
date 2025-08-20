// routes/candidateTest.js
const express = require("express");
const CandidateTest = require("../models/CandidateTest"); // make sure path is right
const Test = require("../models/Test");

const router = express.Router();

// GET candidate test by ID (for when candidate clicks the email link)
router.get("/:id", async (req, res) => {
  try {
    const candidateTest = await CandidateTest.findById(req.params.id)
      .populate("testId"); // brings in Test document

    if (!candidateTest) {
      return res.status(404).json({ error: "Candidate test not found" });
    }

    res.json(candidateTest);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// SUBMIT candidate answers
router.post("/:id/submit", async (req, res) => {
  try {
    const { answers } = req.body; // [{questionId, answer}]
    const candidateTest = await CandidateTest.findById(req.params.id).populate("testId");

    if (!candidateTest) {
      return res.status(404).json({ error: "Candidate test not found" });
    }

    // Save answers into candidateTest
    candidateTest.answers = answers;
    candidateTest.status = "completed";
    candidateTest.completedAt = new Date();

    // Simple auto-correction for QCM and VF
    let score = 0;
    candidateTest.answers.forEach((ans) => {
      const question = candidateTest.testId.selectedQuestions.find(
        (q) => q._id.toString() === ans.questionId
      );
      if (question && (question.type === "QCM" || question.type === "VF")) {
        ans.isCorrect = ans.answer === question.correctAnswer;
        if (ans.isCorrect) score++;
      }
    });
    candidateTest.score = score;

    await candidateTest.save();

    res.json({ message: "Test submitted", score });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
