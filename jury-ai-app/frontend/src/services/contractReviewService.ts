import { api } from './api';
import axios from 'axios';

export type RiskLevel = 'low' | 'medium' | 'high';

export interface ClauseResult {
  clause_text: string;
  ml_risk_level: RiskLevel;
  ml_confidence: number;
  ml_source: 'ml' | 'heuristic';
  indian_risks: string[];
  final_risk_level: RiskLevel;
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
  clause_results: ClauseResult[];
  source: 'legacy' | 'native' | 'ml';
}

export const contractReviewService = {
  async analyzeContract(contractText?: string, file?: File): Promise<ContractAnalyzeResponse> {
    const formData = new FormData();

    if (contractText && contractText.trim()) {
      formData.append('contract_text', contractText.trim());
    }
    if (file) {
      formData.append('file', file);
    }

    try {
      const response = await api.post<ContractAnalyzeResponse>('/contract-review/analyze', formData);
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data?.message || 'Contract analysis failed');
      }
      throw error;
    }
  },
};
