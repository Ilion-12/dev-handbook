export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type UserRole = 'learner' | 'moderator' | 'admin';
export type BookmarkItemType = 'lesson' | 'project' | 'troubleshooting' | 'reference' | 'tool' | 'ai';
export type ActivityType = 'viewed' | 'completed' | 'bookmarked' | 'devlab_completed';
export type SkillLevel = 'beginner' | 'intermediate' | 'advanced';
export type PathStepStatus = 'not_started' | 'in_progress' | 'completed';
export type SubmissionCategory =
  | 'programming_tip'
  | 'troubleshooting'
  | 'useful_command'
  | 'developer_resource'
  | 'project_idea'
  | 'tutorial_suggestion';
export type SubmissionStatus = 'pending' | 'under_review' | 'approved' | 'rejected';
export type NotificationKind =
  | 'learning_reminder'
  | 'new_material'
  | 'bookmark_update'
  | 'submission_status'
  | 'account_security';

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          username: string | null;
          display_name: string;
          bio: string;
          avatar_url: string | null;
          role: UserRole;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          username?: string | null;
          display_name?: string;
          bio?: string;
          avatar_url?: string | null;
          role?: UserRole;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          username?: string | null;
          display_name?: string;
          bio?: string;
          avatar_url?: string | null;
          role?: UserRole;
          updated_at?: string;
        };
        Relationships: [];
      };
      user_learning_state: {
        Row: {
          user_id: string;
          completed_ids: string[];
          search_history: string[];
          last_synced_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          completed_ids?: string[];
          search_history?: string[];
          last_synced_at?: string;
        };
        Update: {
          completed_ids?: string[];
          search_history?: string[];
          last_synced_at?: string;
        };
        Relationships: [];
      };
      user_bookmarks: {
        Row: {
          id: string;
          user_id: string;
          item_id: string;
          title: string;
          url: string;
          section_label: string;
          item_type: BookmarkItemType;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          item_id: string;
          title: string;
          url: string;
          section_label?: string;
          item_type?: BookmarkItemType;
          created_at?: string;
        };
        Update: {
          title?: string;
          url?: string;
          section_label?: string;
          item_type?: BookmarkItemType;
        };
        Relationships: [];
      };
      user_recent_activity: {
        Row: {
          id: string;
          user_id: string;
          item_id: string;
          title: string;
          url: string;
          section_label: string;
          activity_type: ActivityType;
          occurred_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          item_id: string;
          title: string;
          url: string;
          section_label?: string;
          activity_type: ActivityType;
          occurred_at?: string;
        };
        Update: {
          title?: string;
          url?: string;
          section_label?: string;
          activity_type?: ActivityType;
        };
        Relationships: [];
      };
      user_learning_paths: {
        Row: {
          id: string;
          user_id: string;
          goal_id: string;
          goal_title: string;
          skill_level: SkillLevel;
          selected_technologies: string[];
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          goal_id: string;
          goal_title: string;
          skill_level: SkillLevel;
          selected_technologies?: string[];
          is_active?: boolean;
        };
        Update: {
          goal_title?: string;
          skill_level?: SkillLevel;
          selected_technologies?: string[];
          is_active?: boolean;
        };
        Relationships: [];
      };
      user_path_progress: {
        Row: {
          id: string;
          user_id: string;
          path_id: string;
          step_id: string;
          status: PathStepStatus;
          completed_at: string | null;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          path_id: string;
          step_id: string;
          status?: PathStepStatus;
          completed_at?: string | null;
        };
        Update: {
          status?: PathStepStatus;
          completed_at?: string | null;
        };
        Relationships: [];
      };
      user_dev_lab_progress: {
        Row: {
          id: string;
          user_id: string;
          scenario_id: string;
          completed: boolean;
          best_score: number;
          attempts: number;
          hints_used: number;
          clues_inspected: number;
          achievements: string[];
          last_attempt_at: string;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          scenario_id: string;
          completed?: boolean;
          best_score?: number;
          attempts?: number;
          hints_used?: number;
          clues_inspected?: number;
          achievements?: string[];
          last_attempt_at?: string;
          completed_at?: string | null;
        };
        Update: {
          completed?: boolean;
          best_score?: number;
          attempts?: number;
          hints_used?: number;
          clues_inspected?: number;
          achievements?: string[];
          last_attempt_at?: string;
          completed_at?: string | null;
        };
        Relationships: [];
      };
      community_submissions: {
        Row: {
          id: string;
          user_id: string;
          author_name: string;
          category: SubmissionCategory;
          title: string;
          summary: string;
          content: string;
          reference_url: string | null;
          tags: string[];
          status: SubmissionStatus;
          reviewer_notes: string | null;
          reviewed_by: string | null;
          reviewed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          author_name: string;
          category: SubmissionCategory;
          title: string;
          summary: string;
          content: string;
          reference_url?: string | null;
          tags?: string[];
          status?: SubmissionStatus;
          reviewer_notes?: string | null;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
        };
        Update: {
          category?: SubmissionCategory;
          title?: string;
          summary?: string;
          content?: string;
          reference_url?: string | null;
          tags?: string[];
          status?: SubmissionStatus;
          reviewer_notes?: string | null;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
        };
        Relationships: [];
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          kind: NotificationKind;
          title: string;
          body: string;
          action_url: string | null;
          read_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          kind: NotificationKind;
          title: string;
          body: string;
          action_url?: string | null;
          read_at?: string | null;
        };
        Update: {
          read_at?: string | null;
        };
        Relationships: [];
      };
      user_preferences: {
        Row: {
          user_id: string;
          learning_reminders: boolean;
          new_learning_materials: boolean;
          bookmarked_updates: boolean;
          submission_status_updates: boolean;
          important_account_notices: boolean;
          preferred_terminal: 'powershell' | 'bash';
          preferred_track: 'python' | 'javascript' | 'web' | 'backend';
          updated_at: string;
        };
        Insert: {
          user_id: string;
          learning_reminders?: boolean;
          new_learning_materials?: boolean;
          bookmarked_updates?: boolean;
          submission_status_updates?: boolean;
          important_account_notices?: boolean;
          preferred_terminal?: 'powershell' | 'bash';
          preferred_track?: 'python' | 'javascript' | 'web' | 'backend';
        };
        Update: {
          learning_reminders?: boolean;
          new_learning_materials?: boolean;
          bookmarked_updates?: boolean;
          submission_status_updates?: boolean;
          important_account_notices?: boolean;
          preferred_terminal?: 'powershell' | 'bash';
          preferred_track?: 'python' | 'javascript' | 'web' | 'backend';
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
