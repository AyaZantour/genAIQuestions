// CandidateTest model
const mongoose = require("mongoose");

const CandidateTestSchema = new mongoose.Schema({
  candidateEmail: { type: String, required: true },
  candidateName: String, // i wont be doing this for now
  testId: { type: mongoose.Schema.Types.ObjectId, ref: 'Test', required: true },
  status: { type: String, enum: ["sent", "in-progress", "completed", "reviewed"], default: "sent" },
  answers: [
    {
      questionId: mongoose.Schema.Types.ObjectId, // from Test.selectedQuestions
      answer: mongoose.Schema.Types.Mixed, // candidate’s answer
      isCorrect: Boolean,
      aiFeedback: String,
      humanFeedback: String
    }
  ],
  score: Number,
  sentAt: { type: Date, default: Date.now },
  statusHR: { type: String, enum: ['pending', 'pass', 'fail'], default: 'pending' },  
  completedAt: Date
});

module.exports = mongoose.model("CandidateTest", CandidateTestSchema, "candidatTest");
