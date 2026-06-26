# Scaler Persona AI Chatbot

A persona-based AI chatbot application built for the Scaler Academy assignment. This application allows users to interact with three distinct AI personas based on Scaler's founders and instructors:
- **Anshuman Singh** (Co-founder, direct and technical)
- **Abhimanyu Saxena** (Co-founder, pragmatic and outcome-oriented)
- **Kshitij Mishra** (Head of Instructors, clear and methodical)

## 🚀 Live Demo

**https://personabots.netlify.app/**

*(Note for the evaluator: If the deployed version requires an API key, you can enter your own Gemini API Key securely in the bottom-left settings panel of the app. It is saved locally in your browser and never sent to our servers.)*

## 🛠️ Features
- **Persona Switcher:** Seamlessly switch between three different personas. Switching personas resets the conversation state automatically.
- **Chain of Thought (CoT):** The AI exposes its internal reasoning `<thinking>` block before responding, providing transparency into its problem-solving process.
- **Suggestion Chips:** Quick-start questions tailored to each persona's expertise.
- **Error Handling:** Gracefully handles API failures and missing keys with user-friendly alerts.
- **Responsive UI:** A modern, beautiful, and dynamic design built with Tailwind CSS v4, working flawlessly on both desktop and mobile.

## 💻 Tech Stack
- **Frontend:** React.js + Vite
- **Styling:** Tailwind CSS v4 + Lucide React Icons
- **AI Integration:** Google Gemini API (`gemini-1.5-flash`) via direct REST API calls.

## ⚙️ Local Setup

1. **Clone the repository:**
   ```bash
   git clone https://github.com/your-username/persona-based-assignment.git
   cd persona-based-assignment
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Environment Variables:**
   - Copy the `.env.example` file to create a new `.env` file.
   ```bash
   cp .env.example .env
   ```
   - Open `.env` and add your Google Gemini API Key:
   ```env
   VITE_GEMINI_API_KEY="your_api_key_here"
   ```

4. **Run the development server:**
   ```bash
   npm run dev
   ```
   The app will be available at `http://localhost:5173`.

## 📁 Repository Structure
- `src/App.jsx` - Main application logic, chat interface, and API integration.
- `src/personas.js` - Contains the configuration, avatars, and **system prompts** for each persona.
- `prompts.md` - Documentation of the system prompts and the rationale behind them.
- `reflection.md` - A 300-500 word reflection on the GIGO principle and what was learned during the assignment.
- `.env.example` - Template for required environment variables.

## 📝 Deployment Guide (Vercel)
1. Push this repository to GitHub.
2. Go to [Vercel](https://vercel.com/) and import the repository.
3. In the "Environment Variables" section, add `VITE_GEMINI_API_KEY` and your actual API key.
4. Click "Deploy". The application will be live in minutes.
