/**
 * Future-ready AI Architecture Contracts for ApplyFlow.
 *
 * Per MVP scope, ApplyFlow does NOT simulate or fabricate AI responses.
 * These interfaces define the clean boundary where a real LLM / embedding
 * service will plug in without refactoring application data models.
 */

export interface JobDescriptionAnalysis {
  extractedSkills: string[];
  seniorityLevel: string;
  keyResponsibilities: string[];
  compensationSignals?: string;
}

export interface ResumeCompatibilityResult {
  score: number; // 0 - 100
  matchedKeywords: string[];
  missingKeywords: string[];
  recommendations: string[];
}

export interface SkillGapReport {
  targetRole: string;
  missingSkills: Array<{
    skill: string;
    frequencyInSavedJobs: number;
  }>;
}

export interface InterviewPrepGuide {
  applicationId: string;
  focusTopics: string[];
  behavioralPrompts: string[];
  technicalTopics: string[];
}

export interface ApplyFlowAIService {
  readonly isConfigured: boolean;
  analyzeJobDescription(
    jobDescription: string
  ): Promise<JobDescriptionAnalysis>;
  scoreResumeCompatibility(
    resumeText: string,
    jobDescription: string
  ): Promise<ResumeCompatibilityResult>;
  identifySkillGaps(
    resumeText: string,
    targetJobs: string[]
  ): Promise<SkillGapReport>;
  generateInterviewPrep(
    applicationId: string
  ): Promise<InterviewPrepGuide>;
}
