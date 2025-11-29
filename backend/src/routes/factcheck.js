// routes/factcheck.js
import express from "express";
import axios from "axios";

const router = express.Router();

router.post("/check", async (req, res) => {
  try {
    const { claim, source_url } = req.body;

    const response = await axios.post(
      "https://sarangch.app.n8n.cloud/webhook-test/factline-claim",
      {
        user_id: "frontend-user",
        claim: claim,
        source_url: source_url || ""
      },
      {
        headers: {
          "Content-Type": "application/json",
          "x-factline-key": "your-secret-key" // only if you added this to n8n
        }
      }
    );

    // Return to frontend
    return res.json(response.data);

  } catch (err) {
    console.error(err.message);
    return res.status(500).json({ error: "Factline agent error" });
  }
});

export default router;
