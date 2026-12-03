export type AppPage =
  | 'home'
  | 'academy'
  | 'playground'
  | 'community'
  | 'explore'
  | 'creators'
  | 'resources'
  | 'html-reference'
  | 'ai-assistant'
  | 'library'
  | 'studio'
  | 'profile'
  | 'project'
  | 'login'
  | 'register'
  | 'forgot-password'
  | 'admin';

export interface UserAccount {
  id: string;
  email: string;
  email_verified: boolean;
  username: string;
  display_name: string;
  avatar_url: string;
  bio: string;
  role: 'member' | 'moderator' | 'admin';
  is_suspended: boolean;
  created_at: string;
}

export interface ProjectAuthor {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string;
  bio?: string;
  is_following?: boolean;
}

export interface ProjectItem {
  id: string;
  author_id: string;
  title: string;
  description: string;
  html_code: string;
  css_code: string;
  js_code: string;
  category: string;
  tags: string[];
  cover_url: string;
  visibility: 'public' | 'private';
  is_featured: boolean;
  views_count: number;
  likes_count: number;
  bookmarks_count: number;
  comments_count: number;
  created_at: string;
  updated_at: string;
  author: ProjectAuthor;
  viewer_liked: boolean;
  viewer_bookmarked: boolean;
}

export interface CommentItem {
  id: string;
  project_id: string;
  author_id: string;
  parent_id: string | null;
  body: string;
  likes_count: number;
  created_at: string;
  updated_at: string;
  viewer_liked: boolean;
  author: ProjectAuthor;
}

export interface CreatorSummary {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string;
  bio: string;
  created_at: string;
  projects_count: number;
  total_likes: number;
  total_views: number;
  followers_count: number;
  comments_count: number;
  activity_score: number;
  is_following: boolean;
}

export interface CodeSnippet {
  id: string;
  author_id: string;
  title: string;
  description: string;
  html_code: string;
  css_code: string;
  js_code: string;
  tags: string[];
  visibility: 'public' | 'private';
  created_at: string;
  updated_at: string;
  author_username?: string;
  author_display_name?: string;
}

export interface CollectionItem {
  id: string;
  owner_id: string;
  name: string;
  description: string;
  visibility: 'public' | 'private';
  created_at: string;
  updated_at: string;
  items?: ProjectItem[];
}

export interface NotificationItem {
  id: string;
  recipient_id: string;
  actor_id: string;
  type: 'like' | 'comment' | 'reply' | 'follow' | 'publish';
  project_id: string | null;
  comment_id: string | null;
  message: string;
  is_read: boolean | number;
  created_at: string;
  actor_username: string;
  actor_display_name: string;
  actor_avatar_url: string;
}

export interface ReportItem {
  id: string;
  reporter_id: string;
  target_type: 'project' | 'comment' | 'user';
  target_id: string;
  reason: string;
  status: 'open' | 'resolved' | 'dismissed';
  created_at: string;
  reporter_username: string;
  reporter_display_name: string;
}

export interface PlaygroundSeed {
  title?: string;
  html: string;
  css: string;
  js: string;
  projectId?: string;
}
