import { GoogleGenAI, Type, Schema, Modality, HarmCategory, HarmBlockThreshold } from "@google/genai";
import { ScamAnalysisResult } from "../types";

// Define the response schema explicitly to ensure structured JSON output
const analysisSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    is_suspicious: {
      type: Type.BOOLEAN,
      description: "True if the text is likely a scam, phishing attempt, or malicious. False if safe.",
    },
    verdict_short_en: {
      type: Type.STRING,
      description: "A short verdict in English (e.g., 'Safe', 'Suspicious', 'High Risk').",
    },
    reason_english: {
      type: Type.STRING,
      description: "A simple explanation in English suitable for elderly users.",
    },
    verdict_short_hi: {
      type: Type.STRING,
      description: "A short verdict in Hindi (e.g., 'सुरक्षित', 'संदेहजनक').",
    },
    reason_hindi: {
      type: Type.STRING,
      description: "A simple explanation in Hindi suitable for elderly users.",
    },
    risk_score: {
      type: Type.INTEGER,
      description: "A risk score from 0 (Safe) to 100 (Critical Danger).",
    },
    technical_flags: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "List of technical red flags detected (e.g., 'Hidden URL', 'Urgency', 'Bad Grammar').",
    },
    action_plan: {
      type: Type.OBJECT,
      description: "Immediate actionable help panel for the user.",
      properties: {
        title_hi: { type: Type.STRING },
        title_en: { type: Type.STRING },
        actions: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              action_id: { type: Type.STRING, description: "One of: call_1930, open_cybercrime_portal, copy_complaint_text, or other." },
              label_hi: { type: Type.STRING },
              label_en: { type: Type.STRING },
              description_hi: { type: Type.STRING },
              description_en: { type: Type.STRING },
            }
          }
        },
        complaint_text_hi: { type: Type.STRING },
        complaint_text_en: { type: Type.STRING },
        reassurance_hi: { type: Type.STRING },
        reassurance_en: { type: Type.STRING }
      },
      required: ["title_hi", "title_en", "actions", "complaint_text_hi", "complaint_text_en", "reassurance_hi", "reassurance_en"]
    }
  },
  required: ["is_suspicious", "verdict_short_en", "reason_english", "verdict_short_hi", "reason_hindi", "risk_score", "technical_flags", "action_plan"],
};

// Simple client-side heuristic engine to assist the AI
const runClientHeuristics = (text: string): string[] => {
  const flags: string[] = [];
  const lowerText = text.toLowerCase();
  
  // URL Extraction Regex (Simple)
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const urls = text.match(urlRegex);

  if (urls) {
    urls.forEach(url => {
      // Check for IP Address
      if (/\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}/.test(url)) {
        flags.push("Raw IP Address in URL");
      }
      // Check for HTTP
      if (url.startsWith('http://')) {
        flags.push("Unsecure HTTP Protocol");
      }
      // Check for @ symbol (Basic Auth obfuscation)
      if (url.includes('@')) {
        flags.push("Obfuscated URL structure (@ symbol)");
      }
      // Suspicious TLDs (Basic list)
      if (/\.(xyz|top|work|gq|cf|ml|tk)$/.test(url)) {
        flags.push("Suspicious Top-Level Domain");
      }
    });
  }

  // Keyword Checks
  if (lowerText.includes("urgent") || lowerText.includes("immediately") || lowerText.includes("action required")) {
    flags.push("High Urgency Language");
  }
  if (lowerText.includes("winner") || lowerText.includes("lottery") || lowerText.includes("prize")) {
    flags.push("Too Good To Be True / Lottery");
  }
  if (lowerText.includes("bank") && (lowerText.includes("kyc") || lowerText.includes("update") || lowerText.includes("pan"))) {
    flags.push("Banking/KYC Panic");
  }

  return flags;
};

// Resolve API key from multiple possible sources and fail fast if missing
const getApiKey = (): string => {
  const key =
    (typeof process !== 'undefined' && (process as any).env && ((process as any).env.API_KEY || (process as any).env.GEMINI_API_KEY)) ||
    (typeof import.meta !== 'undefined' && (import.meta as any)?.env?.VITE_GEMINI_API_KEY);
  if (!key) {
    throw new Error("Gemini API key is missing. Configure GEMINI_API_KEY (or VITE_GEMINI_API_KEY) in your environment.");
  }
  return key as string;
};

const getClient = () => new GoogleGenAI({ apiKey: getApiKey() });

