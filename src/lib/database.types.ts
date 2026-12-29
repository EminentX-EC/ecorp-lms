export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18";
  };
  public: {
    Tables: {
      student_notice_reads:{Row:{student_id:string;notice_key:string;read_at:string};Insert:{notice_key:string};Update:never;Relationships:[]};
      student_support_requests:{Row:{id:string;student_id:string;category:string;subject:string;message:string;created_at:string};Insert:{category:string;subject:string;message:string};Update:never;Relationships:[]};
      teaching_staff:{Row:{user_id:string};Insert:{user_id:string};Update:{user_id?:string};Relationships:[]};
      homework_reset_history: {Row:{id:string;request_id:string;enrollment_id:string;session_id:string;class_id:string;assignment_id:string;original_submission_id:string;reset_by:string;reset_at:string;submission_snapshot:Json;answers_snapshot:Json};Insert:never;Update:never;Relationships:[]};
      attendance_records: {Row:{enrollment_id:string;session_id:string;class_id:string;window_id:string;checked_at:string};Insert:{enrollment_id:string;session_id:string;class_id:string;window_id:string;checked_at?:string};Update:{checked_at?:string};Relationships:[]};
      attendance_feedback: {Row:{enrollment_id:string;session_id:string;class_id:string;teacher_rating:number;ecorp_rating:number};Insert:{enrollment_id:string;session_id:string;class_id:string;teacher_rating:number;ecorp_rating:number};Update:{teacher_rating?:number;ecorp_rating?:number};Relationships:[]};
      student_care_records: {
        Row: {id: string; class_id: string; enrollment_id: string; actor_id: string; actor_name: string; request_id: string; visit_number: number; form_version: number; ratings: number[]; notes: string; created_at: string};
        Insert: never; Update: never; Relationships: [];
      };
      assessment_scores: {
        Row: {
          enrollment_id: string;
          exp1: number | null;
          exp2: number | null;
          exp3: number | null;
          exp4: number | null;
          final: number | null;
          mid: number | null;
        };
        Insert: {
          enrollment_id: string;
          exp1?: number | null;
          exp2?: number | null;
          exp3?: number | null;
          exp4?: number | null;
          final?: number | null;
          mid?: number | null;
        };
        Update: {
          enrollment_id?: string;
          exp1?: number | null;
          exp2?: number | null;
          exp3?: number | null;
          exp4?: number | null;
          final?: number | null;
          mid?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "assessment_scores_enrollment_id_fkey";
            columns: ["enrollment_id"];
            isOneToOne: true;
            referencedRelation: "enrollments";
            referencedColumns: ["id"];
          },
        ];
      };
      assignment_questions: {
        Row: {
          assignment_id: string;
          id: string;
          kind: string;
          max_points: number;
          options: Json | null;
          position: number;
          prompt: string;
          ui_key: string | null;
        };
        Insert: {
          assignment_id: string;
          id?: string;
          kind: string;
          max_points: number;
          options?: Json | null;
          position: number;
          prompt: string;
          ui_key?: string | null;
        };
        Update: {
          assignment_id?: string;
          id?: string;
          kind?: string;
          max_points?: number;
          options?: Json | null;
          position?: number;
          prompt?: string;
          ui_key?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "assignment_questions_assignment_id_fkey";
            columns: ["assignment_id"];
            isOneToOne: false;
            referencedRelation: "class_assignments";
            referencedColumns: ["id"];
          },
        ];
      };
      audit_logs: {
        Row: {
          actor_id: string | null;
          after_value: Json | null;
          before_value: Json | null;
          class_id: string | null;
          created_at: string;
          entity_id: string | null;
          event: string;
          id: number;
        };
        Insert: {
          actor_id?: string | null;
          after_value?: Json | null;
          before_value?: Json | null;
          class_id?: string | null;
          created_at?: string;
          entity_id?: string | null;
          event: string;
          id?: never;
        };
        Update: {
          actor_id?: string | null;
          after_value?: Json | null;
          before_value?: Json | null;
          class_id?: string | null;
          created_at?: string;
          entity_id?: string | null;
          event?: string;
          id?: never;
        };
        Relationships: [
          {
            foreignKeyName: "audit_logs_actor_id_fkey";
            columns: ["actor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "audit_logs_class_id_fkey";
            columns: ["class_id"];
            isOneToOne: false;
            referencedRelation: "classes";
            referencedColumns: ["id"];
          },
        ];
      };
      authoring_grants: {
        Row: {
          granted_at: string;
          granted_by: string;
          user_id: string;
        };
        Insert: {
          granted_at?: string;
          granted_by: string;
          user_id: string;
        };
        Update: {
          granted_at?: string;
          granted_by?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "authoring_grants_granted_by_fkey";
            columns: ["granted_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "authoring_grants_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      branch_managers: {
        Row: {
          branch_id: string;
          manager_id: string;
        };
        Insert: {
          branch_id: string;
          manager_id: string;
        };
        Update: {
          branch_id?: string;
          manager_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "branch_managers_branch_id_fkey";
            columns: ["branch_id"];
            isOneToOne: false;
            referencedRelation: "branches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "branch_managers_manager_id_fkey";
            columns: ["manager_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      branch_staff: {
        Row: {
          branch_id: string;
          user_id: string;
        };
        Insert: {
          branch_id: string;
          user_id: string;
        };
        Update: {
          branch_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "branch_staff_branch_id_fkey";
            columns: ["branch_id"];
            isOneToOne: false;
            referencedRelation: "branches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "branch_staff_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      branches: {
        Row: {
          id: string;
          name: string;
        };
        Insert: {
          id?: string;
          name: string;
        };
        Update: {
          id?: string;
          name?: string;
        };
        Relationships: [];
      };
      class_assignments: {
        Row: {
          class_id: string;
          due_at: string | null;
          id: string;
          opened_at: string | null;
          session_id: string;
          template_id: string | null;
          title: string;
        };
        Insert: {
          class_id: string;
          due_at?: string | null;
          id?: string;
          opened_at?: string | null;
          session_id: string;
          template_id?: string | null;
          title: string;
        };
        Update: {
          class_id?: string;
          due_at?: string | null;
          id?: string;
          opened_at?: string | null;
          session_id?: string;
          template_id?: string | null;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "class_assignments_session_id_class_id_fkey";
            columns: ["session_id", "class_id"];
            isOneToOne: false;
            referencedRelation: "class_sessions";
            referencedColumns: ["id", "class_id"];
          },
          {
            foreignKeyName: "class_assignments_template_id_fkey";
            columns: ["template_id"];
            isOneToOne: false;
            referencedRelation: "lesson_templates";
            referencedColumns: ["id"];
          },
        ];
      };
      class_sessions: {
        Row: {
          is_vlog: boolean;
          class_id: string;
          curriculum_lesson_id: string | null;
          id: string;
          number: number;
          starts_at: string;
          title: string;
        };
        Insert: {
          is_vlog?: boolean;
          class_id: string;
          curriculum_lesson_id?: string | null;
          id?: string;
          number: number;
          starts_at: string;
          title: string;
        };
        Update: {
          is_vlog?: boolean;
          class_id?: string;
          curriculum_lesson_id?: string | null;
          id?: string;
          number?: number;
          starts_at?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "class_sessions_class_id_fkey";
            columns: ["class_id"];
            isOneToOne: false;
            referencedRelation: "classes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "class_sessions_curriculum_lesson_id_fkey";
            columns: ["curriculum_lesson_id"];
            isOneToOne: false;
            referencedRelation: "curriculum_lessons";
            referencedColumns: ["id"];
          },
        ];
      };
      class_teachers: {
        Row: {
          class_id: string;
          teacher_id: string;
        };
        Insert: {
          class_id: string;
          teacher_id: string;
        };
        Update: {
          class_id?: string;
          teacher_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "class_teachers_class_id_fkey";
            columns: ["class_id"];
            isOneToOne: false;
            referencedRelation: "classes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "class_teachers_teacher_id_fkey";
            columns: ["teacher_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      // Insert sender/class labels are assigned by the database trigger, never accepted from callers.
      class_notices: {
        Row: {
          source: "Teacher" | "Academic Dept" | "ECORP"
          author_id: string
          author_name: string
          body: string
          class_id: string
          class_name: string
          created_at: string
          id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          source?: never
          author_id?: never
          author_name?: never
          body: string
          class_id: string
          class_name?: never
          created_at?: string
          id?: string
          title: string
        }
        Update: {
          source?: never
          author_id?: string
          author_name?: string
          body?: string
          class_id?: string
          class_name?: string
          created_at?: string
          id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_notices_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "class_notices_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      classes: {
        Row: {
          deleted_at:string|null;
          metadata_revision:number;
          starts_on: string | null;
          schedule_days: number[];
          start_time: string | null;
          end_time: string | null;
          archived_at: string | null;
          branch_id: string;
          course_version_id: string;
          id: string;
          name: string;
        };
        Insert: {
          deleted_at?:string|null;
          metadata_revision?:number;
          starts_on?: string | null;
          schedule_days?: number[];
          start_time?: string | null;
          end_time?: string | null;
          archived_at?: string | null;
          branch_id: string;
          course_version_id: string;
          id?: string;
          name: string;
        };
        Update: {
          deleted_at?:string|null;
          metadata_revision?:number;
          starts_on?: string | null;
          schedule_days?: number[];
          start_time?: string | null;
          end_time?: string | null;
          archived_at?: string | null;
          branch_id?: string;
          course_version_id?: string;
          id?: string;
          name?: string;
        };
        Relationships: [
          {
            foreignKeyName: "classes_branch_id_fkey";
            columns: ["branch_id"];
            isOneToOne: false;
            referencedRelation: "branches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "classes_course_version_id_fkey";
            columns: ["course_version_id"];
            isOneToOne: false;
            referencedRelation: "course_versions";
            referencedColumns: ["id"];
          },
        ];
      };
      course_version_catalog: {
        Row: {
          course_id: string;
          course_version_id: string;
        };
        Insert: {
          course_id: string;
          course_version_id: string;
        };
        Update: {
          course_id?: string;
          course_version_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "course_version_catalog_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "course_version_catalog_course_version_id_fkey";
            columns: ["course_version_id"];
            isOneToOne: true;
            referencedRelation: "course_versions";
            referencedColumns: ["id"];
          },
        ];
      };
      course_versions: {
        Row: {
          vlog_lessons: number[];
          id: string;
          policy_id: string;
          title: string;
        };
        Insert: {
          vlog_lessons?: number[];
          id?: string;
          policy_id: string;
          title: string;
        };
        Update: {
          vlog_lessons?: number[];
          id?: string;
          policy_id?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "course_versions_policy_id_fkey";
            columns: ["policy_id"];
            isOneToOne: false;
            referencedRelation: "grading_policies";
            referencedColumns: ["id"];
          },
        ];
      };
      courses: {
        Row: {
          id: string;
          learning_path_id: string;
          name: string;
        };
        Insert: {
          id?: string;
          learning_path_id: string;
          name: string;
        };
        Update: {
          id?: string;
          learning_path_id?: string;
          name?: string;
        };
        Relationships: [
          {
            foreignKeyName: "courses_learning_path_id_fkey";
            columns: ["learning_path_id"];
            isOneToOne: false;
            referencedRelation: "learning_paths";
            referencedColumns: ["id"];
          },
        ];
      };
      curriculum_lessons: {
        Row: {
          course_version_id: string;
          id: string;
          title: string;
        };
        Insert: {
          course_version_id: string;
          id?: string;
          title: string;
        };
        Update: {
          course_version_id?: string;
          id?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "curriculum_lessons_course_version_id_fkey";
            columns: ["course_version_id"];
            isOneToOne: false;
            referencedRelation: "course_versions";
            referencedColumns: ["id"];
          },
        ];
      };
      enrollments: {
        Row: {
          class_id: string;
          id: string;
          status: string;
          status_changed_at: string;
          student_id: string;
        };
        Insert: {
          class_id: string;
          id?: string;
          status?: string;
          status_changed_at?: string;
          student_id: string;
        };
        Update: {
          class_id?: string;
          id?: string;
          status?: string;
          status_changed_at?: string;
          student_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "enrollments_class_id_fkey";
            columns: ["class_id"];
            isOneToOne: false;
            referencedRelation: "classes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "enrollments_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      grading_policies: {
        Row: {
          experience: boolean;
          id: string;
          version: number;
        };
        Insert: {
          experience: boolean;
          id: string;
          version: number;
        };
        Update: {
          experience?: boolean;
          id?: string;
          version?: number;
        };
        Relationships: [];
      };
      learning_paths: {
        Row: {
          id: string;
          name: string;
        };
        Insert: {
          id: string;
          name: string;
        };
        Update: {
          id?: string;
          name?: string;
        };
        Relationships: [];
      };
      lesson_results: {
        Row: {
          class_id: string;
          earned_points: number;
          enrollment_id: string;
          max_points: number;
          score: number | null;
          session_id: string;
        };
        Insert: {
          class_id: string;
          earned_points: number;
          enrollment_id: string;
          max_points: number;
          score?: number | null;
          session_id: string;
        };
        Update: {
          class_id?: string;
          earned_points?: number;
          enrollment_id?: string;
          max_points?: number;
          score?: number | null;
          session_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lesson_results_enrollment_id_class_id_fkey";
            columns: ["enrollment_id", "class_id"];
            isOneToOne: false;
            referencedRelation: "enrollments";
            referencedColumns: ["id", "class_id"];
          },
          {
            foreignKeyName: "lesson_results_session_id_class_id_fkey";
            columns: ["session_id", "class_id"];
            isOneToOne: false;
            referencedRelation: "class_sessions";
            referencedColumns: ["id", "class_id"];
          },
        ];
      };
      lesson_templates: {
        Row: {
          content: Json;
          course_version_id: string;
          id: string;
          template_key: string;
          title: string;
        };
        Insert: {
          content: Json;
          course_version_id: string;
          id?: string;
          template_key: string;
          title: string;
        };
        Update: {
          content?: Json;
          course_version_id?: string;
          id?: string;
          template_key?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lesson_templates_course_version_id_fkey";
            columns: ["course_version_id"];
            isOneToOne: false;
            referencedRelation: "course_versions";
            referencedColumns: ["id"];
          },
        ];
      };
      platform_admins: {
        Row: {
          user_id: string;
        };
        Insert: {
          user_id: string;
        };
        Update: {
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "platform_admins_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          gender: string | null;
          birth_year: number | null;
          full_name: string;
          id: string;
          phone: string | null;
        };
        Insert: {
          gender?: string | null;
          birth_year?: number | null;
          full_name: string;
          id: string;
          phone?: string | null;
        };
        Update: {
          gender?: string | null;
          birth_year?: number | null;
          full_name?: string;
          id?: string;
          phone?: string | null;
        };
        Relationships: [];
      };
      published_results: {
        Row: {
          enrollment_id: string;
          experience_average: number | null;
          final: number;
          lesson_average: number;
          lesson_scores: Json;
          mid: number;
          overall: number;
          published_at: string;
          published_by: string;
        };
        Insert: {
          enrollment_id: string;
          experience_average?: number | null;
          final: number;
          lesson_average: number;
          lesson_scores: Json;
          mid: number;
          overall: number;
          published_at?: string;
          published_by: string;
        };
        Update: {
          enrollment_id?: string;
          experience_average?: number | null;
          final?: number;
          lesson_average?: number;
          lesson_scores?: Json;
          mid?: number;
          overall?: number;
          published_at?: string;
          published_by?: string;
        };
        Relationships: [
          {
            foreignKeyName: "published_results_enrollment_id_fkey";
            columns: ["enrollment_id"];
            isOneToOne: true;
            referencedRelation: "enrollments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "published_results_published_by_fkey";
            columns: ["published_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      submission_answers: {
        Row: {
          earned_points: number | null;
          graded_by: string | null;
          id: string;
          max_points: number;
          question_id: string;
          response: string;
          submission_id: string;
        };
        Insert: {
          earned_points?: number | null;
          graded_by?: string | null;
          id?: string;
          max_points: number;
          question_id: string;
          response: string;
          submission_id: string;
        };
        Update: {
          earned_points?: number | null;
          graded_by?: string | null;
          id?: string;
          max_points?: number;
          question_id?: string;
          response?: string;
          submission_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "submission_answers_graded_by_fkey";
            columns: ["graded_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "submission_answers_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "assignment_questions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "submission_answers_submission_id_fkey";
            columns: ["submission_id"];
            isOneToOne: false;
            referencedRelation: "submissions";
            referencedColumns: ["id"];
          },
        ];
      };
      submissions: {
        Row: {
          assignment_id: string;
          class_id: string;
          enrollment_id: string;
          id: string;
          submitted_at: string;
        };
        Insert: {
          assignment_id: string;
          class_id: string;
          enrollment_id: string;
          id?: string;
          submitted_at?: string;
        };
        Update: {
          assignment_id?: string;
          class_id?: string;
          enrollment_id?: string;
          id?: string;
          submitted_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "submissions_assignment_id_class_id_fkey";
            columns: ["assignment_id", "class_id"];
            isOneToOne: false;
            referencedRelation: "class_assignments";
            referencedColumns: ["id", "class_id"];
          },
          {
            foreignKeyName: "submissions_enrollment_id_class_id_fkey";
            columns: ["enrollment_id", "class_id"];
            isOneToOne: false;
            referencedRelation: "enrollments";
            referencedColumns: ["id", "class_id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      student_lesson_progress:{Args:{include_rates:boolean};Returns:Json};
      student_dashboard_stats:{Args:Record<PropertyKey,never>;Returns:Json};
      account_context: {Args:Record<PropertyKey,never>;Returns:Json};
      administration_snapshot: {Args:Record<PropertyKey,never>;Returns:Json};
      admin_accounts: {Args:{q?:string;page?:number};Returns:Json};
      save_role_permissions: {Args:{payload:Json};Returns:undefined};
      save_user_permissions: {Args:{payload:Json};Returns:undefined};
      save_staff_account: {Args:{payload:Json};Returns:string};
      care_class_list: {Args:Record<PropertyKey,never>;Returns:Json};
      care_class_panel: {Args:{cid:string};Returns:Json};
      edit_training_lesson: { Args: { vid: string; lesson_no: number; previous_title: string; new_title: string; previous_vlog: boolean; new_vlog: boolean }; Returns: string };
      rename_training_title: { Args: { vid: string; lesson_no: number; previous_title: string; new_title: string }; Returns: string };
      add_training_lesson: { Args: { vid: string; expected_number: number; lesson_title: string; vlog: boolean }; Returns: number };
      delete_training_lessons: {Args:{vid:string;numbers:number[]};Returns:number};
      training_access: { Args: Record<PropertyKey, never>; Returns: boolean };
      archive_training_course: { Args: { vid: string }; Returns: boolean };
      reorder_training_courses: { Args: { track: string; previous_ids: string[]; ordered_ids: string[] }; Returns: boolean };
      training_catalog: { Args: Record<PropertyKey, never>; Returns: Json };
      create_training_courses: { Args: {payload: Json}; Returns: Json };
      class_management_options:{Args:Record<PropertyKey,never>;Returns:Json};
      class_list_report:{Args:Record<PropertyKey,never>;Returns:Json};
      save_managed_class:{Args:{payload:Json};Returns:string};
      delete_managed_class:{Args:{cid:string;expected_revision:number};Returns:undefined};
      admin_dashboard_report: {Args: {report_month:string};Returns:Json};
      student_class_details: {
        Args: {cid:string};
        Returns: {schedule_days:number[];start_time:string|null;end_time:string|null;starts_on:string|null;teachers:Json}[];
      };
      student_import_preview: { Args: {cid:string;students:Json}; Returns:Json };
      reset_homework: {Args:{eid:string;sid:string;nonce:string};Returns:number};
      lesson_homework_state: {Args:{eid:string;sid:string};Returns:Json};
      check_in_with_feedback: {Args:{wid:string;teacher_rating:number;ecorp_rating:number};Returns:Json};
      student_attendance_options: {Args:never;Returns:Json};
      teacher_assignment_answer_key: { Args: { aid: string }; Returns: Json };
      check_teacher_preview: { Args: {aid:string; answers: Json}; Returns: Json };
      record_student_care: { Args: {cid: string; eid: string; nonce: string; answers: number[]; comment_text?: string}; Returns: string };
      open_attendance: { Args: { cid: string; sid: string }; Returns: Json };
      close_attendance: { Args: { wid: string }; Returns: undefined };
      check_in: { Args: { wid: string }; Returns: undefined };
      teacher_attendance_summary: {
        Args: never;
        Returns: {
          class_id: string;
          enrollment_id: string;
          absence_count: number;
        }[];
      };
      update_student_details: {
        Args: {
          cid: string;
          pid: string;
          new_name: string;
          new_phone: string;
          new_gender: string | null;
          new_birth_year: number | null;
          next_status: string;
        };
        Returns: undefined;
      };

      update_student_details_with_parent: {
        Args: Database["public"]["Functions"]["update_student_details"]["Args"] & {
          new_parent_name: string;
          new_parent_phone: string;
        };
        Returns: undefined;
      };
      training_exercise_document: { Args: { vid: string; lesson: number }; Returns: Json };
      approve_training_exercise: { Args: { vid: string; lesson: number; draft: Json; expected_revision: number }; Returns: number };
      read_class_worksheet: { Args: { aid: string; include_key?: boolean }; Returns: Json };
      approved_training_exercise: { Args: { vid: string; lesson: number }; Returns: Json };
      save_training_exercise_document: { Args: { vid: string; lesson: number; draft: Json; expected_revision: number }; Returns: number };
      training_lesson_document: { Args: { vid: string; lesson_number: number }; Returns: Json };
      save_training_lesson_document: { Args: { vid: string; lesson_number: number; body_html: string; expected_revision: number }; Returns: number };
      student_lesson_document: { Args: { cid: string; sid: string }; Returns: string | null };
      teacher_course_report: { Args: { full_course: boolean; group_ids: string[] | null }; Returns: Json };
      teacher_dashboard_report: { Args: never; Returns: Json };
      record_teacher_session_care: {
        Args: { cid: string; sid: string; eid: string; nonce: string; answers: number[]; comment_text: string };
        Returns: string;
      };
      teacher_care_counts: { Args: { class_ids: string[] }; Returns: { enrollment_id: string; missing: number; low_scores: number }[] };
      teacher_missing_homework: { Args: { class_ids: string[] }; Returns: { enrollment_id: string }[] };
      student_assignment_counts: { Args: { cid: string }; Returns: { assignment_id: string; parts: number | null; questions: number }[] };
      teacher_class_panel: {
        Args: { cid: string; view_name: string; target_enrollment?: string };
        Returns: Json;
      };
      assignment_progress: {
        Args: { aid: string; eid: string };
        Returns: Json;
      };
      class_course_catalog: {
        Args: never;
        Returns: {
          class_id: string;
          class_name: string;
          course_name: string;
          learning_path: string;
        }[];
      };
      create_class: {
        Args: { bid: string; class_name: string; vid: string };
        Returns: string;
      };
      grade_written: {
        Args: { answer_id: string; points: number };
        Returns: undefined;
      };
      my_student_information: { Args: never; Returns: Json };
      open_assignment: { Args: { aid: string }; Returns: string };
      override_answer_score: {
        Args: { answer_id: string; points: number; reason: string };
        Returns: undefined;
      };
      publish_scores: { Args: { eid: string }; Returns: undefined };
      class_learner_conditions: {
        Args: { cid: string };
        Returns: Json;
      };
      set_learner_condition: {
        Args: { cid: string; eid: string; code: string };
        Returns: undefined;
      };
      save_assessments: {
        Args: { eid: string; values_json: Json };
        Returns: undefined;
      };
      set_authoring: {
        Args: { enabled: boolean; pid: string };
        Returns: undefined;
      };
      set_enrollment: {
        Args: { cid: string; next_status: string; pid: string };
        Returns: string;
      };
      submit_assignment: {
        Args: { aid: string; answers: Json };
        Returns: string;
      };
      update_profile: {
        Args: { new_name: string; new_phone: string; pid: string };
        Returns: undefined;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
