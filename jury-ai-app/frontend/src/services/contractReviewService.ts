import { api } from './api';
import axios from 'axios';

export type RiskLevel = 'low' | 'medium' | 'high';
export type ClauseLevel = RiskLevel | 'needs_review';
export const levelLabel = (level: ClauseLevel) => level === 'needs_review' ? 'Needs review' : level;

export interface ClauseResult {
  clause_text: string;
  ml_risk_level: RiskLevel;
  ml_confidence: number | null;
  ml_signals: ('online_terms' | 'contract_exposure' | 'liability_context')[];
  ml_references: string[];
  exposure_margin: number | null;
  ml_source: 'ml';
  reference: string;
  topic: string;
  evidence: string;
  unfair_score: number;
  indian_risks: string[];
  final_risk_level: ClauseLevel;
}

export interface ContractAnalyzeResponse {
  success: boolean;
  summary: string;
  document_type: string;
  risk_level: RiskLevel;
  risk_score: number;
  key_clauses_found: string[];
  missing_clauses: string[];
  suggestions: string[];
  clauses_analyzed: number;
  risky_clauses: number;
  high_risk_clauses: number;
  medium_risk_clauses: number;
  low_risk_clauses: number;
  needs_review_clauses: number;
  clause_results: ClauseResult[];
  source: 'ml';
  data: {
    engine: string;
    findings: Array<{
      level: RiskLevel;
      references: string[];
      message: string;
      action: string;
      calculation?: { assumptions: string[] };
    }>;
  };
}

export const contractReviewService = {
  async analyzeContract(contractText?: string, file?: File, signal?: AbortSignal): Promise<ContractAnalyzeResponse> {
    const formData = new FormData();

    if (contractText && contractText.trim()) {
      formData.append('contract_text', contractText.trim());
    }
    if (file) {
      formData.append('file', file);
    }

    try {
      const response = await api.post<ContractAnalyzeResponse>('/contract-review/analyze', formData, {signal});
      if (!response.data?.success || !Array.isArray(response.data.clause_results) ||
          !Array.isArray(response.data.data?.findings)) {
        throw new Error('The review service needs an update. Restart the contract backend and try again.');
      }
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data?.message || 'Contract analysis failed');
      }
      throw error;
    }
  },
};
