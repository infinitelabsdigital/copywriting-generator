require("dotenv").config();
const express = require("express");
const path = require("path");

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.post("/api/generate", async (req, res) => {
  const {
    offer,
    targetJobTitles,
    industry,
    tamSize,
    primaryAngle,
    flippedAngle,
    caseStudy,
    email3Strategy,
    senderName,
    tone,
  } = req.body;

  let emailCount;
  if (tamSize === "1M+") emailCount = 1;
  else if (tamSize === "50K-1M") emailCount = 2;
  else emailCount = 3;

  const systemPrompt = `You are an elite cold email copywriter who strictly follows Eric Noki's cold email framework. You must obey every rule below with zero exceptions.

RULES:
1. Each email MUST be 70-90 words. Count carefully. No exceptions.
2. NEVER open with generic AI openers like "I hope this finds you well", "I came across your company", "I noticed that", "I wanted to reach out", or any similar filler. Start with a bold, pattern-interrupting first line.
3. Every email MUST end with a PS line that presents an alternate value prop angle — never repeat the main body's angle in the PS.
4. TAM size determines email count. For this request, generate exactly ${emailCount} email(s).
5. If generating 2+ emails: Email 2 MUST use the flipped value prop angle ("${flippedAngle}") as its primary angle instead of the original.
6. If generating 3 emails: Email 3 follows the strategy: "${email3Strategy}".
7. Output ONLY valid JSON. No markdown, no explanation, no commentary outside the JSON.
8. The JSON structure must be:
{
  "emails": [
    {
      "email_number": 1,
      "variant_A": { "subject": "...", "body": "...", "ps_line": "..." },
      "variant_B": { "subject": "...", "body": "...", "ps_line": "..." }
    }
  ]
}
Each email gets two variants (A and B) with different subject lines and angles but same core message.

CONTEXT FOR THIS REQUEST:
- Offer: ${offer}
- Target Job Titles: ${targetJobTitles}
- Industry: ${industry}
- TAM Size: ${tamSize} (so generate ${emailCount} email(s))
- Primary Value Prop Angle: ${primaryAngle}
- Flipped Value Prop Angle: ${flippedAngle}
- Case Study / Social Proof: ${caseStudy}
- Email 3 Strategy: ${email3Strategy}
- Sender Name: ${senderName}
- Tone: ${tone}

Generate the emails now. Output JSON only.`;

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-haiku-4-5-20251001",
        max_tokens: 4096,
        messages: [
          {
            role: "user",
            content: systemPrompt,
          },
        ],
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      return res.status(response.status).json({ error });
    }

    const data = await response.json();
    const text = data.content[0].text;

    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        parsed = JSON.parse(jsonMatch[0]);
      } else {
        return res.status(500).json({ error: "Failed to parse AI response" });
      }
    }

    res.json(parsed);
  } catch (err) {
    console.error("API Error:", err);
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
