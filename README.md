# JudicialAction AI Dashboard

A role-based dashboard for orchestrating document intelligence and task management from legal judgments, powered by Google Gemini AI.

## Project Structure
- **Backend**: FastAPI, PostgreSQL, Redis, Celery (for async AI processing)
- **Frontend**: React, Vite, TypeScript
- **AI**: LangChain, Google Gemini (`gemini-1.5-flash`), PyMuPDF

---

## 🚀 How to Start the Project

To run this project, you need to start both the **Backend Server** and the **Frontend Development Server** in two separate terminal windows.

### Step 1: Start the Backend (Docker)
The backend infrastructure is containerized. It includes the API, Database, Redis broker, and Celery background worker.

1. Open a terminal and navigate to the project root:
   ```bash
   cd /home/jenu/Desktop/aiforbharat
   ```
2. Make sure your `.env` file exists and has your Google API Key (`GOOGLE_API_KEY=your_key_here`).
3. Start the containers in the background:
   ```bash
   docker-compose up -d
   ```
   *(Wait ~10 seconds for the database to fully initialize on the first run).*

### Step 2: Start the Frontend (React)
The frontend UI is built with React and Vite.

1. Open a **new, separate terminal tab**.
2. Navigate to the frontend directory:
   ```bash
   cd /home/jenu/Desktop/aiforbharat/frontend
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```
4. Open your browser to **http://localhost:5173** to view the dashboard!

---

## 🛑 How to Stop the Project

When you are done working:

1. **Stop the Frontend**: Go to the terminal running `npm run dev` and press `Ctrl + C`.
2. **Stop the Backend**: Go to the project root and run:
   ```bash
   docker-compose down
   ```