// Normalize text output from different SDK response shapes
const extractResponseText = async (response: any): Promise<string> => {
  try {
    if (typeof response?.text === 'function') {
      const t = await response.text();
      if (t) return String(t);
    }
    if (typeof response?.text === 'string') {
      return response.text as string;
    }
    const parts = response?.candidates?.[0]?.content?.parts;
    if (Array.isArray(parts)) {
      const joined = parts.map((p: any) => p?.text || p?.inlineData?.data || '').join('').trim();
      if (joined) return joined;
    }
  } catch (e) {
    // fall through to error below
  }
  throw new Error('No response text received from AI.');
};

export const analyzeText = async (text: string): Promise<ScamAnalysisResult> => {
  const ai = getClient();
  
  // Run local heuristics
  const localFlags = runClientHeuristics(text);
  const heuristicsContext = localFlags.length > 0 
    ? `System Note: Technical analysis tools detected the following potential red flags: ${JSON.stringify(localFlags)}. Consider these in your risk scoring.` 
    : "System Note: No obvious technical red flags detected by regex tools. Rely on content analysis.";

  // Retry logic loop
  let attempt = 0;
  const maxAttempts = 2;

  while (attempt < maxAttempts) {
    attempt++;
    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [
          {
            role: "user",
            parts: [{ text: `Analyze this text for scams: "${text.substring(0, 20000)}"\n\n${heuristicsContext}` }],
          },
        ],
        config: {
          systemInstruction: `You are CyberRakshak, a cybersecurity expert for Indian users.
          Analyze the text for scams.
          
          1. Calculate 'risk_score' (0-100).
          2. Return technical_flags.
          3. Be kind, clear, and direct.
          4. KEEP EXPLANATIONS CONCISE (max 50 words each).
          
          CRITICAL: Provide an 'action_plan' following this STRICT schema for 'Emergency Help':
          
          {
            "title_hi": "...",
            "title_en": "...",
            "actions": [ ... ],
            "complaint_text_hi": "...",
            "complaint_text_en": "...",
            "reassurance_hi": "...",
            "reassurance_en": "..."
          }

          If SCAM/HIGH RISK: include 'call_1930' and 'open_cybercrime_portal'.
          If SAFE: provide preventative actions.
          `,
          responseMimeType: "application/json",
          responseSchema: analysisSchema,
          maxOutputTokens: 8192,
          safetySettings: [
            { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
            { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
            { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
            { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE },
          ],
        },
      });

      // Clean up potential markdown code blocks before parsing
      let jsonString = (await extractResponseText(response)).trim();
      if (jsonString.startsWith('```json')) {
        jsonString = jsonString.replace(/^```json\s*/, '').replace(/\s*```$/, '');
      } else if (jsonString.startsWith('```')) {
        jsonString = jsonString.replace(/^```\s*/, '').replace(/\s*```$/, '');
      }

      const result = JSON.parse(jsonString) as ScamAnalysisResult;
      return result;

    } catch (error) {
      console.error(`Gemini API Attempt ${attempt} failed:`, error);
      if (attempt === maxAttempts) {
        throw error;
      }
      // Wait a short delay before retry
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
  
  throw new Error("Analysis failed after multiple attempts.");
};

// Initialize a chat session for the chatbot feature
export const getChatSession = () => {
  const ai = getClient();
  return ai.chats.create({
    model: 'gemini-2.5-flash',
    config: {
      systemInstruction: "You are CyberRakshak's friendly AI assistant. Your goal is to help users identify potential scams, understand cybersecurity terms, and learn how to stay safe online. Keep your answers concise, reassuring, and easy to understand for non-technical users. Avoid complex jargon unless you explain it.",
      safetySettings: [
        { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
        { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
        { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
        { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE },
      ],
    }
  });
};

// --- TTS Helpers ---

// Helper to decode base64 string
function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

// Helper to decode raw PCM data into an AudioBuffer
async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

// Function to generate speech using Gemini 2.5 Flash TTS
export const generateSpeech = async (text: string): Promise<AudioBuffer> => {
  const ai = getClient();

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      throw new Error("No audio data received from Gemini API");
    }

    const AC = window.AudioContext || (window as any).webkitAudioContext;
    const audioCtx = new AC({ sampleRate: 24000 }); // Gemini 2.5 TTS outputs at 24kHz

    try {
      // Decode PCM
      const audioBuffer = await decodeAudioData(
        decode(base64Audio),
        audioCtx,
        24000,
        1
      );
      
      // Close the context as we only needed it to create the buffer
      if (audioCtx.state !== 'closed') {
        await audioCtx.close();
      }

      return audioBuffer;
    } catch (e) {
      // Ensure we attempt to close even on error
      if (audioCtx.state !== 'closed') {
        await audioCtx.close();
      }
      throw e;
    }

  } catch (error) {
    console.error("TTS Generation Error:", error);
    throw error;
  }
};
