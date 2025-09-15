//this is the gemini version, i kept it to compare both codes but im not gonna be using it in this version of the project
const express = require('express')
const router = express.Router()
const Question = require('../models/Question')
require('dotenv').config()

const { GoogleGenerativeAI } = require('@google/generative-ai')
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY)
const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' })

function parseGeminiResponse(text) {
  try {
    const cleaned = text
      .replace(/```json/g, '')   
      .replace(/```/g, '')
      .trim()

    const start = cleaned.indexOf('[')
    const end = cleaned.lastIndexOf(']')
    const jsonStr = cleaned.slice(start, end + 1)
    return JSON.parse(jsonStr)
  } catch (err) {
    console.error('❌ Failed to parse Gemini JSON:', err)
    return []
  }
}


router.post('/generate', async (req, res) => {
  const {
    type,
    jobTitle,
    category,
    numOptions = 4,
    facile,
    moyenne,
    difficile,
  } = req.body

  // Only include the difficulty levels that were selected
  const difficultyMap = {
    ...(facile ? { facile } : {}),
    ...(moyenne ? { moyenne } : {}),
    ...(difficile ? { difficile } : {}),
  }

  try {
    let all = []

    for (const [difficulty, count] of Object.entries(difficultyMap)) {
      const existing = await Question.find({ type, difficulty, jobTitle }).limit(count)

      all = [...all, ...existing]

      const remaining = count - existing.length
      if (remaining <= 0) continue

      const prompt = `
Tu es un assistant de recrutement. Génère ${remaining} questions pour le poste "${jobTitle}", de type "${type}" et de difficulté "${difficulty}", dans la catégorie "${category}".

Règles strictes :
- Chaque question doit contenir :
  - "text": libellé clair
  - "type": "${type}"
  - "difficulty": "${difficulty}"
  - "jobTitle": "${jobTitle}"
  - "category": "${category}"
  - "addedBy": "AI"
  - "time": estimation réaliste :
      - facile → 0.5
      - moyenne → entre 1 et 2
      - difficile → entre 3 et 6

- Si type = qcm_radio ou qcm_checkbox :
  - "options": tableau de ${numOptions} réponses
  - "correctOptions": réponses correctes

- Si type = code :
  - "starterCode": base de code
  - "language": ex: JavaScript, Python, etc.
  - "correctOptions": réponse attendue

- Si type = libre :
  - "correctOptions": exemple de réponse correcte

Retourne un tableau JSON propre sans commentaires ni texte inutile.
`.trim()

      const result = await model.generateContent(prompt)
      const text = result.response.text()
      const parsed = parseGeminiResponse(text)

      if (!Array.isArray(parsed) || parsed.length === 0) {
        console.warn(`⚠️ Gemini n'a rien renvoyé pour ${difficulty}`)
        continue
      }

      const toSave = parsed.map((q) => ({
        ...q,
        type,
        jobTitle,
        category,
        difficulty,
        addedBy: 'AI',
        validated: true,
        createdAt: new Date(),
      }))

      const saved = await Question.insertMany(toSave)
      all = [...all, ...saved]
    }

    res.json(all)
  } catch (err) {
    console.error('❌ Error in /generate:', err)
    res.status(500).json({ error: 'Erreur lors de la génération des questions.' })
  }
})

 // refresh button
router.post('/refresh', async (req, res) => {
  const { type, difficulty, jobTitle, category, numOptions = 4 } = req.body

  if (!type || !difficulty || !jobTitle || !category) {
    return res.status(400).json({ error: 'Missing fields in request body' })
  }

  try {
    const prompt = `
Génère 1 question pour le poste "${jobTitle}", de type "${type}" et difficulté "${difficulty}" dans la catégorie "${category}".
- Retourne un tableau JSON d'un seul objet avec :
  - "text", "type", "difficulty", "jobTitle", "category", "addedBy", "time"
  - Pour QCM : "options" (${numOptions} réponses), "correctOptions"
  - Pour code : "starterCode", "language", "correctOptions"
  - Pour libre : "correctOptions"
  - "addedBy": "AI"
  - "validated": true
  - "createdAt": Date du jour
`.trim()

    const result = await model.generateContent(prompt)
    const text = result.response.text()
    const parsed = parseGeminiResponse(text)

    if (!Array.isArray(parsed) || parsed.length === 0) {
      return res.status(500).json({ error: 'Aucune question générée par Gemini.' })
    }

    const [q] = parsed

    // ✅ Fix time field if it's invalid
    let fixedTime = parseFloat(q.time)
    if (isNaN(fixedTime) || fixedTime <= 0 || fixedTime > 10) {
      if (difficulty === 'facile') fixedTime = 0.5
      else if (difficulty === 'moyenne') fixedTime = 2
      else fixedTime = 5
    }

    const saved = await Question.create({
      ...q,
      type,
      difficulty,
      jobTitle,
      category,
      time: fixedTime,
      addedBy: 'AI',
      validated: true,
      createdAt: new Date(),
    })

    res.json(saved)
  } catch (err) {
    console.error('❌ Erreur /refresh:', err.message)
    res.status(500).json({ error: 'Erreur lors du rafraîchissement de la question.' })
  }
})



module.exports = router
