# 🛡️ CyberRakshak: Scam Detector AI

![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Google Gemini](https://img.shields.io/badge/Google%20Gemini-8E75B2?style=for-the-badge&logo=google%20gemini&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Vercel](https://img.shields.io/badge/Deployed_on-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)

> **An AI-powered web application that helps users detect scams, phishing attempts, and suspicious messages by analyzing text and links in real-time, providing clear safety guidance and education.**

🔗 **Live Demo:** [cyber-raksha-helper.vercel.app](https://cyber-raksha-helper.vercel.app)

---

## 🎯 Problem Statement

Online scams are growing exponentially through WhatsApp, SMS, email phishing, fake bank alerts, KYC requests, and UPI fraud. Most users, especially non-technical individuals, parents, and senior citizens, struggle to differentiate between genuine messages and professional-looking scams. 

The urgency created by scammers often leads to panic, and standard cybersecurity warnings are too complex for the average user to understand.

---

## 💡 The Solution & Innovation

**CyberRakshak** goes beyond standard threat detection. Most scam detectors simply output a binary "Safe" or "Unsafe" result. CyberRakshak turns every scan into a mini cybersecurity lesson by providing:
1. **Risk Level:** Safe, Suspicious, or Dangerous.
2. **Scam Indicators:** Highlighting behavioral red flags (e.g., fake urgency, credential requests).
3. **Explainability:** A human-readable explanation of *why* the message is suspicious.
4. **Safety Recommendations:** Actionable next steps for the user.

---

## ⚙️ Tech Stack

* **Frontend:** React, Vite, HTML, CSS, JavaScript
* **AI Integration:** Google Gemini API (via Google AI Studio)
* **Deployment:** Vercel
* **Development Tools:** VS Code, GitHub

---

## 🧠 AI Implementation & Core Features

We utilize **Google Gemini's** advanced natural language processing through structured prompting to analyze context, intent, and behavioral red flags rather than relying on simple keyword matching.

* 🔍 **Real-Time Scam Detection:** Paste any SMS, email, WhatsApp message, or link for instant AI analysis.
* 📊 **Risk Scoring:** Clear categorization of threats.
* 🛡️ **Explainability & User Guidance:** Detailed breakdown of suspicious domains, urgency language, and impersonation tactics, followed by steps on how to stay safe.
* 🎓 **Educational Value:** Increases digital literacy by helping users recognize common phishing tactics and social engineering patterns over time.

---

## 📈 User Flow

1. **User Input:** Paste the suspicious message or link.
2. **AI Analysis:** Gemini processes context, intent, and urgency.
3. **Classification:** Message is flagged as Safe, Suspicious, or Dangerous.
4. **Explanation & Advice:** User reads the breakdown and follows the recommended safety protocols.

---

## 🔮 Future Scope

* **URL Reputation Checking:** Cross-checking suspicious domains against global threat databases.
* **Screenshot Analysis:** Allowing users to upload images/screenshots of messages for OCR and analysis.
* **Multilingual Support:** Expanding detection to Hindi and other regional languages for broader accessibility.
* **Browser Extension:** Real-time scam detection directly within the browser.

---

## 🚀 Run Locally

Want to run CyberRakshak on your local machine?

**1. Clone the repository:**
```bash
git clone [https://github.com/AbhirajSinghrajpoot/CyberRakshak.git](https://github.com/AbhirajSinghrajpoot/CyberRakshak.git)
cd CyberRakshak

```
**2. Install dependencies:**
```bash
npm install

```
**3. Configure Environment Variables:**
Create a .env.local file in the root directory and add your Google Gemini API Key:
```env
VITE_GEMINI_API_KEY=your_gemini_api_key_here

```
**4. Start the development server:**
```bash
npm run dev

```
## 👨‍💻 About the Developer
**Abhiraj Singh Rajpoot** | *3rd-Year B.Tech Student (IoT, Cybersecurity & Blockchain)*
I am a Full-Stack Developer with a deep passion for cybersecurity and AI integrations. I built CyberRakshak to bridge the gap between complex threat detection and everyday digital safety, focusing on protecting vulnerable users from the rising tide of online fraud.
📫 **Let's Connect:**
 * **GitHub:** @AbhirajSinghrajpoot
 * **LinkedIn:** Abhiraj Singh Rajpoot
 * **Portfolio:** wizards-portfolio.vercel.app
> *"Code that scales. Systems that secure."* 🛡️
