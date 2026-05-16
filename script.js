const tabs = document.querySelectorAll(".tab");
const forms = document.querySelectorAll(".service-form");
const resultTitle = document.querySelector("#result-title");
const results = document.querySelector("#results");
const clearButton = document.querySelector("#clear-results");
const appConfig = window.CREATIVE_STUDIO_CONFIG || {};
const geminiApiKey = appConfig.GEMINI_API_KEY || "";
const geminiModel = appConfig.GEMINI_MODEL || "gemini-1.5-flash";

const serviceTitles = {
  social: "Social media assets",
  copywriting: "Detailed copywriting",
  banner: "Generated banner image",
  image: "Generated image",
};

const platformConfig = {
  instagram: {
    label: "Instagram",
    ratio: "1:1",
    size: [1080, 1080],
    tone: "visual, punchy, and hashtag-led",
    accent: "#ff7a1a",
  },
  facebook: {
    label: "Facebook",
    ratio: "1.91:1",
    size: [1200, 628],
    tone: "community-first and benefit-led",
    accent: "#2f8fe8",
  },
  x: {
    label: "X",
    ratio: "16:9",
    size: [1200, 675],
    tone: "short, sharp, and timely",
    accent: "#171725",
  },
  linkedin: {
    label: "LinkedIn",
    ratio: "1.91:1",
    size: [1200, 628],
    tone: "professional and brand-building",
    accent: "#12715b",
  },
};

function setActiveTab(tabName) {
  tabs.forEach((tab) => tab.classList.toggle("active", tab.dataset.tab === tabName));
  forms.forEach((form) => form.classList.toggle("active", form.dataset.panel === tabName));
  resultTitle.textContent = serviceTitles[tabName];
}

tabs.forEach((tab) => {
  tab.addEventListener("click", () => setActiveTab(tab.dataset.tab));
});

clearButton.addEventListener("click", () => {
  results.className = "results-empty";
  results.innerHTML = "<p>Generated creative will appear here.</p>";
});

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function getKeywords(prompt) {
  return prompt
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 4)
    .slice(0, 5);
}

function titleCase(value) {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 5)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

function buildHeadline(prompt, fallback = "New journeys now boarding") {
  const keywords = titleCase(prompt);
  return keywords ? `${keywords} with IndiGo` : fallback;
}

function svgDataUrl(svg) {
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function wrapText(text, maxChars) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines = [];
  let current = "";

  words.forEach((word) => {
    const next = current ? `${current} ${word}` : word;
    if (next.length > maxChars && current) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  });

  if (current) lines.push(current);
  return lines.slice(0, 4);
}

