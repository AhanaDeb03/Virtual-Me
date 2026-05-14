# Virtual Ahana - AI Chatbot

Virtual Ahana is an interactive, AI-powered chatbot designed as a digital representation of Ahana, a software developer from Kolkata. The chatbot features voice synthesis, persistent memory, and a warm, engaging personality that reflects Ahana's background, interests, and professional expertise.

## 🌟 Features

- **AI-Powered Conversations**: Integrates with Groq (Llama 3), Hugging Face, and OpenAI for intelligent, context-aware responses.
- **Voice Synthesis**: Built-in text-to-speech with a customized female voice selection for a more natural interaction.
- **Session Memory**: Remembers facts learned during conversations within a session. (Note: On free-tier deployments like Render, memory resets when the server sleeps).
- **Responsive UI**: A modern, clean chat interface with quick-action buttons and mood indicators.
- **Persona-Driven**: Specifically tuned to represent Ahana's identity, including her love for Kolkata, technology, and her cat, Tao.

## 🛠️ Tech Stack

- **Frontend**: HTML5, CSS3, JavaScript (ES6+)
- **Backend**: Node.js, Express.js
- **APIs**: Groq Cloud API, Hugging Face Inference API, OpenAI API
- **Deployment**: Configured for Render and Vercel

## 🚀 Getting Started

### Prerequisites

- Node.js installed on your machine.
- API keys for Groq, Hugging Face, or OpenAI.

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/AhanaDeb03/Virtual-Me.git
   cd Virtual-Me
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file in the root directory and add your API keys:
   ```env
   GROQ_API_KEY=your_groq_key
   HF_API_TOKEN=your_huggingface_token
   OPENAI_API_KEY=your_openai_key
   ```

4. Start the server:
   ```bash
   npm start
   ```

5. Open your browser and navigate to `http://localhost:5001`.

## 🌐 Deployment

### Render (Free Tier)
1. Connect your GitHub repository to [Render](https://render.com/).
2. Create a **New Web Service**.
3. Select the **Free Plan**.
4. Set the **Build Command** to `npm install` and **Start Command** to `npm start`.
5. Add your `GROQ_API_KEY` in the **Environment** variables section.
6. Click **Deploy Web Service**.

## 📄 License

This project is licensed under the ISC License.
