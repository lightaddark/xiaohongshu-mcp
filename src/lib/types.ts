/**
 * 小红书数据类型定义
 */

// 笔记摘要
export interface NoteSummary {
  id: string;
  title: string;
  author: string;
  authorId: string;
  likes: string;
  cover: string;
  link: string;
}

// 笔记详情
export interface NoteDetail {
  id: string;
  title: string;
  content: string;
  author: string;
  authorId: string;
  likes: number;
  collects: number;
  comments: number;
  publishTime: string;
  tags: string[];
  images: string[];
}

// 用户信息
export interface UserInfo {
  id: string;
  name: string;
  avatar: string;
  desc: string;
  follows: number;
  fans: number;
  liked: number;
  notes: number;
}

// 热门话题
export interface HotTopic {
  name: string;
  heat: string;
  link: string;
}