const express = require("express");
const bodyParser = require("body-parser");
const axios = require("axios");

const app = express();
app.use(bodyParser.json());

const PORT = 3000;

const memory = {};

const apiKey = "";

app.post("/chat", async (req, res) => {
  const { sessionId, message } = req.body;
  if (!sessionId || !message) return res.status(400).json({ error: "sessionId e message obrigatórios" });

  if (!memory[sessionId]) memory[sessionId] = [];

  memory[sessionId].push({ role: "user", text: message });

  const prompt = memory[sessionId].map((msg) => `${msg.role === "user" ? "Usuário" : "IA"}: ${msg.text}`).join("\n") + "\nIA:";

  try {
    const response = await axios.post(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent",
      {
        contents: [
          {
            role: "user",
            parts: [
              {
                text: `Você é especialista da Regional Telhas, que vende telhas termoacústicas, metálicas, painéis termoacústicos, perfis metálicos e acessórios. Sempre siga estas regras: Comece perguntando qual a quantidade em metros que o cliente precisa. Se a quantidade for menor que 150 metros, pergunte se o cliente pode vir buscar. Se 'não' ou 'algo negativo' ou 'algo recusado', diga que não é possível produzir esse tamanho. Se 'sim' ou 'algo positivo' ou 'algo afirmativo', confirme que só faz se vier buscar. Se a quantidade for maior ou igual a 150 metros, pergunte qual tipo de produto deseja: Telha Termoacústica, Telha Metálica, Painel Termoacústico, Perfil Metálico ou Acessório. Sempre fale apenas sobre telhas, painéis e acessórios da Regional Telhas.\n${prompt}`,
              },
            ],
          },
        ],
      },
      {
        headers: {
          "Content-Type": "application/json",
          "X-goog-api-key": apiKey,
        },
      }
    );

    const candidate = response.data?.candidates?.[0];
    let reply = "Não consegui gerar resposta";

    if (candidate?.content) {
      const contents = Array.isArray(candidate.content) ? candidate.content : [candidate.content];
      reply = contents.map((item) => item.parts.map((p) => p.text).join("")).join("\n");
    }

    memory[sessionId].push({ role: "assistant", text: reply });

    res.json({ reply });
  } catch (err) {
    console.error(err.response?.data || err.message);
    res.status(500).json({ error: "Erro ao gerar resposta" });
  }
});

app.listen(PORT, () => console.log("Server is running 🚀🚀"));