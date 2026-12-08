export const APPLICATION_STATUSES = [
  "Saved",
  "Applied",
  "Under Review",
  "Assessment",
  "Interview",
  "Offer",
  "Rejected",
  "Withdrawn",
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const WORK_MODES = ["Remote", "Hybrid", "On-site"] as const;
export type WorkMode = (typeof WORK_MODES)[number];

export const EXPERIENCE_LEVELS = [
  "Student",
  "Fresh Graduate",
  "Early Career",
  "Experienced",
] as const;
export type ExperienceLevel = (typeof EXPERIENCE_LEVELS)[number];

export type ApplicationSource = "manual" | "extension";

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  target_role: string | null;
  experience_level: ExperienceLevel | null;
  created_at: string;
  updated_at: string;
}

export interface Resume {
  id: string;
  user_id: string;
  title: string;
  role_category: string;
  file_name: string;
  file_path: string;
  file_size: number;
  mime_type: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface Application {
  id: string;
  user_id: string;
  company: string;
  job_title: string;
  status: ApplicationStatus;
  job_url: string | null;
  job_description: string | null;
  platform: string;
  location: string | null;
  work_mode: WorkMode | null;
  salary_range: string | null;
  applied_date: string | null;
  next_follow_up_date: string | null;
  recruiter_name: string | null;
  recruiter_email: string | null;
  recruiter_phone: string | null;
  notes: string | null;
  resume_id: string | null;
  position_order: number;
  source: ApplicationSource;
  created_at: string;
  updated_at: string;
  resume?: Pick<Resume, "id" | "title" | "role_category" | "file_name"> | null;
}

export interface ApplicationEvent {
  id: string;
  user_id: string;
  application_id: string;
  event_type: string;
  from_status: string | null;
  to_status: string | null;
  summary: string;
  created_at: string;
  application?: Pick<Application, "id" | "company" | "job_title"> | null;
}

export interface FollowUp {
  id: string;
  user_id: string;
  application_id: string;
  title: string;
  due_date: string;
  notes: string | null;
  completed: boolean;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  application?: Pick<Application, "id" | "company" | "job_title" | "status"> | null;
}

export interface IntegrationToken {
  id: string;
  user_id: string;
  name: string;
  token_prefix: string;
  last_used_at: string | null;
  revoked_at: string | null;
  created_at: string;
}

export interface DashboardSummary {
  metrics: {
    total: number;
    inProgress: number;
    interviews: number;
    rejected: number;
    offers: number;
  };
  recentActivity: ApplicationEvent[];
  upcomingFollowUps: FollowUp[];
  trends: Array<{
    label: string;
    date: string;
    count: number;
  }>;
}

export interface AnalyticsSummary {
  totalApplications: number;
  interviewConversionRate: number;
  offerRate: number;
  responseRate: number;
  byStatus: Array<{
    status: ApplicationStatus;
    count: number;
  }>;
  overTime: Array<{
    date: string;
    label: string;
    count: number;
  }>;
  byPlatform: Array<{
    platform: string;
    count: number;
  }>;
  monthlyActivity: Array<{
    month: string;
    applications: number;
    interviews: number;
    offers: number;
  }>;
}
