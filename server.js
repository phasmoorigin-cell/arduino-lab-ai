import express from "express";
import cors from "cors";
import dotenv from "dotenv";
dotenv.config();
const app = express();
app.use(express.json({limit:"100kb"}));
// Restrict CORS in production: set ALLOWED_ORIGIN to your GitHub Pages origin.
const allowed = process.env.ALLOWED_ORIGIN;
app.use(cors({origin: allowed || false}));
app.post("/api/chat", async (req,res) => {
  try {
    const {message, code=""} = req.body || {};
    if (!message || typeof message !== "string") return res.status(400).json({reply:"Пустой вопрос."});
    if (!process.env.OPENAI_API_KEY) return res.status(503).json({reply:"На сервере не задан OPENAI_API_KEY."});
    const response = await fetch("https://api.openai.com/v1/responses", {
      method:"POST",
      headers:{"Authorization":`Bearer ${process.env.OPENAI_API_KEY}`,"Content-Type":"application/json"},
      body:JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
        instructions:"Ты — терпеливый преподаватель Arduino для ученика уровня basic. Отвечай по-русски, объясняй пошагово. Учитывай безопасность электроники. Если не хватает данных, попроси модель платы, схему и полный текст ошибки. Не утверждай, что код скомпилирован или схема проверена физически.",
        input:`Вопрос пользователя:\n${message}\n\nТекущий скетч Arduino (может быть пустым):\n${String(code).slice(0,18000)}`
      })
    });
    const data = await response.json();
    if (!response.ok) return res.status(response.status).json({reply:data.error?.message || "Ошибка AI-провайдера."});
    const output = (data.output || []).flatMap(item => item.content || []).filter(x => x.type === "output_text").map(x => x.text).join("\n");
    res.json({reply:output || "Модель не вернула текстовый ответ."});
  } catch (e) { res.status(500).json({reply:"Ошибка сервера: "+e.message}); }
});
const port=process.env.PORT || 3000;
app.listen(port,()=>console.log(`Arduino Lab AI backend listening on ${port}`));