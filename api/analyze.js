export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { title, sideA, sideB, sourceA, sourceB } = req.body;

  if (!title) {
    return res.status(400).json({ error: 'Title is required' });
  }

  const prompt = `You are a neutral war news signal analyst. Analyze the following news event and the two sides' claims.

EVENT: ${title}

SIDE A claims: ${sideA || 'No statement'}
Side A sources: ${sourceA || 'Unknown'}

SIDE B claims/response: ${sideB || 'Silent / No statement'}
Side B sources: ${sourceB || 'Unknown'}

Based on this, provide a JSON response with:
1. "probability": a number 0-100 representing how likely the event is true
2. "status": one of "confirmed", "pending", or "disputed"
3. "reasoning": 2-3 sentences explaining your signal analysis

Rules:
- If both sides confirm: 90-100%, status "confirmed"
- If one side claims, other is silent: 55-80%, status "pending"  
- If one side claims, other actively denies: 20-45%, status "disputed"

Respond ONLY with valid JSON, no other text.`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.3 }
        })
      }
    );

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const clean = text.replace(/```json|```/g, '').trim();
    const result = JSON.parse(clean);

    return res.status(200).json(result);
  } catch (error) {
    return res.status(500).json({ error: 'Analysis failed', details: error.message });
  }
}
