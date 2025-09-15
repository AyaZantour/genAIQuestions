const express = require("express");
const axios = require("axios");
const Question = require("../models/Question");
const router = express.Router();

// -------------------------------
// ROBUST LLM PARSER
// Handles multi-line code, backticks, quotes, newlines
// -------------------------------
function parseLLMResponseSafe(responseText) {
  // Extract JSON array/object
  const match = responseText.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
  if (!match) {
    console.warn("⚠️ No valid JSON found in LLM response:", responseText);
    return null;
  }

  let jsonString = match[0];

  try {
    // Remove backticks completely
    jsonString = jsonString.replace(/`/g, '"');

    // Escape double quotes inside string values and newlines
    jsonString = jsonString.replace(/"([^"]*?)":\s*"([\s\S]*?)"/g, (m, key, val) => {
      const safeVal = val
        .replace(/\\/g, "\\\\")   // escape backslashes
        .replace(/"/g, '\\"')     // escape quotes
        .replace(/\r?\n/g, "\\n"); // escape newlines
      return `"${key}":"${safeVal}"`;
    });

    return JSON.parse(jsonString);
  } catch (err) {
    console.warn("⚠️ Failed to parse LLM JSON:", jsonString);
    return null;
  }
}

// -------------------------------
// PROMPT BUILDER (no backticks, always valid JSON)
// -------------------------------
function buildPrompt(jobTitle, category, type, difficulty, numOptions) {
  let vfRules = "";

  if (type === "vf") {
    vfRules = `
- La question doit être une affirmation pouvant être vraie ou fausse.
- NE PAS utiliser de mots interrogatifs.
- "options": ["Vrai", "Faux"]
- "correctOptions": ["Vrai"] ou ["Faux"]
`;
  } else if (["qcm_radio", "qcm_checkbox"].includes(type)) {
    vfRules = `
- "options": exactement ${numOptions} propositions réalistes liées au poste "${jobTitle}" et la catégorie "${category}".
- "correctOptions": liste des réponses correctes parmi ces options.
`;
  }

  let example = {
    text: "Exemple de question",
    type,
    difficulty,
    jobTitle,
    category,
    options:
      type === "vf"
        ? ["Vrai", "Faux"]
        : ["Exemple de réponse A", "Exemple de réponse B"],
    correctOptions: ["Exemple de réponse A"],
    starterCode: type === "code" ? "// Complétez le code ici" : "",
    language: type === "code" ? "JavaScript" : "",
    time: 1,
  };

  return `
Tu es un assistant de recrutement pour une société IT.
Ta tâche : générer une question professionnelle pour un candidat.

Contexte :
- Poste: "${jobTitle}"
- Catégorie: "${category}"
- Type: "${type}"
- Difficulté: "${difficulty}"

Règles strictes :
- Retourne uniquement un tableau JSON valide, sans texte additionnel.
- N'utilise jamais de backticks \`.
- Chaque question doit contenir :
  - "text"
  - "type"
  - "difficulty"
  - "jobTitle"
  - "category"
  - "time"
${vfRules}

⚠️ Exemple de format JSON à suivre :
[${JSON.stringify(example, null, 2)}]
`;
}

// -------------------------------
// SANITIZER
// -------------------------------
function sanitizeQuestion(questionData, type, difficulty, numOptions) {
  if (type === "vf") {
    questionData.options = ["Vrai", "Faux"];
    if (!["Vrai", "Faux"].includes((questionData.correctOptions || [])[0])) {
      questionData.correctOptions = ["Vrai"];
    }
  }

  if (["qcm_radio", "qcm_checkbox"].includes(type)) {
    let opts = Array.isArray(questionData.options) ? questionData.options : [];
    opts = opts.filter(
      (opt) =>
        !/^Option\d+$/i.test(opt) && !/^Réponse possible \d+$/i.test(opt)
    );

    while (opts.length < numOptions) {
      opts.push(`Choix pertinent ${opts.length + 1}`);
    }

    questionData.options = opts.slice(0, numOptions);

    if (
      !Array.isArray(questionData.correctOptions) ||
      questionData.correctOptions.length === 0
    ) {
      questionData.correctOptions = [questionData.options[0]];
    } else {
      questionData.correctOptions = questionData.correctOptions.filter((c) =>
        questionData.options.includes(c)
      );
      if (questionData.correctOptions.length === 0) {
        questionData.correctOptions = [questionData.options[0]];
      }
    }
  }

  if (type === "code") {
    questionData.starterCode = questionData.starterCode || "// Complétez le code";
    questionData.language = questionData.language || "JavaScript";
    //questionData.correctOptions = questionData.correctOptions || ["Solution attendue"];
    delete questionData.correctOptions;
    questionData.options = []; // no selectable options
    
  }

  if (type === "libre") {
    questionData.correctOptions = questionData.correctOptions || ["Exemple de bonne réponse"];
    delete questionData.options;
  }

  let fixedTime = parseFloat(questionData.time);
  if (isNaN(fixedTime) || fixedTime <= 0 || fixedTime > 15) {
    if (["qcm_radio", "qcm_checkbox", "vf"].includes(type)) {
      fixedTime = difficulty === "facile" ? 0.5 : difficulty === "moyenne" ? 1.5 : 2;
    } else if (type === "libre") {
      fixedTime = difficulty === "facile" ? 2 : difficulty === "moyenne" ? 4 : 6;
    } else if (type === "code") {
      fixedTime = difficulty === "facile" ? 3 : difficulty === "moyenne" ? 6 : 10;
    } else {
      fixedTime = 2;
    }
  }
  questionData.time = fixedTime;

  return questionData;
}

// -------------------------------
// GENERATE QUESTIONS
// -------------------------------
router.post("/generate", async (req, res) => {
  try {
    const { jobTitle, category, type, numOptions = 4, ...difficultyMap } = req.body;
    const savedQuestions = [];

    for (const [difficulty, count] of Object.entries(difficultyMap)) {
      const num = parseInt(count) || 0;
      for (let i = 0; i < num; i++) {
        const prompt = buildPrompt(jobTitle, category, type, difficulty, numOptions);

        const ollamaRes = await axios.post(`${process.env.OLLAMA_HOST}/ask`, {
          model: "llama3",
          prompt,
          stream: false,
        });

        let questionArr = parseLLMResponseSafe(ollamaRes.data.response);
        if (!questionArr || !Array.isArray(questionArr)) continue;

        let questionData = sanitizeQuestion(questionArr[0], type, difficulty, numOptions);

        const savedQuestion = await Question.create({
          text: questionData.text,
          type: questionData.type,
          difficulty: questionData.difficulty,
          jobTitle,
          category,
          options: questionData.options || [],
          correctOptions: questionData.correctOptions || [],
          starterCode: questionData.starterCode || "",
          language: questionData.language || "",
          time: questionData.time,
          addedBy: "AI",
          validated: true,
        });

        savedQuestions.push(savedQuestion);
      }
    }

    res.json(savedQuestions);
  } catch (err) {
    console.error("❌ Error generating questions:", err);
    res.status(500).json({ error: "Failed to generate questions" });
  }
});

// -------------------------------
// REFRESH SINGLE QUESTION
// -------------------------------
router.post("/refresh", async (req, res) => {
  try {
    const { jobTitle, category, type, numOptions = 4, difficulty } = req.body;

    const prompt = buildPrompt(jobTitle, category, type, difficulty, numOptions);

    const ollamaRes = await axios.post(`${process.env.OLLAMA_HOST}/ask`, {
      model: "llama3",
      prompt,
      stream: false,
    });

    let questionArr = parseLLMResponseSafe(ollamaRes.data.response);
    if (!questionArr || !Array.isArray(questionArr)) {
      return res.status(500).json({ error: "Invalid question from LLM" });
    }

    let questionData = sanitizeQuestion(questionArr[0], type, difficulty, numOptions);

    const savedQuestion = await Question.create({
      text: questionData.text,
      type: questionData.type,
      difficulty: questionData.difficulty,
      jobTitle,
      category,
      options: questionData.options || [],
      correctOptions: questionData.correctOptions || [],
      starterCode: questionData.starterCode || "",
      language: questionData.language || "",
      time: questionData.time,
      addedBy: "AI",
      validated: true,
    });

    res.json(savedQuestion);
  } catch (err) {
    console.error("❌ Error refreshing question:", err);
    res.status(500).json({ error: "Failed to refresh question" });
  }
});

module.exports = router;
