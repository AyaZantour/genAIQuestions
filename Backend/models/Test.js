const mongoose = require('mongoose')

const testSchema = new mongoose.Schema({
  title: { type: String, required: true },
  createdBy: { type: String, required: true }, // Recruiter's email or ID
  selectedQuestions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Question' }],
  totalTime: { type: Number, default: 0 },
  viewer: { type: String, default: null },
 // viewer: [{ type: String }], // List of candidates (emails or ids)
  createdAt: { type: Date, default: Date.now }
})

module.exports = mongoose.model('Test', testSchema, 'test')