function makeCreativeImage({ width, height, headline, subline, accent, platform }) {
  const safeHeadline = escapeHtml(headline);
  const safeSubline = escapeHtml(subline);
  const headlineLines = wrapText(safeHeadline, width > height ? 28 : 18);
  const textY = height * 0.33;
  const lineHeight = Math.max(42, Math.round(height * 0.075));
  const fontSize = Math.max(34, Math.min(76, Math.round(width / 15)));
  const subSize = Math.max(20, Math.min(34, Math.round(width / 32)));
  const brandSize = Math.max(20, Math.min(32, Math.round(width / 42)));
  const platformSize = Math.max(16, Math.min(24, Math.round(width / 55)));

  const headlineTspans = headlineLines
    .map((line, index) => `<tspan x="8%" dy="${index === 0 ? 0 : lineHeight}">${line}</tspan>`)
    .join("");

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#ffffff"/>
          <stop offset="0.52" stop-color="#eef1ff"/>
          <stop offset="1" stop-color="${accent}"/>
        </linearGradient>
        <linearGradient id="wing" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#1a1aaf"/>
          <stop offset="1" stop-color="#10106c"/>
        </linearGradient>
      </defs>
      <rect width="100%" height="100%" fill="url(#bg)"/>
      <circle cx="${width * 0.84}" cy="${height * 0.18}" r="${Math.min(width, height) * 0.16}" fill="#ff7a1a" opacity="0.28"/>
      <path d="M${width * 0.08} ${height * 0.78} C${width * 0.28} ${height * 0.61}, ${width * 0.58} ${height * 0.62}, ${width * 0.9} ${height * 0.43}" fill="none" stroke="#1a1aaf" stroke-width="${Math.max(7, width / 95)}" stroke-linecap="round" opacity="0.24"/>
      <g transform="translate(${width * 0.56} ${height * 0.58}) rotate(-8)">
        <path d="M0 0 C${width * 0.12} -${height * 0.04}, ${width * 0.27} -${height * 0.06}, ${width * 0.37} -${height * 0.03} C${width * 0.4} -${height * 0.02}, ${width * 0.41} ${height * 0.04}, ${width * 0.37} ${height * 0.06} C${width * 0.25} ${height * 0.12}, ${width * 0.1} ${height * 0.1}, -${width * 0.04} ${height * 0.05} Z" fill="url(#wing)"/>
        <path d="M${width * 0.1} ${height * 0.035} L${width * 0.03} ${height * 0.13} L-${width * 0.02} ${height * 0.12} L${width * 0.04} ${height * 0.03} Z" fill="#ff7a1a"/>
      </g>
      <text x="8%" y="13%" font-family="Arial, sans-serif" font-size="${brandSize}" font-weight="800" fill="#1a1aaf">6E Creative Studio</text>
      <text x="8%" y="${textY}" font-family="Arial, sans-serif" font-size="${fontSize}" font-weight="900" fill="#10106c">${headlineTspans}</text>
      <text x="8%" y="${height * 0.71}" font-family="Arial, sans-serif" font-size="${subSize}" font-weight="700" fill="#26324a">${safeSubline}</text>
      <rect x="${width * 0.08}" y="${height * 0.8}" width="${width * 0.24}" height="${height * 0.075}" rx="10" fill="#1a1aaf"/>
      <text x="${width * 0.105}" y="${height * 0.85}" font-family="Arial, sans-serif" font-size="${platformSize}" font-weight="800" fill="#ffffff">${escapeHtml(platform)}</text>
    </svg>`;

  return svgDataUrl(svg);
}

function hashText(value) {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(index);
    hash |= 0;
  }
  return Math.abs(hash);
}

function getGenericPalette(prompt, style) {
  const palettes = [
    ["#0f172a", "#38bdf8", "#f8fafc", "#f97316"],
    ["#14213d", "#fca311", "#e5e5e5", "#ffffff"],
    ["#233d4d", "#fe7f2d", "#fcca46", "#a1c181"],
    ["#2b2d42", "#8d99ae", "#edf2f4", "#ef233c"],
    ["#183a37", "#efd6ac", "#c44900", "#04151f"],
    ["#321325", "#5f0f40", "#9a031e", "#fb8b24"],
  ];
  return palettes[hashText(`${prompt}-${style}`) % palettes.length];
}

function makeGenericImage({ width, height, title, prompt, style, palette }) {
  const [dark, accent, soft, warm] = palette;
  const safeTitle = escapeHtml(title);
  const safePrompt = escapeHtml(prompt);
  const safeStyle = escapeHtml(style);
  const titleLines = wrapText(safeTitle, width > height ? 30 : 20);
  const titleTspans = titleLines
    .map((line, index) => `<tspan x="8%" dy="${index === 0 ? 0 : Math.max(40, height * 0.07)}">${line}</tspan>`)
    .join("");
  const seed = hashText(`${prompt}-${style}`);
  const orbOne = 18 + (seed % 24);
  const orbTwo = 58 + (seed % 18);
  const shapeShift = seed % 80;
  const titleSize = Math.max(34, Math.min(82, Math.round(width / 15)));
  const metaSize = Math.max(17, Math.min(28, Math.round(width / 46)));

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
      <defs>
        <linearGradient id="genericBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="${soft}"/>
          <stop offset="0.55" stop-color="#ffffff"/>
          <stop offset="1" stop-color="${accent}"/>
        </linearGradient>
        <linearGradient id="shape" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="${dark}"/>
          <stop offset="1" stop-color="${warm}"/>
        </linearGradient>
        <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="${Math.max(10, height * 0.025)}" stdDeviation="${Math.max(12, width * 0.018)}" flood-color="${dark}" flood-opacity="0.2"/>
        </filter>
      </defs>
      <rect width="100%" height="100%" fill="url(#genericBg)"/>
      <circle cx="${width * 0.78}" cy="${height * 0.22}" r="${Math.min(width, height) * (orbOne / 100)}" fill="${warm}" opacity="0.35"/>
      <circle cx="${width * 0.22}" cy="${height * 0.78}" r="${Math.min(width, height) * 0.18}" fill="${accent}" opacity="0.18"/>
      <path d="M${width * 0.48} ${height * 0.28} C${width * 0.68} ${height * 0.08}, ${width * 0.92} ${height * 0.32}, ${width * 0.74} ${height * 0.55} C${width * 0.56} ${height * 0.8}, ${width * 0.28} ${height * 0.68}, ${width * 0.38} ${height * 0.45} Z" fill="url(#shape)" opacity="0.94" filter="url(#shadow)"/>
      <path d="M${width * 0.08} ${height * 0.62} C${width * 0.3} ${height * 0.47}, ${width * 0.55} ${height * ((orbTwo + shapeShift / 10) / 100)}, ${width * 0.92} ${height * 0.62}" fill="none" stroke="${dark}" stroke-width="${Math.max(5, width / 130)}" stroke-linecap="round" opacity="0.2"/>
      <rect x="${width * 0.08}" y="${height * 0.1}" width="${width * 0.22}" height="${height * 0.06}" rx="10" fill="${dark}" opacity="0.92"/>
      <text x="${width * 0.105}" y="${height * 0.14}" font-family="Arial, sans-serif" font-size="${metaSize}" font-weight="800" fill="#ffffff">AI IMAGE</text>
      <text x="8%" y="${height * 0.32}" font-family="Arial, sans-serif" font-size="${titleSize}" font-weight="900" fill="${dark}">${titleTspans}</text>
      <text x="8%" y="${height * 0.82}" font-family="Arial, sans-serif" font-size="${metaSize}" font-weight="800" fill="${dark}">${safeStyle}</text>
      <text x="8%" y="${height * 0.89}" font-family="Arial, sans-serif" font-size="${Math.max(14, metaSize * 0.78)}" fill="${dark}" opacity="0.72">${safePrompt.slice(0, 115)}</text>
    </svg>`;

  return svgDataUrl(svg);
}

