const mongoose = require('mongoose')

const testSchema = new mongoose.Schema({
  title: { type: String, required: true },
  createdBy: { type: String, required: true }, 
  selectedQuestions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Question' }],
  totalTime: { type: Number, default: 0 },
  viewer: { type: String, default: null },
 // viewer: [{ type: String }],  
  createdAt: { type: Date, default: Date.now }
})

module.exports = mongoose.model('Test', testSchema, 'test')
