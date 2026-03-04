import { LucideIcon } from 'lucide-react';

export interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
  adminOnly?: boolean;
}

export interface Announcement {
  id: number;
  title: string;
  content: string;
  created_at: string;
}

export interface Video {
  id: number;
  title: string;
  url: string;
  thumbnail: string;
  views: number;
  created_at: string;
}

export interface Comment {
  id: number;
  video_id: number;
  user_id: number;
  user_name: string;
  content: string;
  created_at: string;
}

export interface PrayerRequest {
  id: number;
  user_id: number;
  user_name?: string;
  content: string;
  is_anonymous: boolean;
  status: 'pending' | 'prayed' | 'answered';
  created_at: string;
}

export interface ChatMessage {
  id: number;
  user_id: number;
  user_name: string;
  content: string;
  created_at: string;
}
