# DSA Mentor AI

An IDE-style Data Structures and Algorithms problem-solving workspace powered by Google Gemini (`@google/genai`), Monaco Editor, Firebase Auth + Firestore, and an isolated server-side code execution runner.

## Features

- **IDE Workspace (`/solve`)**: Resizable split panes with Problem input (LeetCode, GeeksforGeeks, Custom), optional reference URL, Google Search grounding lookup for public problem details, Monaco editor with file-style tabs (`solution.*`, `brute_force.*`, `shortest.*`, `scratch.*`), and a collapsible execution panel.
- **Structured Analysis Dock**: Problem understanding, Brute Force vs Optimal vs Shortest/Efficient approaches with pseudocode, Complexity analysis (Best/Average/Worst/Space), step-by-step Dry Run table, Edge Cases, 25 DSA Topic detection, and Code Review with a Monaco Diff Editor.
- **Progressive Hint Mode**: Three collapsed levels revealed one at a time without spoiling full code.
- **Sandboxed Execution**: Isolated temporary-directory execution with strict timeouts and output caps (`JavaScript`, `Python`, and `C++` when installed on host; `Java` executes when `javac` is installed).
- **Pages & Shortcuts**:
  - `/` Dashboard (real-data counters + sortable/filterable TanStack Table)
  - `/solve` Main IDE workspace
  - `/playground` Editor + custom test cases
  - `/topics` All 25 DSA topics linked to your records
  - `/saved` Bookmarked problems with JSON export
  - `/history` Date-grouped history with clear-unsaved confirmation
  - `/settings` Theme, default language, editor font size, and runner limits
  - Keyboard shortcuts: `Ctrl+K` command palette, `Ctrl+B` side explorer, `Ctrl+J` bottom panel, `Ctrl+Enter` run tests, `Ctrl+Shift+A` analyze problem.

## Local Setup (Windows PowerShell)

Prerequisites:
- Node.js 22+
- Optional for local execution: Python 3 (`python3` on PATH), MinGW/LLVM (`g++`), or JDK (`javac`/`java`)

```powershell
# 1. Install dependencies
npm install

# 2. Configure environment variables
Copy-Item .env.example .env
# Edit .env and set GEMINI_API_KEY (and optional GEMINI_MODEL, defaults to gemini-helium)

# 3. Run in development (Express API + Vite on http://localhost:3000)
npm run dev

# 4. Production build & run
npm run build
npm run start
```

## Security & Data Notes

- `GEMINI_API_KEY` is read exclusively by the server (`server.ts` / `server/gemini.ts`) and never sent to the browser.
- User accounts use Google Sign-In via Firebase Auth, and Firestore security rules (`firestore.rules`) strictly restrict reads and writes to the authenticated owner with schema, key, type, and size validation.
- Please review and harden `firestore.rules` before sharing the app broadly.
