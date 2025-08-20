const mongoose = require('mongoose')

const questionSchema = new mongoose.Schema({
  text: { type: String, required: true },
  type: { type: String, enum: ['qcm_radio', 'qcm_checkbox', 'vf', 'libre', 'code'], required: true },
  difficulty: { type: String, enum: ['facile', 'moyenne', 'difficile'], required: true },
  jobTitle: { type: String, required: true },
  category: { type: String, required: true },
  options: [String], // QCM only
  correctOptions: [String],
  starterCode: String, // For code
  language: String, // For code
  time: { type: Number, required: true },
  addedBy: { type: String, default: 'Admin' },
  validated: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now }
})

module.exports = mongoose.model('Question', questionSchema, 'question')
