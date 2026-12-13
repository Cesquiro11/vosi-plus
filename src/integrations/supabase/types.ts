export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      blocks: {
        Row: {
          blocked_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          user_id: string
        }
        Update: {
          blocked_id?: string
          user_id?: string
        }
        Relationships: []
      }
      comments: {
        Row: {
          body: string
          created_at: string
          id: string
          story_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          story_id: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          story_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comments_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
        ]
      }
      coupon_redemptions: {
        Row: {
          code: string
          created_at: string
          id: string
          user_id: string
          venue_id: string
        }
        ComputedFields: never
        Insert: {
          code?: string
          created_at?: string
          id?: string
          user_id: string
          venue_id: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          user_id?: string
          venue_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coupon_redemptions_venue_id_fkey"
            columns: ["venue_id"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
        ]
      }
      demo_profiles: {
        Row: {
          age: number
          bio: string
          city: string
          id: string
          intention: string
          name: string
          photo: string
          verified: boolean
        }
        ComputedFields: never
        Insert: {
          age: number
          bio: string
          city: string
          id: string
          intention: string
          name: string
          photo: string
          verified?: boolean
        }
        Update: {
          age?: number
          bio?: string
          city?: string
          id?: string
          intention?: string
          name?: string
          photo?: string
          verified?: boolean
        }
        Relationships: []
      }
      direct_messages: {
        Row: {
          body: string
          created_at: string
          id: string
          photo_path: string | null
          recipient_id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          id?: string
          photo_path?: string | null
          recipient_id: string
          sender_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          photo_path?: string | null
          recipient_id?: string
          sender_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          age: number | null
          bio: string
          city: string
          id: string
          intention: string
          name: string
          photo: string | null
          verified: boolean
        }
        ComputedFields: never
        Insert: {
          age?: number | null
          bio?: string
          city?: string
          id: string
          intention?: string
          name?: string
          photo?: string | null
          verified?: boolean
        }
        Update: {
          age?: number | null
          bio?: string
          city?: string
          id?: string
          intention?: string
          name?: string
          photo?: string | null
          verified?: boolean
        }
        Relationships: []
      }
      reactions: {
        Row: {
          story_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          story_id: string
          user_id: string
        }
        Update: {
          story_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reactions_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
        ]
      }
      registrations: {
        Row: {
          accepted_at: string
          birth_date: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string
          birth_date: string
          user_id: string
        }
        Update: {
          accepted_at?: string
          birth_date?: string
          user_id?: string
        }
        Relationships: []
      }
      reports: {
        Row: {
          created_at: string
          id: string
          message_id: string | null
          reason: string
          reporter_id: string
          target_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message_id?: string | null
          reason: string
          reporter_id: string
          target_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message_id?: string | null
          reason?: string
          reporter_id?: string
          target_id?: string
        }
        Relationships: []
      }
      room_messages: {
        Row: {
          body: string
          created_at: string
          demo_profile_id: string | null
          id: string
          room_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          demo_profile_id?: string | null
          id?: string
          room_id: string
          user_id?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          demo_profile_id?: string | null
          id?: string
          room_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "room_messages_demo_profile_id_fkey"
            columns: ["demo_profile_id"]
            isOneToOne: false
            referencedRelation: "demo_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "room_messages_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      rooms: {
        Row: {
          age_group: string | null
          demo_members: number
          description: string
          emoji: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          age_group?: string | null
          demo_members?: number
          description: string
          emoji: string
          id: string
          name: string
        }
        Update: {
          age_group?: string | null
          demo_members?: number
          description?: string
          emoji?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      stories: {
        Row: {
          body: string
          created_at: string
          demo_comments: number
          demo_likes: number
          demo_profile_id: string | null
          id: string
          image: string | null
          tag: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          demo_comments?: number
          demo_likes?: number
          demo_profile_id?: string | null
          id?: string
          image?: string | null
          tag?: string
          user_id?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          demo_comments?: number
          demo_likes?: number
          demo_profile_id?: string | null
          id?: string
          image?: string | null
          tag?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stories_demo_profile_id_fkey"
            columns: ["demo_profile_id"]
            isOneToOne: false
            referencedRelation: "demo_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      suspensions: {
        Row: {
          suspended_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          suspended_at?: string
          user_id: string
        }
        Update: {
          suspended_at?: string
          user_id?: string
        }
        Relationships: []
      }
      venues: {
        Row: {
          address: string
          category: string
          city: string
          description: string
          discount: string
          id: string
          image: string
          name: string
        }
        ComputedFields: never
        Insert: {
          address: string
          category: string
          city: string
          description: string
          discount: string
          id: string
          image: string
          name: string
        }
        Update: {
          address?: string
          category?: string
          city?: string
          description?: string
          discount?: string
          id?: string
          image?: string
          name?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      complete_registration: {
        Args: { accepted: boolean; display_name: string; dob: string }
        Returns: undefined
      }
      heylo_active: { Args: Record<PropertyKey, never>; Returns: boolean }
      heylo_age_group: { Args: Record<PropertyKey, never>; Returns: string }
      heylo_blocked: { Args: { other: string }; Returns: boolean }
      heylo_photos_allowed: { Args: { a: string; b: string }; Returns: boolean }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
