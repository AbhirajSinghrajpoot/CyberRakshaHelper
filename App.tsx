import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Shield, Loader2, Info, Moon, Sun, QrCode, Type, X, Camera, Mic, History, Globe, Trash2, ChevronRight, MessageCircle, Send, Bot, Minimize2, RefreshCw } from 'lucide-react';
import { Scanner } from '@yudiel/react-qr-scanner';
import { analyzeText, getChatSession } from './services/geminiService';
import { AnalysisResult as ResultDisplay } from './components/AnalysisResult';
import { ScamAnalysisResult, AnalysisStatus, Language, HistoryItem } from './types';
import { Chat, GenerateContentResponse } from "@google/genai";

// Audio Alert Utility
const playSound = (type: 'start' | 'success' | 'error') => {
  try {
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    if (!AC) return;
    
    const ctx = new AC();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    const now = ctx.currentTime;

    switch (type) {
      case 'start':
        // Subtle futuristic 'blip'
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, now);
        osc.frequency.exponentialRampToValueAtTime(1200, now + 0.1);
        gain.gain.setValueAtTime(0.03, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
        break;
      case 'success':
        // Pleasant ascending chime
        osc.type = 'sine';
        osc.frequency.setValueAtTime(600, now);
        osc.frequency.exponentialRampToValueAtTime(1000, now + 0.2);
        gain.gain.setValueAtTime(0.03, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
        osc.start(now);
        osc.stop(now + 0.4);
        break;
      case 'error':
        // Gentle descending error tone
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.linearRampToValueAtTime(100, now + 0.3);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.linearRampToValueAtTime(0.001, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.3);
        break;
    }
  } catch (e) {
    console.error("Sound playback error", e);
  }
};

// Translation Dictionary
const translations = {
  en: {
    title: "CyberRakshak",
    subtitle: "Scam Detector AI",
    heroTitle: "🛡️ CyberRakshak: Scam Detector AI",
    heroDesc: "Protecting you from online fraud — simple & friendly",
    tabText: "Text / Link",
    tabQr: "Scan QR",
    placeholder: "Paste the message or link here...",
    clear: "Clear",
    analyze: "Check Now",
    analyzing: "Analyzing...",
    scanInstruction: "Point camera at a QR code",
    cameraInactive: "Camera inactive",
    tapRetry: "Tap to retry",
    errorGeneric: "Something went wrong. Please check your internet connection and try again.",
    tipSms: "Paste any suspicious SMS, Email, or WhatsApp message.",
    tipLink: "Check website links before you click on them.",
    historyTitle: "Analysis History",
    historyEmpty: "No history found.",
    viewDetails: "View Details",
    clearHistory: "Clear History",
    riskScore: "Risk Score",
    listening: "Listening...",
    close: "Close",
    voiceNotSupported: "Voice input is not supported in this browser.",
    pasteRegistered: "Text pasted!",
    micPermissionDenied: "Microphone access denied. Please allow it in browser settings.",
    chatTitle: "Cyber Assistant",
    chatPlaceholder: "Ask me anything about scams...",
    chatWelcome: "Hello! I am your Cyber Assistant. How can I help you stay safe online today?",
    tooltipInput: "Paste the text or link you want to check for scams here.",
    tooltipAnalyze: "Click to start the AI analysis.",
    retry: "Retry",
  },
  hi: {
    title: "साइबर रक्षक",
    subtitle: "स्कैम डिटेक्टर एआई",
    heroTitle: "🛡️ साइबर रक्षक: स्कैम डिटेक्टर एआई",
    heroDesc: "ऑनलाइन धोखाधड़ी से आपकी सुरक्षा — सरल और सुरक्षित",
    tabText: "टेक्स्ट / लिंक",
    tabQr: "QR स्कैन करें",
    placeholder: "संदेश या लिंक यहाँ पेस्ट करें...",
    clear: "साफ़ करें",
    analyze: "जाँच करें",
    analyzing: "विश्लेषण हो रहा है...",
    scanInstruction: "कैमरे को QR कोड की ओर इंगित करें",
    cameraInactive: "कैमरा निष्क्रिय है",
    tapRetry: "पुनः प्रयास करें",
    errorGeneric: "कुछ गलत हो गया। कृपया अपना इंटरनेट कनेक्शन जांचें और पुनः प्रयास करें।",
    tipSms: "कोई भी संदिग्ध एसएमएस, ईमेल या व्हाट्सएप संदेश पेस्ट करें।",
    tipLink: "क्लिक करने से पहले वेबसाइट लिंक की जाँच करें।",
    historyTitle: "विश्लेषण इतिहास",
    historyEmpty: "कोई इतिहास नहीं मिला।",
    viewDetails: "विवरण देखें",
    clearHistory: "इतिहास साफ़ करें",
    riskScore: "जोखिम स्कोर",
    listening: "सुन रहा हूँ...",
    close: "बंद करें",
    voiceNotSupported: "इस ब्राउज़र में वॉयस इनपुट समर्थित नहीं है।",
    pasteRegistered: "टेक्स्ट पेस्ट किया गया!",
    micPermissionDenied: "माइक्रोफ़ोन एक्सेस अस्वीकार कर दिया गया। कृपया ब्राउज़र सेटिंग्स में इसकी अनुमति दें।",
    chatTitle: "साइबर सहायक",
    chatPlaceholder: "स्कैम के बारे में कुछ भी पूछें...",
    chatWelcome: "नमस्ते! मैं आपका साइबर सहायक हूँ। मैं ऑनलाइन सुरक्षित रहने में आपकी कैसे मदद कर सकता हूँ?",
    tooltipInput: "यहाँ वह टेक्स्ट या लिंक पेस्ट करें जिसकी आप जाँच करना चाहते हैं।",
    tooltipAnalyze: "एआई विश्लेषण शुरू करने के लिए क्लिक करें।",
    retry: "पुनः प्रयास करें",
  }
};

export default function App() {
  // State
  const [inputText, setInputText] = useState('');
  const [status, setStatus] = useState<AnalysisStatus>(AnalysisStatus.IDLE);
  const [result, setResult] = useState<ScamAnalysisResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [activeTab, setActiveTab] = useState<'text' | 'qr'>('text');
  const [isScanning, setIsScanning] = useState(false);
  const [language, setLanguage] = useState<Language>('en');
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [pasteAnimation, setPasteAnimation] = useState(false);

  // Chatbot State
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<{role: 'user' | 'model', text: string}[]>([]);
  const [isChatThinking, setIsChatThinking] = useState(false);
  const chatSessionRef = useRef<Chat | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const t = translations[language];

  // Load Preferences & History
  useEffect(() => {
    // Theme
    const savedTheme = localStorage.getItem('theme');
    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (savedTheme === 'dark' || (!savedTheme && systemPrefersDark)) {
      setIsDarkMode(true);
      document.documentElement.classList.add('dark');
    }

    // Language
    const savedLang = localStorage.getItem('language') as Language;
    if (savedLang) setLanguage(savedLang);

    // History
    const savedHistory = localStorage.getItem('analysisHistory');
    if (savedHistory) {
      try {
        const parsed = JSON.parse(savedHistory);
        // Simple data migration check
        if (parsed.length > 0 && !parsed[0].action_plan?.actions && parsed[0].action_plan?.steps) {
           console.log("Clearing incompatible history");
           localStorage.removeItem('analysisHistory');
           setHistory([]);
        } else {
           setHistory(parsed);
        }
      } catch (e) {
        console.error("Failed to parse history", e);
      }
    }

    // Initialize Chat Session
    try {
      chatSessionRef.current = getChatSession();
      setChatMessages([{ role: 'model', text: t.chatWelcome }]);
    } catch (e) {
      console.error("Chat init failed", e);
    }

  }, []);

  // Update welcome message when language changes
  useEffect(() => {
    if (chatMessages.length === 1 && chatMessages[0].role === 'model') {
       setChatMessages([{ role: 'model', text: t.chatWelcome }]);
    }
  }, [language]);

  // Scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, isChatOpen]);

  // Helper for keyboard navigation on non-button elements behaving as buttons
  const handleEnterKey = (e: React.KeyboardEvent, callback: () => void) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      callback();
    }
  };

  const toggleTheme = useCallback(() => {
    if (isDarkMode) {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
      setIsDarkMode(false);
    } else {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
      setIsDarkMode(true);
    }
  }, [isDarkMode]);

  const toggleLanguage = useCallback(() => {
    const newLang = language === 'en' ? 'hi' : 'en';
    setLanguage(newLang);
    localStorage.setItem('language', newLang);
  }, [language]);

  const saveToHistory = (res: ScamAnalysisResult, text: string) => {
    const newItem: HistoryItem = {
      ...res,
      id: Date.now().toString(),
      timestamp: Date.now(),
      textSnippet: text.length > 60 ? text.substring(0, 60) + '...' : text
    };
    const updatedHistory = [newItem, ...history].slice(0, 50); // Keep last 50
    setHistory(updatedHistory);
    localStorage.setItem('analysisHistory', JSON.stringify(updatedHistory));
  };

  const clearHistory = () => {
    if(window.confirm("Are you sure you want to clear history?")) {
      setHistory([]);
      localStorage.removeItem('analysisHistory');
    }
  };

  const performAnalysis = useCallback(async (text: string) => {
    if (!text.trim()) return;

    setStatus(AnalysisStatus.ANALYZING);
    setResult(null);
    setErrorMessage(null);
    setShowHistory(false); // Close history if open
    playSound('start'); // Play start sound
    
    // NOTE: Input text is preserved to allow user to retry or edit

    try {
      const data = await analyzeText(text);
      setResult(data);
      setStatus(AnalysisStatus.SUCCESS);
      playSound('success'); // Play success sound
      saveToHistory(data, text);
    } catch (err) {
      console.error(err);
      setStatus(AnalysisStatus.ERROR);
      setErrorMessage(t.errorGeneric);
      playSound('error'); // Play error sound
    }
  }, [history, t.errorGeneric, language]);

  const handleAnalyzeClick = () => {
    if (inputText.trim()) {
      performAnalysis(inputText);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleAnalyzeClick();
    }
  };

  const handleQrScan = (text: string) => {
    if (text) {
      setInputText(text);
      setIsScanning(false);
      setActiveTab('text');
    }
  };

  const handleClear = useCallback(() => {
    setInputText('');
    setResult(null);
    setStatus(AnalysisStatus.IDLE);
    setErrorMessage(null);
    setIsScanning(false);
  }, []);

  const handleVoiceInput = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      alert(t.voiceNotSupported);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = language === 'hi' ? 'hi-IN' : 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    setIsListening(true);

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInputText((prev) => prev ? prev + ' ' + transcript : transcript);
      setPasteAnimation(true); 
      setTimeout(() => setPasteAnimation(false), 800);
    };

    recognition.onspeechend = () => {
      setIsListening(false);
      recognition.stop();
    };

    recognition.onerror = (event: any) => {
      console.error('Speech recognition error', event.error);
      setIsListening(false);
      if (event.error === 'not-allowed') {
        alert(t.micPermissionDenied);
      }
    };

    try {
      recognition.start();
    } catch (e) {
      console.error("Failed to start speech recognition", e);
      setIsListening(false);
    }
  };

  const handlePaste = () => {
    setPasteAnimation(true);
    setTimeout(() => setPasteAnimation(false), 800);
  };

  const loadFromHistory = (item: HistoryItem) => {
    setResult(item);
    setInputText(item.textSnippet);
    setStatus(AnalysisStatus.SUCCESS);
    setShowHistory(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleChatSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!chatInput.trim() || !chatSessionRef.current) return;

    const userMessage = chatInput;
    setChatInput('');
    setChatMessages(prev => [...prev, { role: 'user', text: userMessage }]);
    setIsChatThinking(true);

    try {
      const result = await chatSessionRef.current.sendMessageStream({ message: userMessage });
      
      let fullResponse = "";
      setChatMessages(prev => [...prev, { role: 'model', text: "" }]); 

      for await (const chunk of result) {
        const text = (chunk as GenerateContentResponse).text;
        if (text) {
          fullResponse += text;
          setChatMessages(prev => {
            const newHistory = [...prev];
            newHistory[newHistory.length - 1] = { role: 'model', text: fullResponse };
            return newHistory;
          });
        }
      }
    } catch (error) {
      console.error("Chat Error", error);
      setChatMessages(prev => [...prev, { role: 'model', text: "Sorry, I'm having trouble connecting. Please try again later." }]);
    } finally {
      setIsChatThinking(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col font-sans transition-colors duration-300 text-slate-900 dark:text-slate-100">
      {/* Navbar */}
      <nav className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-50 transition-colors duration-300">
        <div className="max-w-3xl mx-auto px-4 h-16 flex items-center justify-between">
          <button 
            className="flex items-center gap-2 cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500 rounded-lg p-1 -ml-1" 
            onClick={() => { setActiveTab('text'); setShowHistory(false); }}
            aria-label="Go to Home"
          >
            <div className="bg-blue-600 p-1.5 rounded-lg">
              <Shield className="h-5 w-5 text-white" />
            </div>
            <span className="font-bold text-slate-800 dark:text-slate-100 text-lg tracking-tight hidden sm:block">{t.title}</span>
          </button>
          
          <div className="flex items-center gap-2">
            <button
              onClick={toggleLanguage}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
              aria-label={language === 'en' ? "Switch to Hindi" : "Switch to English"}
            >
              <Globe size={16} />
              {language === 'en' ? 'HI' : 'EN'}
            </button>

            <button
              onClick={() => setShowHistory(!showHistory)}
              className={`p-2 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 ${showHistory ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400' : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400'}`}
              aria-label="View Analysis History"
            >
              <History size={20} />
            </button>

            <button 
              onClick={toggleTheme}
              className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
              aria-label={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
              {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-8 flex flex-col gap-6 relative pb-24">
        
        {/* History Modal / Overlay */}
        {showHistory && (
          <div 
            role="dialog" 
            aria-modal="true" 
            aria-labelledby="history-title"
            className="absolute inset-0 z-20 bg-slate-50 dark:bg-slate-950 animate-in fade-in slide-in-from-top-4 p-4 rounded-xl overflow-hidden flex flex-col h-full"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 id="history-title" className="text-xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <History className="text-blue-600" />
                {t.historyTitle}
              </h2>
              <div className="flex gap-2">
                {history.length > 0 && (
                  <button 
                    onClick={clearHistory} 
                    className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500" 
                    title={t.clearHistory}
                    aria-label={t.clearHistory}
                  >
                    <Trash2 size={18} />
                  </button>
                )}
                <button 
                  onClick={() => setShowHistory(false)} 
                  className="p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  aria-label={t.close}
                >
                  <X size={20} />
                </button>
              </div>
            </div>
            
            <div className="flex-1 overflow-y-auto space-y-3">
              {history.length === 0 ? (
                <div className="text-center text-slate-400 py-12">
                  <History size={48} className="mx-auto mb-3 opacity-20" />
                  <p>{t.historyEmpty}</p>
                </div>
              ) : (
                history.map((item) => (
                  <div 
                    key={item.id} 
                    onClick={() => loadFromHistory(item)} 
                    onKeyDown={(e) => handleEnterKey(e, () => loadFromHistory(item))}
                    role="button"
                    tabIndex={0}
                    className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer hover:border-blue-400 dark:hover:border-blue-500 transition-all shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    aria-label={`View result for ${item.textSnippet}, ${item.is_suspicious ? 'Suspicious' : 'Safe'}, risk score ${item.risk_score}`}
                  >
                    <div className="flex justify-between items-start gap-4">
                      <div>
                        <div className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-bold mb-2 ${
                          item.is_suspicious ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300' : 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                        }`}>
                          {item.is_suspicious ? 'SUSPICIOUS' : 'SAFE'}
                          <span>•</span>
                          {item.risk_score}/100
                        </div>
                        <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2">{item.textSnippet}</p>
                        <span className="text-xs text-slate-400 mt-2 block">{new Date(item.timestamp).toLocaleString()}</span>
                      </div>
                      <ChevronRight className="text-slate-300" size={18} />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Hero Section */}
        {!showHistory && (
          <section className="text-center space-y-2">
            <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 dark:text-slate-50 tracking-tight leading-tight transition-colors">
               {t.heroTitle}
            </h1>
            <p className="text-lg text-slate-600 dark:text-slate-400 max-w-lg mx-auto leading-relaxed transition-colors">
              {t.heroDesc}
            </p>
          </section>
        )}

        {/* Tabs */}
        {!showHistory && (
          <div 
            className="flex p-1 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm mx-auto max-w-md w-full"
            role="tablist"
          >
            <button
              role="tab"
              aria-selected={activeTab === 'text'}
              onClick={() => { setActiveTab('text'); setIsScanning(false); }}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                activeTab === 'text' 
                  ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 shadow-sm' 
                  : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50'
              }`}
            >
              <Type size={18} />
              {t.tabText}
            </button>
            <button
              role="tab"
              aria-selected={activeTab === 'qr'}
              onClick={() => { setActiveTab('qr'); setIsScanning(true); }}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                activeTab === 'qr' 
                  ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 shadow-sm' 
                  : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50'
              }`}
            >
              <QrCode size={18} />
              {t.tabQr}
            </button>
          </div>
        )}

        {/* Input / Scanner Section */}
        {!showHistory && (
          <section className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm hover:shadow-md transition-all duration-300 border border-slate-200 dark:border-slate-800 overflow-hidden relative">
            
            {activeTab === 'text' ? (
              // Text Input Mode
              <>
                <div className="relative p-1">
                  {/* Visual Cue Overlay */}
                  <div className={`absolute inset-0 pointer-events-none border-4 border-green-400/50 rounded-xl z-10 transition-opacity duration-500 ${pasteAnimation ? 'opacity-100' : 'opacity-0'}`} />
                  
                  <textarea
                    className="w-full h-40 p-5 rounded-xl resize-none text-lg text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 bg-transparent focus:outline-none focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900/50 focus:bg-slate-50 dark:focus:bg-slate-950/50 transition-all"
                    placeholder={t.placeholder}
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyDown={handleKeyDown}
                    onPaste={handlePaste}
                    title={t.tooltipInput}
                    aria-label="Text input for analysis"
                    disabled={status === AnalysisStatus.ANALYZING}
                  />
                  
                  {/* Mic Button */}
                  <button 
                    onClick={handleVoiceInput}
                    className={`absolute bottom-4 right-4 p-2 rounded-full transition-all focus:outline-none focus:ring-2 focus:ring-blue-500 ${isListening ? 'bg-red-500 text-white animate-pulse' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'}`}
                    title="Voice Input"
                    aria-label="Start Voice Input"
                  >
                    <Mic size={20} />
                  </button>
                </div>
                
                <div className="px-5 pb-5 pt-2 flex flex-col sm:flex-row justify-end items-center gap-3">
                  {inputText && status !== AnalysisStatus.ANALYZING && (
                    <button
                      onClick={handleClear}
                      className="text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 font-medium text-sm px-4 py-2 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 rounded-lg"
                      aria-label="Clear input"
                    >
                      {t.clear}
                    </button>
                  )}
                  <button
                    onClick={handleAnalyzeClick}
                    disabled={!inputText.trim() || status === AnalysisStatus.ANALYZING}
                    className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:cursor-not-allowed text-white px-8 py-3 rounded-xl font-semibold text-lg shadow-lg shadow-blue-200 dark:shadow-none hover:shadow-blue-300 transition-all active:scale-[0.98] flex items-center justify-center gap-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900"
                    title={t.tooltipAnalyze}
                    aria-label="Analyze text for scams"
                  >
                    {status === AnalysisStatus.ANALYZING ? (
                      <>
                        <Loader2 className="animate-spin" size={20} />
                        {t.analyzing}
                      </>
                    ) : (
                      <>
                        {t.analyze}
                      </>
                    )}
                  </button>
                </div>
              </>
            ) : (
              // QR Scanner Mode
              <div className="relative w-full aspect-square md:aspect-video bg-black flex flex-col items-center justify-center overflow-hidden group">
                 {isScanning ? (
                   <>
                    <Scanner 
                      onScan={(result) => {
                          if (result && result.length > 0) {
                              handleQrScan(result[0].rawValue);
                          }
                      }}
                      components={{
                          onOff: false,
                          torch: true, 
                          zoom: false,
                          finder: false
                      }}
                      styles={{
                          container: { width: '100%', height: '100%' },
                          video: { width: '100%', height: '100%', objectFit: 'cover' }
                      }}
                    />
                    
                    {/* Enhanced Custom Overlay */}
                    <div className="absolute inset-0 bg-black/30 z-0"></div>
                    <div className="absolute inset-0 pointer-events-none flex items-center justify-center z-10">
                       <div className="w-64 h-64 relative">
                          {/* Corners */}
                          <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-white rounded-tl-lg shadow-sm"></div>
                          <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-white rounded-tr-lg shadow-sm"></div>
                          <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-white rounded-bl-lg shadow-sm"></div>
                          <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-white rounded-br-lg shadow-sm"></div>
                          
                          {/* Scanning Line Animation */}
                          <div className="absolute top-0 left-0 right-0 h-0.5 bg-blue-400 shadow-[0_0_15px_rgba(59,130,246,0.8)] animate-[scan_2s_ease-in-out_infinite]"></div>
                          
                          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-white/50">
                             <QrCode size={48} className="opacity-20" />
                          </div>
                       </div>
                    </div>

                    <div className="absolute bottom-8 left-0 right-0 text-center z-20 pointer-events-none">
                       <p className="bg-black/60 text-white px-4 py-2 rounded-full backdrop-blur-sm inline-block text-sm font-medium">
                          {t.scanInstruction}
                       </p>
                    </div>

                    <button 
                      onClick={() => { setIsScanning(false); setActiveTab('text'); }}
                      className="absolute top-4 right-4 bg-black/40 hover:bg-black/60 text-white p-2 rounded-full backdrop-blur-md transition-colors z-20 focus:outline-none focus:ring-2 focus:ring-white"
                      aria-label="Close Scanner"
                    >
                      <X size={20} />
                    </button>
                   </>
                 ) : (
                    <div className="flex flex-col items-center gap-4 text-slate-400">
                       <Camera size={48} />
                       <p>{t.cameraInactive}</p>
                       <button 
                          onClick={() => setIsScanning(true)} 
                          className="text-blue-400 hover:text-blue-300 font-medium focus:outline-none focus:underline"
                          aria-label="Retry camera access"
                       >
                          {t.tapRetry}
                       </button>
                    </div>
                 )}
              </div>
            )}
          </section>
        )}

        {/* Error State */}
        {!showHistory && status === AnalysisStatus.ERROR && (
          <div className="bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 p-4 rounded-xl border border-red-200 dark:border-red-900/50 flex items-center justify-between gap-3 animate-in fade-in slide-in-from-bottom-2" role="alert">
            <div className="flex items-center gap-3">
               <Info size={20} className="shrink-0" />
               <p>{errorMessage}</p>
            </div>
            <button 
               onClick={handleAnalyzeClick} 
               className="flex items-center gap-2 px-3 py-1.5 bg-red-100 dark:bg-red-800 text-red-800 dark:text-red-100 rounded-lg text-sm font-semibold hover:bg-red-200 dark:hover:bg-red-700 transition-colors"
            >
              <RefreshCw size={14} />
              {t.retry}
            </button>
          </div>
        )}

        {/* Result State */}
        {!showHistory && status === AnalysisStatus.SUCCESS && result && (
          <ResultDisplay result={result} />
        )}

        {/* Empty State / Guidelines */}
        {!showHistory && status === AnalysisStatus.IDLE && activeTab === 'text' && (
          <div className="grid sm:grid-cols-2 gap-4 text-sm text-slate-500 dark:text-slate-400 mt-2">
             <div className="flex flex-col gap-2 p-4 rounded-xl bg-slate-100/50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800/50 transition-colors">
                <span className="text-2xl" aria-hidden="true">📩</span>
                <p>{t.tipSms}</p>
             </div>
             <div className="flex flex-col gap-2 p-4 rounded-xl bg-slate-100/50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800/50 transition-colors">
                <span className="text-2xl" aria-hidden="true">🔗</span>
                <p>{t.tipLink}</p>
             </div>
          </div>
        )}
      </main>

      {/* Floating Buttons Container */}
      <div className="fixed bottom-6 right-6 z-40 flex flex-col gap-3 items-end">
        {/* Chat Button */}
        <button
          onClick={() => setIsChatOpen(!isChatOpen)}
          className={`p-4 rounded-full shadow-lg transition-all duration-300 transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-blue-500/50 ${
            isChatOpen 
              ? 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900 rotate-90' 
              : 'bg-blue-600 hover:bg-blue-700 text-white'
          }`}
          aria-label={isChatOpen ? "Close AI Assistant" : "Open AI Assistant"}
        >
          {isChatOpen ? <X size={24} /> : <MessageCircle size={24} />}
        </button>
      </div>

      {/* Chat Window */}
      {isChatOpen && (
        <div 
          role="dialog"
          aria-modal="false"
          aria-label="Chat Assistant"
          className="fixed bottom-24 right-6 w-[90vw] md:w-96 max-h-[70vh] h-[500px] bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 z-40 flex flex-col overflow-hidden animate-in slide-in-from-bottom-10 fade-in duration-300"
        >
          
          {/* Chat Header */}
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80 backdrop-blur-md flex justify-between items-center">
             <div className="flex items-center gap-2">
                <div className="p-1.5 bg-blue-100 dark:bg-blue-900/30 rounded-lg text-blue-600 dark:text-blue-400">
                  <Bot size={20} />
                </div>
                <h3 className="font-bold text-slate-800 dark:text-slate-100">{t.chatTitle}</h3>
             </div>
             <button 
                onClick={() => setIsChatOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 rounded"
                aria-label="Minimize Chat"
             >
               <Minimize2 size={18} />
             </button>
          </div>

          {/* Chat Messages */}
          <div 
            className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50 dark:bg-slate-950/50"
            role="log"
            aria-live="polite"
          >
             {chatMessages.map((msg, idx) => (
                <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                   <div className={`max-w-[85%] p-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
                     msg.role === 'user' 
                       ? 'bg-blue-600 text-white rounded-tr-sm' 
                       : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-tl-sm shadow-sm'
                   }`}>
                      {msg.text}
                   </div>
                </div>
             ))}
             {isChatThinking && (
               <div className="flex justify-start">
                  <div className="bg-white dark:bg-slate-800 p-3 rounded-2xl rounded-tl-sm border border-slate-200 dark:border-slate-700 shadow-sm flex items-center gap-1.5" aria-label="AI is thinking">
                     <span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                     <span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                     <span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                  </div>
               </div>
             )}
             <div ref={chatEndRef} />
          </div>

          {/* Chat Input */}
          <form onSubmit={handleChatSubmit} className="p-3 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800">
             <div className="relative flex items-center">
               <input
                 type="text"
                 value={chatInput}
                 onChange={(e) => setChatInput(e.target.value)}
                 placeholder={t.chatPlaceholder}
                 className="w-full pl-4 pr-12 py-3 rounded-xl bg-slate-100 dark:bg-slate-950 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all text-sm"
                 aria-label="Chat message input"
               />
               <button
                 type="submit"
                 disabled={!chatInput.trim() || isChatThinking}
                 className="absolute right-2 p-2 bg-blue-600 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-blue-700 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
                 aria-label="Send Message"
               >
                 <Send size={16} />
               </button>
             </div>
          </form>
        </div>
      )}

      {/* Footer */}
      <footer className="py-8 text-center text-slate-400 dark:text-slate-500 text-sm border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 mt-auto transition-colors">
        <div className="max-w-md mx-auto px-4 space-y-2">
          <p className="opacity-75">
            CyberRakshak Prototype • Built by Wizard
          </p>
        </div>
      </footer>
      
      {/* CSS for Scan Animation */}
      <style>{`
        @keyframes scan {
          0% { top: 10%; opacity: 0; }
          10% { opacity: 1; }
          90% { opacity: 1; }
          100% { top: 90%; opacity: 0; }
        }
      `}</style>
    </div>
  );
}
