const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const app = express();

// -----------------------------
// Middleware
// -----------------------------
app.use(cors());
app.use(express.json());

// -----------------------------
// Routes
// -----------------------------
app.use("/api/tests", require("./routes/test"));
app.use("/api/send-test", require("./routes/sendTest"));
app.use("/api/candidate-tests", require("./routes/candidateTest"));
app.use("/api/questions-ollama", require("./routes/questionsOllama")); 

// -----------------------------
// MongoDB connection & server start
// -----------------------------
const PORT = process.env.PORT || 5000;
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("✅ Connected to MongoDB");
    app.listen(PORT, "0.0.0.0", () =>
      console.log(`✅ Server running on port ${PORT}`)
    );
  })
  .catch((err) => console.error("❌ MongoDB connection failed:", err));