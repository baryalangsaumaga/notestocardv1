# Notes to Card 📇✨

**Notes to Card** is an AI-powered study companion designed for students to automatically turn lecture notes, textbook PDFs, slides, image snippets, and raw study material into structured flashcards and interactive practice quizzes.

Powered by **Gemini 3.6 Flash** (Server AI) and local **WebLLM** (Llama-3.2-3B via WebGPU), Notes to Card provides fast, tailored flashcard generation with active recall and spaced repetition features.

---

## 🌟 Key Features

- 📑 **Multi-Format Note Parsing**: Upload or paste PDF files, TXT documents, slides, images, or raw text.
- ⚡ **Dual AI Engines**:
  - **Server AI (Gemini 3.6 Flash)**: Fast server-side flashcard generation.
  - **Local WebLLM (In-Browser Llama-3.2-3B)**: 100% private in-browser generation using WebGPU.
- 🎯 **Custom Flashcard Types**: Supports Concept/Definition, True or False, Multiple Choice, and Question & Answer flashcard formats.
- 🧠 **Interactive Quiz Mode**: Test your knowledge with automatically generated practice quizzes featuring instant scoring and feedback.
- 📊 **Spaced Repetition & Performance Analytics**: Track mastery per deck, review schedules, and study streaks.
- 📦 **Export & Import**: Export flashcard decks to JSON or printable study sheets.

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/baryalangsaumaga/notestocard.git
   cd notestocard
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Set up Environment Variables:**
   Create a `.env` file in the root directory and specify your Gemini API key:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   ```

4. **Run the local dev server:**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` in your browser.

---

## 📱 Mobile Setup with Capacitor

Notes to Card is configured for native mobile cross-platform build using **Capacitor** (`com.notestocard.app`).

### Initializing Mobile Projects

1. **Build the web application:**
   ```bash
   npm run build
   ```

2. **Add Native Android & iOS Platforms:**
   ```bash
   npm run cap:add:android
   npm run cap:add:ios
   ```

3. **Sync Web Assets to Native Projects:**
   ```bash
   npm run cap:sync
   ```

4. **Open in Android Studio or Xcode:**
   ```bash
   npm run cap:open:android
   npm run cap:open:ios
   ```

5. **(Optional) Configure API Host:**
   If running the web backend on a remote Cloud Run or server instance, specify `VITE_API_BASE_URL` in `.env` before running `npm run build`:
   ```env
   VITE_API_BASE_URL=https://your-api-domain.com
   ```

### App Icon Assets

The mobile and web app icon is included in:
- `assets/icon/icon.png` (1024x1024 master icon for native Capacitor generation)
- `public/icon.png`, `public/favicon.png`, `public/apple-touch-icon.png` (Web favicon & PWA home screen icon)

To generate all Android mipmap icons & iOS AppIcon sets automatically:
```bash
npx @capacitor/assets generate --iconPath assets/icon/icon.png
```

---

## 🛠️ Built With

- **Frontend & Mobile**: React 18, Vite, TypeScript, Tailwind CSS, Lucide Icons, Capacitor
- **Backend / API**: Express.js server bundled with Esbuild
- **AI Models**: Google `@google/genai` (Gemini 3.6 Flash), `@mlc-ai/web-llm`
- **PDF & Document Parsing**: `pdfjs-dist`, `tesseract.js`, `mammoth`

---

## 📜 License

Distributed under the MIT License. See `LICENSE` for more information.
