const express = require("express");
const CandidateTest = require("../models/CandidateTest");
const Test = require("../models/Test");

const router = express.Router();

router.get("/:id", async (req, res) => {
  try {
    const candidateTest = await CandidateTest.findById(req.params.id)
      .populate({
        path: "testId",
        populate: { path: "selectedQuestions" }
      });

    if (!candidateTest) return res.status(404).json({ error: "Candidate test not found" });

    res.json(candidateTest);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/:id/submit", async (req, res) => {
  try {
    const { answers } = req.body;

    const candidateTest = await CandidateTest.findById(req.params.id).populate({
      path: "testId",
      populate: { path: "selectedQuestions" }
    });

    if (!candidateTest) return res.status(404).json({ error: "Candidate test not found" });
    if (candidateTest.status === "completed") return res.status(400).json({ error: "Test already submitted" });

    let score = 0;

    const answersWithCorrectness = answers.map((ans) => {
      const question = candidateTest.testId.selectedQuestions.find(q => q._id.toString() === ans.questionId.toString().trim());
      if (!question) return { ...ans, isCorrect: null };

      let isCorrect = null;

      if (question.type === "qcm_radio") {
        // Single choice QCM
        isCorrect = ans.answer === question.correctOptions[0];
      }

      if (question.type === "qcm_checkbox") {
        // Multiple choice QCM
        const userOptions = Array.isArray(ans.answer) ? ans.answer : [];
        const correctOptions = question.correctOptions || [];
        isCorrect =
          correctOptions.length === userOptions.length &&
          correctOptions.every(opt => userOptions.includes(opt));
      }

      if (question.type === "vf") {
        // True/False
        isCorrect = ans.answer === (question.correctOptions[0] || ""); 
      }

      if (isCorrect) score++;

      return {
        ...ans,
        isCorrect 
      };
    });

    candidateTest.answers = answersWithCorrectness;
    candidateTest.score = score;
    candidateTest.status = "completed";
    candidateTest.completedAt = new Date();

    await candidateTest.save();

    res.json({ message: "✅ Test submitted successfully", score });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.put("/evaluate/:candidateTestId/:questionId", async (req, res) => {
  const { candidateTestId, questionId } = req.params;
  const { isCorrect } = req.body;

  try {
    const candidateTest = await CandidateTest.findById(candidateTestId).populate({
      path: "testId",
      populate: { path: "selectedQuestions" },
    });

    if (!candidateTest) return res.status(404).json({ error: "Candidate test not found" });

    // Find the specific answer to update
    const answer = candidateTest.answers.find(a => a.questionId.toString() === questionId);
    if (!answer) return res.status(404).json({ error: "Answer not found" });

    // Update isCorrect for Libre or Code manually
    answer.isCorrect = isCorrect;

    // Recalculate score: count all answers that are isCorrect === true
    candidateTest.score = candidateTest.answers.filter(a => a.isCorrect === true).length;

    await candidateTest.save();

    res.json({ message: "✅ Answer evaluated successfully", candidateTest });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error evaluating answer" });
  }
});

router.get("/submissions/test/:testId", async (req, res) => {
  const { testId } = req.params;
  try {
    const submissions = await CandidateTest.find({ testId })
      .populate({
        path: "answers.questionId",
        model: "Question",  
      })
      .populate({
        path: "testId",
        populate: { path: "selectedQuestions" },
      })
      .exec();

    if (!submissions || submissions.length === 0) {
      return res.status(404).json({ error: "No submissions found for this test" });
    }

    res.json(submissions);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error fetching submissions" });
  }
});

// PUT Pass/Fail for candidate
router.put("/passfail/:candidateTestId", async (req, res) => {
  const { candidateTestId } = req.params;
  const { statusHR } = req.body; // 'pass' or 'fail'

  try {
    const candidateTest = await CandidateTest.findById(candidateTestId)
      .populate({
        path: "testId",
        populate: { path: "selectedQuestions" },
      });

    if (!candidateTest) return res.status(404).json({ error: "Candidate test not found" });

    candidateTest.statusHR = statusHR;
    candidateTest.status = "reviewed"; // mark as reviewed
    await candidateTest.save();

    res.json({ success: true, candidateTest });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update HR status" });
  }
});

module.exports = router;
