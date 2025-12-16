export interface HelpAction {
  action_id: 'call_1930' | 'open_cybercrime_portal' | 'copy_complaint_text' | string;
  label_hi: string;
  label_en: string;
  description_hi: string;
  description_en: string;
}

export interface ActionPlan {
  title_hi: string;
  title_en: string;
  actions: HelpAction[];
  complaint_text_hi: string;
  complaint_text_en: string;
  reassurance_hi: string;
  reassurance_en: string;
}

export interface ScamAnalysisResult {
  is_suspicious: boolean;
  verdict_short_en: string;
  reason_english: string;
  verdict_short_hi: string;
  reason_hindi: string;
  risk_score: number; // 0 to 100
  technical_flags: string[]; // e.g. ["IP Address URL", "Suspicious TLD"]
  action_plan: ActionPlan;
}

export interface HistoryItem extends ScamAnalysisResult {
  id: string;
  timestamp: number;
  textSnippet: string;
}

export type Language = 'en' | 'hi';

export enum AnalysisStatus {
  IDLE = 'IDLE',
  ANALYZING = 'ANALYZING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR'
}