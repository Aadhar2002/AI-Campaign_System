import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL(".", import.meta.url));
const PORT = Number(process.env.PORT || 4177);
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const TEXT_MODEL = process.env.GEMINI_TEXT_MODEL || "gemini-2.5-flash";
const IMAGE_MODELS = [
  process.env.GEMINI_IMAGE_MODEL,
  "gemini-2.5-flash-image",
  "gemini-3-pro-image-preview",
  "nano-banana-pro-preview",
  "gemini-3.1-flash-image-preview",
].filter(Boolean);

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
};

function sendJson(response, status, payload) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  response.end(JSON.stringify(payload));
}

async function readRequestJson(request) {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  const body = Buffer.concat(chunks).toString("utf-8");
  return body ? JSON.parse(body) : {};
}

function extractJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      return JSON.parse(match[0]);
    } catch {
      return null;
    }
  }
}

async function callGemini(model, body) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data?.error?.message || `Gemini request failed with ${response.status}`;
    throw new Error(message);
  }
  return data;
}

async function generateJson(prompt) {
  if (!GEMINI_API_KEY) throw new Error("Missing GEMINI_API_KEY environment variable.");
  const data = await callGemini(TEXT_MODEL, {
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.8,
      responseMimeType: "application/json",
    },
  });
  const text = data?.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("\n") || "";
  const parsed = extractJson(text);
  if (!parsed) throw new Error("Gemini did not return valid JSON.");
  return parsed;
}

async function generateImage(prompt) {
  if (!GEMINI_API_KEY) throw new Error("Missing GEMINI_API_KEY environment variable.");
  const errors = [];
  for (const model of IMAGE_MODELS) {
    try {
      const data = await callGemini(model, {
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.9,
          responseModalities: ["TEXT", "IMAGE"],
        },
      });

      const parts = data?.candidates?.[0]?.content?.parts || [];
      const imagePart = parts.find((part) => part.inlineData?.data);
      const text = parts.map((part) => part.text || "").filter(Boolean).join("\n");

      if (imagePart?.inlineData?.data) {
        const mimeType = imagePart.inlineData.mimeType || "image/png";
        return {
          model,
          prompt,
          text,
          image: `data:${mimeType};base64,${imagePart.inlineData.data}`,
        };
      }

      errors.push(`${model}: no image returned`);
    } catch (error) {
      errors.push(`${model}: ${error.message}`);
    }
  }

  throw new Error(`Image generation failed. ${errors.join(" | ")}`);
}

async function serveStatic(pathname, response) {
  const requested = pathname === "/" ? "/index.html" : pathname;
  const normalized = normalize(requested).replace(/^(\.\.[/\\])+/, "");
  const filePath = join(ROOT, normalized);
  const content = await readFile(filePath);
  const type = MIME_TYPES[extname(filePath)] || "application/octet-stream";
  response.writeHead(200, { "Content-Type": type });
  response.end(content);
}

const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url || "/", `http://${request.headers.host}`);

    if (request.method === "POST" && url.pathname === "/api/text") {
      const { prompt } = await readRequestJson(request);
      if (!prompt) return sendJson(response, 400, { error: "Missing prompt." });
      return sendJson(response, 200, await generateJson(prompt));
    }

    if (request.method === "POST" && url.pathname === "/api/image") {
      const { prompt } = await readRequestJson(request);
      if (!prompt) return sendJson(response, 400, { error: "Missing prompt." });
      return sendJson(response, 200, await generateImage(prompt));
    }

    if (request.method === "GET") {
      return await serveStatic(url.pathname, response);
    }

    sendJson(response, 405, { error: "Method not allowed." });
  } catch (error) {
    if (request.method === "GET") {
      response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      response.end("Not found");
    } else {
      sendJson(response, 500, { error: error.message });
    }
  }
});

server.listen(PORT, () => {
  console.log(`6E Creative Studio running at http://localhost:${PORT}`);
});