function renderResults(html) {
  results.className = "result-stack";
  results.innerHTML = html;
}

function renderLoading(label) {
  results.className = "results-empty";
  results.innerHTML = `<p>${escapeHtml(label)}</p>`;
}

function renderError(message) {
  results.className = "result-stack";
  results.innerHTML = `
    <article class="copy-doc">
      <h4>Generation failed</h4>
      <p>${escapeHtml(message)}</p>
      <p>Check that the local AI server is running and that the Gemini key/model has image-generation access.</p>
    </article>
  `;
}

function setFormBusy(form, busy) {
  const button = form.querySelector('button[type="submit"]');
  if (!button) return;
  button.disabled = busy;
  button.dataset.originalText = button.dataset.originalText || button.textContent;
  button.textContent = busy ? "Generating..." : button.dataset.originalText;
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

async function generateWithGemini(prompt) {
  const response = await fetch("/api/text", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error || `Gemini text request failed: ${response.status}`);
  }

  return response.json();
}

async function generateImageWithGemini(prompt) {
  const response = await fetch("/api/image", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error || `Gemini image request failed: ${response.status}`);
  }

  return response.json();
}

function fallbackSocialAssets(prompt, selectedPlatforms) {
  const campaignHeadline = buildHeadline(prompt);
  const keywords = getKeywords(prompt);

  return selectedPlatforms.map((platformKey) => {
    const config = platformConfig[platformKey];
    const hashtags = ["#IndiGo", "#GoIndiGo", "#LetsIndiGo", ...keywords.map((word) => `#${word}`)].slice(0, 7);
    const caption =
      platformKey === "x"
        ? `${campaignHeadline}. Fast booking, clear fares, and more reasons to fly 6E. ${hashtags.slice(0, 2).join(" ")}`
        : platformKey === "linkedin"
          ? `${campaignHeadline}. A focused campaign built around reliability, reach, and customer-first travel. IndiGo can position this announcement with clear benefits, strong route context, and a confident call to action.`
          : `${campaignHeadline}. Turn the campaign into a travel moment customers can picture immediately, with clear value, strong urgency, and a simple booking action.`;

    return {
      platform: platformKey,
      caption,
      hashtags,
      image_headline: campaignHeadline,
      image_subline: `Tailored for ${config.label}: ${config.tone}`,
      image_prompt: `Create a polished ${config.label} social media image for this campaign: ${prompt}. ${config.ratio} composition, original visual, platform-specific mood, no placeholder graphics.`,
    };
  });
}

