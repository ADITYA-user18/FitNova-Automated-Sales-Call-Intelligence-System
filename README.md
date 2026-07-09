# FitNova — Automated Sales Call Intelligence System

> **Disclaimer**: This is a demo project created for a hackathon / take-home assignment. It is an independent prototype and is not officially affiliated with any real-world company named FitNova. All data and credentials used are strictly for demonstration purposes.

---
# Demo Pages

<img width="1918" height="907" alt="image" src="https://github.com/user-attachments/assets/fb47e502-4173-43c6-b933-eb07f5e88b74" />

<br/><br/><br/>


<img width="1918" height="901" alt="image" src="https://github.com/user-attachments/assets/a80a7897-78ff-4b77-9fcd-8e32fc625f08" />
<br/><br/><br/>


<img width="1911" height="913" alt="image" src="https://github.com/user-attachments/assets/0c1e35b3-b271-4f31-9577-148fd1be8362" />
<br/><br/><br/>


<img width="1917" height="906" alt="image" src="https://github.com/user-attachments/assets/c760abf7-e297-4c52-85e9-b785ce60e786" />






<br/><br/><br/>
<!-- ========================================================= -->

## 🚀 Overview

FitNova relies on outbound sales calls to drive coaching enrollments, making the quality of these conversations highly critical. Currently, quality assurance is manual, biased, and covers less than 2% of total calls.

This project is a **production-ready, end-to-end Call Intelligence Platform** that automates QA for 100% of sales calls. It ingests audio, transcribes it, separates speakers using an LLM, redacts PII, scores the advisor on 7 unique metrics, and flags compliance issues—while maintaining a "Human-in-the-Loop" workflow to handle AI disputes.

## 🏗️ System Architecture

The core of the system is a highly defensive, 8-node **LangGraph state machine** working in tandem with an async Node.js backend and a React dashboard.

```mermaid
graph TD
    %% Frontend & Backend
    UI[React Frontend] -->|1. Upload Audio| API[Node.js / Express Backend]
    API -->|2. Fire & Forget| UI
    UI -->|3. Async Polling| API

    %% LangGraph Pipeline
    API -->|4. Trigger AI Pipeline| LG[Python LangGraph Server]
    
    subgraph AI Pipeline State Machine
        A[Audio Validator] -->|Validates Ext/Size| B(Faster Whisper STT)
        B --> C[Smart Diarization]
        C --> D[PII Cleaner & Filter]
        D --> E{Sales Classifier}
        E -->|Not Sales| F[Store Ignored]
        E -->|Is Sales| G[Groq Llama-3.3-70b]
    end
    
    LG --> A
    
    %% Output
    G -->|Extracts Scores & Issues| H[Hallucination Guard]
    H -->|Validates Quotes| DB[(MongoDB)]
    F --> DB
    
    DB -->|Updates Dashboard| UI
```

## 🧠 Engineering Highlights

I built this system to reflect **Senior-level engineering practices**, specifically avoiding the "thin wrapper around an LLM API" trap.

### 1. LangGraph State Machine
The AI pipeline is heavily structured. It doesn't blindly pass audio to an LLM. It first checks if the file is valid, ensures the word count signifies a real sales call, and cleans the text. This saves immense API costs and ensures stable execution.

### 2. Smart LLM Diarization
Instead of relying on fragile pause-based heuristics, the system utilizes **Groq's Llama-3.3-70b-versatile** to intelligently determine who is speaking (Advisor vs. Customer) purely by analyzing the conversation's context.

### 3. Strict Hallucination Guards
LLMs are prone to hallucinating issues. To prevent unfair penalties to sales advisors, the pipeline forces the LLM to provide exact `quoted_text` for every issue it flags (e.g., "Pressure Selling"). A Python validation script then verifies that the exact substring exists in the raw transcript. If it doesn't, the issue is silently dropped.

### 4. Human-in-the-Loop Coaching (Flag Disputes)
If the AI flags an advisor for a compliance risk, the advisor can review the exact transcript in their dashboard and open a **Contest**. This routes the flag to the Team Leader's dashboard, who can read the AI's reason alongside the advisor's defense, and approve or reject the penalty.

### 5. Fire-and-Forget Polling
Heavy audio processing will timeout a standard HTTP request. The frontend uploads the file, the Node backend responds immediately with `202 Accepted`, and triggers the Python pipeline asynchronously. The React UI polls the backend cleanly, updating the user with precise pipeline steps (1-5).

## 💻 Tech Stack

* **Frontend**: React, Vite, Tailwind CSS (Custom Dark Mode UI), Recharts, React Router.
* **Backend**: Node.js, Express, MongoDB, Mongoose, JWT Authentication, bcrypt.
* **AI & Orchestration**: Python, FastAPI, LangGraph, Langchain, Faster Whisper (Local STT), Groq (Llama-3.3-70b).

## ⚙️ Running Locally

### 1. Backend (Node.js)
```bash
cd backend
npm install
npm run seed  # Wipes DB and generates demo users/teams
npm run dev
```

### 2. AI Pipeline (Python)
```bash
cd langgraph
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
python main.py
```

### 3. Frontend (React)
```bash
cd frontend
npm install
npm run dev
```

## 👤 Demo Credentials

Run `npm run seed` to generate these accounts, then log in at `http://localhost:5173`. Password for all accounts is `Demo@1234`.

* **Director**: `director@fitnova.demo`
* **Team Leader**: `leader.alpha@fitnova.demo`
* **Advisor**: `amit@fitnova.demo` (Contains pre-flagged AI issues to test the dispute system)
