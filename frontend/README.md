# Bid Agent AI Frontend

A premium, enterprise-grade React frontend application built using **Vite** and **Tailwind CSS v4**. It fully integrates with the FastAPI RAG and user management backend, providing a responsive and modern interface inspired by Linear and Stripe.

---

## ✨ Features

- **JWT Authentication & Token Lifecycle**: Fully integrated sign-in, signup, forgot password, and password reset flows. Handles automatic token refresh interceptors on `401 Unauthorized` codes.
- **Dynamic Role-Based Redirection & Route Guards**: Restricts pages based on user roles (`admin` or `team`).
- **Generate Proposal (RAG Workflow)**:
  - Supports paste-in descriptions or text-based file uploads (e.g. `.txt`, `.md`).
  - Adjustable parameters: tone styles and matches depth (K).
  - Elegant AI thinking animations detailing the state of the retrieval pipeline.
  - Tabbed inspector displaying retrieved projects with similarity scores and code outcomes.
  - Download options: formatted PDF via custom print layout and formatted DOCX.
- **Batch Management**: Admin dashboard to track active context spreadsheets, view metadata, toggle retrieval states, and permanently delete vector groups.
- **Knowledge Base Ingestion**: Drag-and-drop CSV uploader enforcing validation schemas on project columns.
- **Prompt Engine Editor**: Admin panel to live-edit, version, and preview prompt injection templates stored in MongoDB.
- **AI Settings Configuration**: Administrative panel to switch model providers (Groq, OpenAI, Gemini), set models, and configure parameters (temperature, timeout, max tokens).
- **AI Activity Auditing**: Aggregated logs of system inferences with advanced filters for administrators to inspect inputs, similarity scores, and outputs.

---

## 🛠️ Project Structure

```text
frontend/
├── dist/                  # Static production build files
├── src/
│   ├── components/        # Reusable UI layouts and route protection guards
│   │   ├── Layout.jsx     # Master wrapper housing Sidebar + Navbar
│   │   ├── Navbar.jsx     # Top-bar displaying current user and system health
│   │   ├── Sidebar.jsx    # Left navigation listing options according to role
│   │   ├── ProtectedRoute.jsx
│   │   └── RoleRoute.jsx
│   ├── contexts/          # Context providers managing global application state
│   │   ├── AuthContext.jsx
│   │   ├── ThemeContext.jsx
│   │   └── ToastContext.jsx
│   ├── hooks/             # Custom hook shorthands
│   │   ├── useAuth.js
│   │   ├── useTheme.js
│   │   └── useToast.js
│   ├── pages/             # View components forming page routes
│   │   ├── Dashboard.jsx
│   │   ├── GenerateProposal.jsx
│   │   ├── ProposalHistory.jsx
│   │   ├── UserManagement.jsx
│   │   ├── KBManagement.jsx
│   │   ├── BatchManagement.jsx
│   │   ├── PromptEngine.jsx
│   │   ├── AISettings.jsx
│   │   ├── AIActivity.jsx
│   │   ├── Settings.jsx
│   │   ├── Profile.jsx
│   │   ├── Login.jsx
│   │   ├── Register.jsx
│   │   ├── ForgotPassword.jsx
│   │   └── ResetPassword.jsx
│   ├── services/          # Centralized API network modules
│   │   ├── api.js         # Custom Axios client with request & response interceptors
│   │   ├── authService.js
│   │   ├── userService.js
│   │   ├── kbService.js
│   │   ├── ragService.js
│   │   └── promptService.js
│   ├── utils/             # Exporter helpers (PDF, DOCX)
│   │   └── export.js
│   ├── App.jsx            # Routing and wrapper orchestrator
│   ├── index.css          # Core styles containing Tailwind CSS v4 variables
│   └── main.jsx           # Render mount entrypoint
├── index.html             # Application shell template
├── package.json
└── vite.config.js         # Vite configuration with @tailwindcss/vite and API proxy rules
```

---

## 🚀 Running the Project

### 1. Prerequisites
Ensure you have **Node.js** (v18+) and **npm** installed. The FastAPI backend must be running on `http://127.0.0.1:8000` (Vite's configuration handles routing via a dev proxy).

### 2. Setup & Installation
From the root project folder, navigate into `frontend`:
```bash
cd frontend
```

Install the dependencies:
```bash
npm install --legacy-peer-deps
```

### 3. Running in Development Mode
Start the Vite development server:
```bash
npm run dev
```
Open **`http://localhost:5173`** in your browser.

### 4. Building for Production
To bundle the assets into a clean folder for deployment:
```bash
npm run build
```
This outputs compiled JS/CSS to `dist/` ready to be served by the backend or a reverse proxy.