async function getSocialAssets(prompt, selectedPlatforms) {
  const aiPrompt = `
You are an IndiGo Airlines creative strategist. Generate unique social media creative for each requested platform.
Campaign prompt: ${prompt}
Platforms: ${selectedPlatforms.join(", ")}

Return only JSON:
{
  "assets": [
    {
      "platform": "instagram|facebook|x|linkedin",
      "caption": "platform-specific post copy",
      "hashtags": ["#tag"],
      "image_headline": "short headline for the generated image",
      "image_subline": "short visual subline",
      "image_prompt": "detailed image-generation prompt for this exact platform and campaign"
    }
  ]
}`;

  try {
    const ai = await generateWithGemini(aiPrompt);
    if (Array.isArray(ai?.assets)) {
      return ai.assets.filter((asset) => selectedPlatforms.includes(asset.platform));
    }
  } catch (error) {
    console.warn(error);
  }

  return fallbackSocialAssets(prompt, selectedPlatforms);
}

document.querySelector("#social-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const prompt = document.querySelector("#social-prompt").value.trim();
  const selectedPlatforms = [...document.querySelectorAll('input[name="platform"]:checked')].map(
    (input) => input.value,
  );

  if (!selectedPlatforms.length) {
    renderResults(`<div class="copy-doc"><h4>No platforms selected</h4><p>Please select at least one platform.</p></div>`);
    return;
  }

  setFormBusy(form, true);
  renderLoading("Generating platform-specific assets with Gemini...");

  try {
    const assets = await getSocialAssets(prompt, selectedPlatforms);
    const cards = [];
    for (const asset of assets) {
        const platformKey = asset.platform;
        const config = platformConfig[platformKey] || platformConfig.instagram;
        const hashtags = Array.isArray(asset.hashtags) ? asset.hashtags : [];
        const imagePrompt =
          asset.image_prompt ||
          `Generate a ${config.label} social media image for: ${prompt}. ${config.ratio} aspect ratio, ${config.tone}, visually distinct from other platforms.`;
        const generatedImage = await generateImageWithGemini(imagePrompt);

      cards.push(`
        <article class="asset-card">
          <img src="${generatedImage.image}" alt="${config.label} generated creative" />
          <div class="asset-body">
            <h4>${config.label}</h4>
            <p>${escapeHtml(asset.caption || "")}</p>
            <p class="hashtags">${escapeHtml(hashtags.join(" "))}</p>
            <p><strong>Image prompt:</strong> ${escapeHtml(imagePrompt)}</p>
            <p><strong>Image model:</strong> ${escapeHtml(generatedImage.model || "")}</p>
          </div>
        </article>`);
    }

    renderResults(cards.join(""));
  } catch (error) {
    renderError(error.message);
  } finally {
    setFormBusy(form, false);
  }
});

function fallbackCopy(prompt, channel, tone) {
  const headline = buildHeadline(prompt, "Book your next journey with IndiGo");
  const keywords = getKeywords(prompt);
  return {
    headline,
    subheadline:
      "Make the campaign feel immediate, useful, and easy to act on for travellers who want dependable fares, clear choices, and a smoother booking experience.",
    body: `${prompt} This campaign should open with the customer benefit, explain why the offer matters now, and close with one direct booking action. The tone should remain ${tone.toLowerCase()}, while still sounding unmistakably like IndiGo: simple, efficient, optimistic, and travel-ready.`,
    support:
      "Use the first line to create momentum. The middle section should expand the value proposition with practical details such as route, timing, fare advantage, convenience, or new service benefit. The final line should remove hesitation and make the next step obvious.",
    ctas: ["Book your 6E journey today", "Explore fares now", "Plan your next takeoff"],
    variants: [
      "Conversion-led: Limited-period value, clear urgency, direct booking CTA.",
      "Brand-led: Reliable travel, wide network, customer confidence.",
      "Experience-led: Destination emotion, ease of planning, joyful departure moment.",
    ],
    keywords: keywords.length ? keywords : ["IndiGo", "flight", "travel", "booking"],
    channel,
  };
}

