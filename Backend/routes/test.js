const express = require('express')
const router = express.Router()
const Test = require('../models/Test')
require('dotenv').config()

router.post('/create', async (req, res) => {
  const { title, selectedQuestions, totalTime } = req.body

  try {
    const newTest = await Test.create({
      title,
      selectedQuestions, // array of ObjectIds
      totalTime,
      createdBy: 'Admin',
      viewer: null, 
      createdAt: new Date(),
    })

    res.json(newTest)
  } catch (err) {
    console.error('❌ Error in /create:', err)
    res.status(500).json({ error: 'Erreur lors de la création du test.' })
  }
})

// Get all tests
router.get("/", async (req, res) => {
  try {
    const tests = await Test.find().populate('selectedQuestions')
    res.json(tests)
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch tests" });
  }
});

module.exports = router
