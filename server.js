import express from "express";
import cors from "cors";
import fetch from "node-fetch";
import dotenv from "dotenv";
import multer from "multer";
import fs from "fs";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// 👇 FRONTEND CONNECT KARNE KE LIYE
app.use(express.static("public"));

const upload = multer({ dest: "uploads/" });

/* ===============================
   TEXT WASTE ANALYSIS (GEMINI)
================================ */
app.post("/analyze-waste", async (req, res) => {
  try {
    const prompt = `
You are a smart waste management AI.
Classify this waste and tell:
1. Waste type
2. Disposal method
3. Environmental tip

Waste: ${req.body.waste}
`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }]
        })
      }
    );

    const data = await response.json();
    res.json(data.candidates[0].content.parts[0].text);
  } catch (error) {
    res.status(500).json("Error analyzing waste");
  }
});

/* ===============================
   IMAGE WASTE ANALYSIS (GEMINI)
================================ */
app.post("/analyze-image", upload.single("image"), async (req, res) => {
  try {
    // 🔴 Agar image hi upload nahi hui
    if (!req.file) {
      return res.json("No image uploaded");
    }

    const imageBase64 = fs.readFileSync(req.file.path, "base64");

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro-vision:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: "Identify the waste type and disposal method" },
                {
                  inlineData: {
                    mimeType: req.file.mimetype,
                    data: imageBase64
                  }
                }
              ]
            }
          ]
        })
      }
    );

    const data = await response.json();

    // 🔴 Agar Gemini response hi na de
    if (!data.candidates) {
      return res.json("Image analysis under maintenance");
    }

    res.json(data.candidates[0].content.parts[0].text);

  } catch (err) {
    console.log(err);
    res.json("Image analysis temporarily unavailable");
  }
});

/* ===============================
   IOT BIN SIMULATION
================================ */
app.get("/iot-data", (req, res) => {
  res.json([
    { location: "Hostel", fill: Math.floor(Math.random() * 100) },
    { location: "Canteen", fill: Math.floor(Math.random() * 100) },
    { location: "Library", fill: Math.floor(Math.random() * 100) }
  ]);
});

/* ===============================
   SERVER START
================================ */
app.listen(5000, () => {
  console.log("Server running on http://localhost:5000");
});