async function getCopy(prompt, channel, tone) {
  const aiPrompt = `
You are a senior IndiGo Airlines copywriter. Create detailed marketing copy.
Prompt: ${prompt}
Channel: ${channel}
Tone: ${tone}

Return only JSON:
{
  "headline": "",
  "subheadline": "",
  "body": "",
  "support": "",
  "ctas": ["", "", ""],
  "variants": ["", "", ""],
  "keywords": ["", "", ""],
  "channel": ""
}`;

  try {
    const ai = await generateWithGemini(aiPrompt);
    if (ai?.headline && ai?.body) return ai;
  } catch (error) {
    console.warn(error);
  }

  return fallbackCopy(prompt, channel, tone);
}

document.querySelector("#copy-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const prompt = document.querySelector("#copy-prompt").value.trim();
  const channel = document.querySelector("#copy-channel").value;
  const tone = document.querySelector("#copy-tone").value;

  setFormBusy(form, true);
  renderLoading("Writing detailed campaign copy with Gemini...");

  try {
    const copy = await getCopy(prompt, channel, tone);

  renderResults(`
    <article class="copy-doc">
      <h4>Primary headline</h4>
      <p><strong>${escapeHtml(copy.headline || "")}</strong></p>

      <h4>Subheadline</h4>
      <p>${escapeHtml(copy.subheadline || "")}</p>

      <h4>Detailed ${escapeHtml(copy.channel || channel)} copy</h4>
      <p>${escapeHtml(copy.body || "")}</p>
      <p>${escapeHtml(copy.support || "")}</p>

      <h4>CTA options</h4>
      <ul>${(copy.ctas || []).map((cta) => `<li>${escapeHtml(cta)}</li>`).join("")}</ul>

      <h4>Creative variants</h4>
      <ul>${(copy.variants || []).map((variant) => `<li>${escapeHtml(variant)}</li>`).join("")}</ul>

      <h4>SEO and campaign keywords</h4>
      <p>${escapeHtml((copy.keywords || []).join(", "))}</p>
    </article>
  `);
  } finally {
    setFormBusy(form, false);
  }
});

async function getBannerDirection(prompt, text) {
  const fallback = {
    headline: text,
    subline: buildHeadline(prompt, "Fresh travel news from IndiGo"),
    mood: "IndiGo blue, white, orange accents, optimistic aviation campaign",
    image_prompt: `Generate a finished airline announcement banner image for: ${prompt}. Include the readable text "${text}" as part of the banner design. Professional campaign layout.`,
  };

  const aiPrompt = `
You are an IndiGo Airlines creative director. Create short banner text direction.
Banner prompt: ${prompt}
Required text inside image: ${text}

Return only JSON:
{
  "headline": "must include or preserve the required banner text",
  "subline": "short supporting line",
  "mood": "brief visual direction",
  "image_prompt": "detailed prompt for generating the final banner image, including the exact required banner text"
}`;

  try {
    const ai = await generateWithGemini(aiPrompt);
    if (ai?.headline) return { ...fallback, ...ai };
  } catch (error) {
    console.warn(error);
  }

  return fallback;
}

