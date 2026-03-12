export type UserRole = "admin" | "staff" | "super-admin";

export interface Database {
  public: {
    Tables: {
      companies: {
        Row: {
          id: string;
          name: string;
          is_active: boolean;
          auto_reply_enabled: boolean;
          auto_reply_message: string;
          timezone: string;
          assignment_mode: "manual" | "round_robin" | "least_busy";
          last_assigned_to: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          is_active?: boolean;
          auto_reply_enabled?: boolean;
          auto_reply_message?: string;
          timezone?: string;
          assignment_mode?: "manual" | "round_robin" | "least_busy";
          last_assigned_to?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          is_active?: boolean;
          auto_reply_enabled?: boolean;
          auto_reply_message?: string;
          timezone?: string;
          assignment_mode?: "manual" | "round_robin" | "least_busy";
          last_assigned_to?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          company_id: string;
          full_name: string;
          email: string;
          role: UserRole;
          avatar_url: string | null;
          is_suspended: boolean;
          suspended_at: string | null;
          suspended_by: string | null;
          suspended_reason: string | null;
          created_at: string;
        };
        Insert: {
          id: string;
          company_id: string;
          full_name: string;
          email: string;
          role: UserRole;
          avatar_url?: string | null;
          is_suspended?: boolean;
          suspended_at?: string | null;
          suspended_by?: string | null;
          suspended_reason?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          company_id?: string;
          full_name?: string;
          email?: string;
          role?: UserRole;
          avatar_url?: string | null;
          is_suspended?: boolean;
          suspended_at?: string | null;
          suspended_by?: string | null;
          suspended_reason?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          }
        ];
      };
      conversations: {
        Row: {
          id: string;
          company_id: string;
          customer_name: string;
          customer_email: string;
          status: "open" | "closed";
          priority: "low" | "normal" | "high" | "urgent";
          assigned_to: string | null;
          type: "customer" | "internal";
          widget_customer_id: string | null;
          snoozed_until: string | null;
          snoozed_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          customer_name: string;
          customer_email: string;
          status?: "open" | "closed";
          priority?: "low" | "normal" | "high" | "urgent";
          assigned_to?: string | null;
          type?: "customer" | "internal";
          widget_customer_id?: string | null;
          snoozed_until?: string | null;
          snoozed_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          company_id?: string;
          customer_name?: string;
          customer_email?: string;
          status?: "open" | "closed";
          priority?: "low" | "normal" | "high" | "urgent";
          assigned_to?: string | null;
          type?: "customer" | "internal";
          widget_customer_id?: string | null;
          snoozed_until?: string | null;
          snoozed_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "conversations_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "conversations_assigned_to_fkey";
            columns: ["assigned_to"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      messages: {
        Row: {
          id: string;
          conversation_id: string;
          sender_id: string | null;
          sender_type: "staff" | "admin" | "customer";
          content: string;
          is_read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          conversation_id: string;
          sender_id?: string | null;
          sender_type: "staff" | "admin" | "customer";
          content: string;
          is_read?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          conversation_id?: string;
          sender_id?: string | null;
          sender_type?: "staff" | "admin" | "customer";
          content?: string;
          is_read?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "conversations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "messages_sender_id_fkey";
            columns: ["sender_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      typing_indicators: {
        Row: {
          id: string;
          conversation_id: string;
          user_id: string;
          is_typing: boolean;
          updated_at: string;
        };
        Insert: {
          id?: string;
          conversation_id: string;
          user_id: string;
          is_typing?: boolean;
          updated_at?: string;
        };
        Update: {
          id?: string;
          conversation_id?: string;
          user_id?: string;
          is_typing?: boolean;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "typing_indicators_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "conversations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "typing_indicators_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      internal_threads: {
        Row: {
          id: string;
          company_id: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          company_id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "internal_threads_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          }
        ];
      };
      internal_thread_members: {
        Row: {
          id: string;
          thread_id: string;
          user_id: string;
        };
        Insert: {
          id?: string;
          thread_id: string;
          user_id: string;
        };
        Update: {
          id?: string;
          thread_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "internal_thread_members_thread_id_fkey";
            columns: ["thread_id"];
            isOneToOne: false;
            referencedRelation: "internal_threads";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "internal_thread_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      internal_messages: {
        Row: {
          id: string;
          thread_id: string;
          sender_id: string;
          content: string;
          is_read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          thread_id: string;
          sender_id: string;
          content: string;
          is_read?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          thread_id?: string;
          sender_id?: string;
          content?: string;
          is_read?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "internal_messages_thread_id_fkey";
            columns: ["thread_id"];
            isOneToOne: false;
            referencedRelation: "internal_threads";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "internal_messages_sender_id_fkey";
            columns: ["sender_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      widget_customers: {
        Row: {
          id: string;
          company_id: string;
          name: string;
          email: string;
          browser: string | null;
          os: string | null;
          device: string | null;
          country: string | null;
          city: string | null;
          current_page: string | null;
          referrer: string | null;
          ip_address: string | null;
          last_seen_at: string | null;
          visit_count: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          name: string;
          email: string;
          browser?: string | null;
          os?: string | null;
          device?: string | null;
          country?: string | null;
          city?: string | null;
          current_page?: string | null;
          referrer?: string | null;
          ip_address?: string | null;
          last_seen_at?: string | null;
          visit_count?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          company_id?: string;
          name?: string;
          email?: string;
          browser?: string | null;
          os?: string | null;
          device?: string | null;
          country?: string | null;
          city?: string | null;
          current_page?: string | null;
          referrer?: string | null;
          ip_address?: string | null;
          last_seen_at?: string | null;
          visit_count?: number;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "widget_customers_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          }
        ];
      };
      canned_responses: {
        Row: {
          id: string;
          company_id: string;
          title: string;
          content: string;
          shortcut: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          title: string;
          content: string;
          shortcut?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          company_id?: string;
          title?: string;
          content?: string;
          shortcut?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "canned_responses_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          }
        ];
      };
      audit_logs: {
        Row: {
          id: string;
          actor_id: string | null;
          actor_email: string;
          action: string;
          entity_type: string;
          entity_id: string | null;
          metadata: Record<string, unknown>;
          created_at: string;
        };
        Insert: {
          id?: string;
          actor_id?: string | null;
          actor_email: string;
          action: string;
          entity_type: string;
          entity_id?: string | null;
          metadata?: Record<string, unknown>;
          created_at?: string;
        };
        Update: {
          id?: string;
          actor_id?: string | null;
          actor_email?: string;
          action?: string;
          entity_type?: string;
          entity_id?: string | null;
          metadata?: Record<string, unknown>;
          created_at?: string;
        };
        Relationships: [];
      };
      system_announcements: {
        Row: {
          id: string;
          company_id: string | null;
          title: string;
          content: string;
          created_by: string | null;
          is_active: boolean;
          created_at: string;
          expires_at: string | null;
        };
        Insert: {
          id?: string;
          company_id?: string | null;
          title: string;
          content: string;
          created_by?: string | null;
          is_active?: boolean;
          created_at?: string;
          expires_at?: string | null;
        };
        Update: {
          id?: string;
          company_id?: string | null;
          title?: string;
          content?: string;
          created_by?: string | null;
          is_active?: boolean;
          created_at?: string;
          expires_at?: string | null;
        };
        Relationships: [];
      };
      platform_config: {
        Row: {
          id: string;
          key: string;
          value: unknown;
          updated_by: string | null;
          updated_at: string;
        };
        Insert: {
          id?: string;
          key: string;
          value: unknown;
          updated_by?: string | null;
          updated_at?: string;
        };
        Update: {
          id?: string;
          key?: string;
          value?: unknown;
          updated_by?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      conversation_notes: {
        Row: {
          id: string;
          conversation_id: string;
          author_id: string;
          content: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          conversation_id: string;
          author_id: string;
          content: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          conversation_id?: string;
          author_id?: string;
          content?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      conversation_tags: {
        Row: {
          id: string;
          company_id: string;
          name: string;
          color: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          name: string;
          color: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          company_id?: string;
          name?: string;
          color?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      conversation_tag_assignments: {
        Row: {
          conversation_id: string;
          tag_id: string;
          assigned_at: string;
        };
        Insert: {
          conversation_id: string;
          tag_id: string;
          assigned_at?: string;
        };
        Update: {
          conversation_id?: string;
          tag_id?: string;
          assigned_at?: string;
        };
        Relationships: [];
      };
      csat_ratings: {
        Row: {
          id: string;
          conversation_id: string;
          company_id: string;
          rating: number;
          feedback: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          conversation_id: string;
          company_id: string;
          rating: number;
          feedback?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          conversation_id?: string;
          company_id?: string;
          rating?: number;
          feedback?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      blocked_visitors: {
        Row: {
          id: string;
          company_id: string;
          email: string | null;
          ip_address: string | null;
          reason: string | null;
          blocked_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          email?: string | null;
          ip_address?: string | null;
          reason?: string | null;
          blocked_by: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          company_id?: string;
          email?: string | null;
          ip_address?: string | null;
          reason?: string | null;
          blocked_by?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      staff_presence: {
        Row: {
          user_id: string;
          status: "online" | "away" | "offline";
          last_heartbeat: string;
          current_page: string | null;
        };
        Insert: {
          user_id: string;
          status?: "online" | "away" | "offline";
          last_heartbeat?: string;
          current_page?: string | null;
        };
        Update: {
          user_id?: string;
          status?: "online" | "away" | "offline";
          last_heartbeat?: string;
          current_page?: string | null;
        };
        Relationships: [];
      };
      pinned_conversations: {
        Row: {
          user_id: string;
          conversation_id: string;
          pinned_at: string;
        };
        Insert: {
          user_id: string;
          conversation_id: string;
          pinned_at?: string;
        };
        Update: {
          user_id?: string;
          conversation_id?: string;
          pinned_at?: string;
        };
        Relationships: [];
      };
      activity_feed: {
        Row: {
          id: string;
          company_id: string;
          actor_id: string | null;
          actor_name: string;
          event_type: string;
          description: string;
          entity_type: string | null;
          entity_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          actor_id?: string | null;
          actor_name: string;
          event_type: string;
          description: string;
          entity_type?: string | null;
          entity_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          company_id?: string;
          actor_id?: string | null;
          actor_name?: string;
          event_type?: string;
          description?: string;
          entity_type?: string | null;
          entity_id?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      business_hours: {
        Row: {
          id: string;
          company_id: string;
          day_of_week: number;
          is_open: boolean;
          open_time: string;
          close_time: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          day_of_week: number;
          is_open?: boolean;
          open_time?: string;
          close_time?: string;
        };
        Update: {
          id?: string;
          company_id?: string;
          day_of_week?: number;
          is_open?: boolean;
          open_time?: string;
          close_time?: string;
        };
        Relationships: [];
      };
      widget_settings: {
        Row: {
          id: string;
          company_id: string;
          primary_color: string;
          welcome_message: string;
          position: "bottom-right" | "bottom-left";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          primary_color?: string;
          welcome_message?: string;
          position?: "bottom-right" | "bottom-left";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          company_id?: string;
          primary_color?: string;
          welcome_message?: string;
          position?: "bottom-right" | "bottom-left";
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "widget_settings_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: true;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          }
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}

export type Company = Database["public"]["Tables"]["companies"]["Row"];
export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type Conversation = Database["public"]["Tables"]["conversations"]["Row"];
export type Message = Database["public"]["Tables"]["messages"]["Row"];
export type TypingIndicator = Database["public"]["Tables"]["typing_indicators"]["Row"];
export type InternalThread = Database["public"]["Tables"]["internal_threads"]["Row"];
export type InternalThreadMember = Database["public"]["Tables"]["internal_thread_members"]["Row"];
export type InternalMessage = Database["public"]["Tables"]["internal_messages"]["Row"];
export type WidgetCustomer = Database["public"]["Tables"]["widget_customers"]["Row"];
export type CannedResponse = Database["public"]["Tables"]["canned_responses"]["Row"];
export type WidgetSettings = Database["public"]["Tables"]["widget_settings"]["Row"];
export type AuditLog = Database["public"]["Tables"]["audit_logs"]["Row"];
export type SystemAnnouncement = Database["public"]["Tables"]["system_announcements"]["Row"];
export type PlatformConfig = Database["public"]["Tables"]["platform_config"]["Row"];
export type ConversationNote = Database["public"]["Tables"]["conversation_notes"]["Row"];
export type ConversationTag = Database["public"]["Tables"]["conversation_tags"]["Row"];
export type ConversationTagAssignment = Database["public"]["Tables"]["conversation_tag_assignments"]["Row"];
export type CsatRating = Database["public"]["Tables"]["csat_ratings"]["Row"];
export type BlockedVisitor = Database["public"]["Tables"]["blocked_visitors"]["Row"];
export type StaffPresence = Database["public"]["Tables"]["staff_presence"]["Row"];
export type PinnedConversation = Database["public"]["Tables"]["pinned_conversations"]["Row"];
export type ActivityFeedItem = Database["public"]["Tables"]["activity_feed"]["Row"];
export type BusinessHours = Database["public"]["Tables"]["business_hours"]["Row"];
