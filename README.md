# AI Campaign System With Image Generation

A local AI campaign portal for generating:

- Social media copy and a different AI image per platform
- Detailed copywriting from a user prompt
- Banner images with user-provided banner text and dimensions
- Generic AI images from any prompt

## Run

Set your Gemini API key:

```bash
export GEMINI_API_KEY="your_gemini_api_key_here"
```

Start the app:

```bash
npm start
```

Open:

```text
http://localhost:4177
```

## Models

Defaults:

- Text: `gemini-2.5-flash`
- Image: `gemini-2.5-flash-image`

You can override them with:

```bash
export GEMINI_TEXT_MODEL="gemini-2.5-flash"
export GEMINI_IMAGE_MODEL="gemini-2.5-flash-image"
```
