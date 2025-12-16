import React, { useState, useRef } from 'react';
import { ScamAnalysisResult } from '../types';
import { ShieldCheck, ShieldAlert, AlertTriangle, CheckCircle, ChevronDown, ChevronUp, Activity, Volume2, Loader2, StopCircle, ArrowRight, Phone, Globe, Copy, Check } from 'lucide-react';
import { generateSpeech } from '../services/geminiService';

interface AnalysisResultProps {
  result: ScamAnalysisResult;
}

export const AnalysisResult: React.FC<AnalysisResultProps> = ({ result }) => {
  const isSuspicious = result.is_suspicious;
  const [showDetails, setShowDetails] = useState(false);
  const [loadingAudio, setLoadingAudio] = useState<'en' | 'hi' | null>(null);
  const [playingAudio, setPlayingAudio] = useState<'en' | 'hi' | null>(null);
  const [copied, setCopied] = useState(false);
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Determine Risk Color based on score
  const getRiskColor = (score: number) => {
    if (score < 30) return 'bg-green-500';
    if (score < 70) return 'bg-yellow-500';
    return 'bg-red-600';
  };

  const handlePlayAudio = async (text: string, lang: 'en' | 'hi') => {
    // Stop if currently playing
    if (playingAudio) {
      if (sourceNodeRef.current) {
        sourceNodeRef.current.stop();
        sourceNodeRef.current = null;
      }
      setPlayingAudio(null);
      // If clicking the same button, toggle off
      if (playingAudio === lang) return;
    }

    setLoadingAudio(lang);

    try {
      const buffer = await generateSpeech(text);
      
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!audioContextRef.current) {
        audioContextRef.current = new AudioContext();
      }
      
      // Close previous context if needed to reset (optional, but good for cleanliness)
      if (audioContextRef.current.state === 'suspended') {
        await audioContextRef.current.resume();
      }

      const source = audioContextRef.current.createBufferSource();
      source.buffer = buffer;
      source.connect(audioContextRef.current.destination);
      
      source.onended = () => {
        setPlayingAudio(null);
        sourceNodeRef.current = null;
      };

      sourceNodeRef.current = source;
      source.start();
      setPlayingAudio(lang);
    } catch (error) {
      console.error("Failed to play audio", error);
      alert("Could not generate speech. Please try again.");
    } finally {
      setLoadingAudio(null);
    }
  };

  // Helper to render action buttons
  const renderAction = (action: any) => {
    const isCall = action.action_id === 'call_1930';
    const isWeb = action.action_id === 'open_cybercrime_portal';
    const isCopy = action.action_id === 'copy_complaint_text';
    
    let Icon = ArrowRight;
    let onClick = undefined;
    let href = undefined;
    let target = undefined;

    if (isCall) {
      Icon = Phone;
      href = "tel:1930";
    } else if (isWeb) {
      Icon = Globe;
      href = "https://cybercrime.gov.in";
      target = "_blank";
    } else if (isCopy) {
      Icon = copied ? Check : Copy;
      onClick = () => handleCopy(result.action_plan?.complaint_text_en || "");
    }

    return (
      <div key={action.action_id} className={`flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 rounded-xl border transition-all hover:shadow-md ${
        isCall ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-900/50' : 
        isWeb ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-900/50' :
        'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
      }`}>
        <div className={`p-3 rounded-full shrink-0 ${
          isCall ? 'bg-red-100 text-red-600 dark:bg-red-900 dark:text-red-200' : 
          isWeb ? 'bg-blue-100 text-blue-600 dark:bg-blue-900 dark:text-blue-200' :
          'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
        }`}>
           <Icon size={24} />
        </div>
        
        <div className="flex-1">
           <h4 className="font-bold text-slate-800 dark:text-slate-100 text-lg">{action.label_en} <span className="text-slate-400 font-normal text-sm ml-1">/ {action.label_hi}</span></h4>
           <p className="text-slate-600 dark:text-slate-400 text-sm mt-0.5">{action.description_en} / {action.description_hi}</p>
        </div>

        {href ? (
          <a href={href} target={target} className={`w-full sm:w-auto px-6 py-2.5 rounded-lg font-semibold text-center transition-colors ${
            isCall ? 'bg-red-600 hover:bg-red-700 text-white' : 
            isWeb ? 'bg-blue-600 hover:bg-blue-700 text-white' :
            'bg-slate-800 text-white'
          }`}>
             {isCall ? 'Call Now' : 'Open'}
          </a>
        ) : onClick ? (
           <button onClick={onClick} className="w-full sm:w-auto px-6 py-2.5 rounded-lg font-semibold text-center bg-slate-800 hover:bg-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600 text-white transition-colors">
              {copied ? 'Copied!' : 'Copy Text'}
           </button>
        ) : null}
      </div>
    );
  };

  return (
    <div className={`rounded-2xl border-2 overflow-hidden shadow-xl shadow-slate-200/50 dark:shadow-black/40 transition-all duration-500 animate-in fade-in slide-in-from-bottom-8 ${
      isSuspicious 
        ? 'border-red-100 dark:border-red-900/50 bg-white dark:bg-slate-900' 
        : 'border-green-100 dark:border-green-900/50 bg-white dark:bg-slate-900'
    }`}>
      {/* Header */}
      <div className={`p-6 md:p-8 flex flex-col md:flex-row md:items-center gap-5 ${
        isSuspicious 
          ? 'bg-gradient-to-br from-red-50 to-white dark:from-red-950/40 dark:to-slate-900' 
          : 'bg-gradient-to-br from-green-50 to-white dark:from-green-950/40 dark:to-slate-900'
      }`}>
        <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-4xl shadow-sm ${
          isSuspicious 
            ? 'bg-white dark:bg-slate-800 text-red-600 dark:text-red-400 ring-4 ring-red-50 dark:ring-red-900/20' 
            : 'bg-white dark:bg-slate-800 text-green-600 dark:text-green-400 ring-4 ring-green-50 dark:ring-green-900/20'
        }`}>
          {isSuspicious ? '🚨' : '✅'}
        </div>
        
        <div className="flex-1">
          <h2 className={`text-2xl md:text-3xl font-bold tracking-tight mb-1 ${
            isSuspicious ? 'text-red-700 dark:text-red-300' : 'text-green-700 dark:text-green-300'
          }`}>
            {result.verdict_short_en}
            <span className="mx-2 opacity-50">|</span>
            {result.verdict_short_hi}
          </h2>
          <div className="flex flex-wrap items-center gap-4 mt-2">
            <p className={`font-medium flex items-center gap-2 ${
              isSuspicious ? 'text-red-600/80 dark:text-red-200' : 'text-green-600/80 dark:text-green-200'
            }`}>
              {isSuspicious 
                ? <span>Potential Threat Detected</span> 
                : <span>Likely Safe to Proceed</span>}
            </p>
            
            {/* Risk Score Badge */}
            <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-1 rounded-full text-sm font-semibold text-slate-700 dark:text-slate-100">
               <Activity size={16} />
               <span>Risk Score: {result.risk_score}/100</span>
               <div className="w-2 h-2 rounded-full ml-1" style={{ backgroundColor: result.risk_score < 30 ? '#22c55e' : result.risk_score < 70 ? '#eab308' : '#dc2626' }}></div>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-6 md:p-8 grid gap-8 md:grid-cols-2 relative">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-px h-full bg-slate-100 dark:bg-slate-800 hidden md:block" />
        
        {/* English Section */}
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="text-xs uppercase tracking-wider font-bold text-slate-500 dark:text-slate-400 flex items-center gap-2">
              <span className="bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded text-slate-600 dark:text-slate-300">EN</span> ANALYSIS
            </h3>
            <button
              onClick={() => handlePlayAudio(result.reason_english, 'en')}
              disabled={loadingAudio !== null}
              className={`p-2 rounded-full transition-all ${
                playingAudio === 'en' 
                  ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400' 
                  : 'text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
              title="Listen to explanation"
            >
              {loadingAudio === 'en' ? <Loader2 size={18} className="animate-spin" /> : playingAudio === 'en' ? <StopCircle size={18} /> : <Volume2 size={18} />}
            </button>
          </div>
          <p className="text-slate-700 dark:text-slate-200 leading-relaxed text-lg">
            {result.reason_english}
          </p>
        </div>

        {/* Hindi Section */}
        <div className="space-y-3">
           <div className="flex justify-between items-center">
            <h3 className="text-xs uppercase tracking-wider font-bold text-slate-500 dark:text-slate-400 flex items-center gap-2">
              <span className="bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded text-slate-600 dark:text-slate-300">HI</span> विश्लेषण
            </h3>
            <button
              onClick={() => handlePlayAudio(result.reason_hindi, 'hi')}
              disabled={loadingAudio !== null}
              className={`p-2 rounded-full transition-all ${
                playingAudio === 'hi' 
                  ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400' 
                  : 'text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
              title="Listen to explanation"
            >
              {loadingAudio === 'hi' ? <Loader2 size={18} className="animate-spin" /> : playingAudio === 'hi' ? <StopCircle size={18} /> : <Volume2 size={18} />}
            </button>
          </div>
          <p className="text-slate-700 dark:text-slate-200 leading-relaxed text-lg font-medium">
            {result.reason_hindi}
          </p>
        </div>
      </div>

      {/* Immediate Help Panel (New) */}
      {result.action_plan && (
        <div className="mx-6 md:mx-8 mb-6 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
          <div className="p-4 bg-slate-100 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-lg flex items-center gap-2">
              <ShieldCheck size={20} className="text-blue-600" />
              {result.action_plan.title_en} / {result.action_plan.title_hi}
            </h3>
          </div>
          <div className="p-6 space-y-4">
             <div className="grid gap-4">
                {result.action_plan.actions?.map((action) => renderAction(action))}
             </div>
             
             <div className="flex items-center gap-3 p-4 rounded-xl bg-green-50 dark:bg-green-900/10 border border-green-100 dark:border-green-900/30 text-green-800 dark:text-green-200 font-medium">
                <CheckCircle size={20} className="shrink-0" />
                <p>{result.action_plan.reassurance_en} / {result.action_plan.reassurance_hi}</p>
             </div>
          </div>
        </div>
      )}

      {/* Technical Details Toggle */}
      {result.technical_flags && result.technical_flags.length > 0 && (
        <div className="px-6 pb-2">
          <button 
            onClick={() => setShowDetails(!showDetails)}
            className="flex items-center gap-2 text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
          >
            {showDetails ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            {showDetails ? "Hide Technical Details" : "View Technical Flags"}
          </button>
          
          {showDetails && (
            <div className="mt-3 p-4 bg-slate-50 dark:bg-slate-950/50 rounded-xl border border-slate-100 dark:border-slate-800">
               <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Detected Flags</h4>
               <ul className="space-y-1">
                 {result.technical_flags.map((flag, index) => (
                   <li key={index} className="text-sm text-slate-700 dark:text-slate-200 flex items-start gap-2">
                     <span className="text-red-500 mt-0.5">•</span>
                     {flag}
                   </li>
                 ))}
               </ul>
            </div>
          )}
        </div>
      )}

      {/* Warning/Tip Footer */}
      <div className={`mt-4 px-6 py-4 border-t text-sm font-medium ${
        isSuspicious 
          ? 'border-red-100 dark:border-red-900/30 bg-red-50 dark:bg-red-950/30 text-red-800 dark:text-red-200' 
          : 'border-green-100 dark:border-green-900/30 bg-green-50 dark:bg-green-950/30 text-green-800 dark:text-green-200'
      }`}>
        <div className="flex items-start gap-3">
           {isSuspicious ? (
             <AlertTriangle className="shrink-0 mt-0.5" size={18} />
           ) : (
             <CheckCircle className="shrink-0 mt-0.5" size={18} />
           )}
           <span>
             {isSuspicious 
               ? "Do not click links or share personal info. / लिंक पर क्लिक न करें और व्यक्तिगत जानकारी साझा न करें।" 
               : "Always stay vigilant, even with safe messages. / सुरक्षित संदेशों के साथ भी हमेशा सतर्क रहें।"}
           </span>
        </div>
      </div>
    </div>
  );
};