document.querySelector("#banner-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const prompt = document.querySelector("#banner-prompt").value.trim();
  const width = Number(document.querySelector("#banner-width").value);
  const height = Number(document.querySelector("#banner-height").value);
  const text = document.querySelector("#banner-text").value.trim();

  if (width < 320 || height < 240) {
    renderResults(`<div class="copy-doc"><h4>Invalid dimensions</h4><p>Use at least 320px wide and 240px tall.</p></div>`);
    return;
  }

  setFormBusy(form, true);
  renderLoading("Generating banner direction with Gemini...");

  try {
    const direction = await getBannerDirection(prompt, text);
    const imagePrompt = `${direction.image_prompt || prompt}
Required image dimensions: ${width} x ${height}.
The final image must include readable marketing text: "${text}".
Create a complete finished banner image, not a wireframe or template.`;
    const generatedImage = await generateImageWithGemini(imagePrompt);

  renderResults(`
    <article class="asset-card">
      <img src="${generatedImage.image}" alt="Generated banner with campaign text" />
      <div class="asset-body">
        <h4>Banner image</h4>
        <p><strong>Prompt:</strong> ${escapeHtml(prompt)}</p>
        <p><strong>Text embedded:</strong> ${escapeHtml(text)}</p>
        <p><strong>AI direction:</strong> ${escapeHtml(direction.mood || "")}</p>
        <p><strong>Image prompt:</strong> ${escapeHtml(imagePrompt)}</p>
        <p class="banner-meta">Requested dimensions: ${width} x ${height}px. Generated with ${escapeHtml(generatedImage.model || "Gemini image model")}.</p>
        <a class="download-button" href="${generatedImage.image}" download="generated-banner.png">Download banner</a>
      </div>
    </article>
  `);
  } catch (error) {
    renderError(error.message);
  } finally {
    setFormBusy(form, false);
  }
});

function parseSize(size) {
  const [width, height] = size.split("x").map((value) => Number(value));
  return { width, height };
}

function fallbackImageDirection(prompt, style) {
  const promptTitle = titleCase(prompt) || "Generated visual concept";
  return {
    title: promptTitle,
    refined_prompt: `${prompt}. Style: ${style}. Compose the image with a clear subject, intentional lighting, strong foreground-background separation, and polished production detail.`,
    composition:
      "Use a strong central subject, layered depth, controlled contrast, and enough negative space for the image to feel professionally composed.",
    style_notes: style,
  };
}

async function getImageDirection(prompt, style) {
  const aiPrompt = `
You are a professional AI image prompt engineer. Improve the user's idea into a strong image generation direction.
This is not specific to IndiGo or airlines. It can be about anything.

User image idea: ${prompt}
Requested style: ${style}

Return only JSON:
{
  "title": "short visual title, max 7 words",
  "refined_prompt": "a detailed image-generation prompt with subject, scene, composition, lighting, camera/view, color, and detail",
  "composition": "short composition guidance",
  "style_notes": "short style guidance"
}`;

  try {
    const ai = await generateWithGemini(aiPrompt);
    if (ai?.refined_prompt) return { ...fallbackImageDirection(prompt, style), ...ai };
  } catch (error) {
    console.warn(error);
  }

  return fallbackImageDirection(prompt, style);
}

document.querySelector("#image-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const prompt = document.querySelector("#image-prompt").value.trim();
  const style = document.querySelector("#image-style").value;
  const size = document.querySelector("#image-size").value;
  const { width, height } = parseSize(size);

  setFormBusy(form, true);
  renderLoading("Improving the image prompt and generating a preview...");

  try {
    const direction = await getImageDirection(prompt, style);
    const imagePrompt = `${direction.refined_prompt || prompt}
Requested output size: ${width} x ${height}.
Generate a complete high-quality image. Do not include explanatory text, UI chrome, or placeholder elements.`;
    const generatedImage = await generateImageWithGemini(imagePrompt);

    renderResults(`
      <article class="asset-card">
        <img src="${generatedImage.image}" alt="Generated generic image preview" />
        <div class="asset-body">
          <h4>${escapeHtml(direction.title || "Generated image")}</h4>
          <p><strong>Original prompt:</strong> ${escapeHtml(prompt)}</p>
          <p><strong>Improved image prompt:</strong> ${escapeHtml(direction.refined_prompt || "")}</p>
          <p><strong>Composition:</strong> ${escapeHtml(direction.composition || "")}</p>
          <p><strong>Style:</strong> ${escapeHtml(direction.style_notes || style)}</p>
          <p class="banner-meta">Requested size: ${width} x ${height}px. Generated with ${escapeHtml(generatedImage.model || "Gemini image model")}.</p>
          <a class="download-button" href="${generatedImage.image}" download="generated-image.png">Download image</a>
        </div>
      </article>
    `);
  } catch (error) {
    renderError(error.message);
  } finally {
    setFormBusy(form, false);
  }
});
