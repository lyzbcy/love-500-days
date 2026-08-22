// ============ 我们的内容（只改这个文件即可更新全站） ============

export const LOVE_START_DATE = "2025-04-09"; // 恋爱开始日期
export const ANNIVERSARY_DAYS = 500;         // 纪念天数

export interface GameEntry {
  title: string;      // 游戏名
  image?: string;     // public/games/ 下的图片路径，如 "./games/genshin.jpg"
  rank?: string;      // 段位/成就
  note: string;       // 我们的回忆文案
}

export interface TravelEntry {
  place: string;      // 地点名
  date: string;       // 日期，如 "2025-05-20"
  image?: string;     // public/travel/ 下的照片路径
  note: string;       // 回忆文案
}

export const heroTitle = "我们的 500 天";
export const heroSubtitle = "推开每一扇门，都是我们一起走过的日子";

export const games: GameEntry[] = [
  { title: "示例游戏", image: "", rank: "黄金双人", note: "（占位）我们第一次一起通宵上分的游戏。" },
];

export const travels: TravelEntry[] = [
  { place: "示例城市", date: "2025-06-01", image: "", note: "（占位）我们的第一次旅行。" },
];

export const confession = {
  letterTitle: "写给你的信",
  letterBody: "（占位）亲爱的……从 2025 年 4 月 9 日那天起……",
  signature: "爱你的捞鱼",
};

// ============ 以下为站点文案（门牌等），一般不用动 ============
export const doorLabels = {
  game: "游戏之门",
  travel: "旅行之门",
  confession: "告白之门",
  chat: "聊天之门",
  about: "关于我们",
};

export interface MilestoneEntry {
  date: string;   // 如 "2025-04-09"
  title: string;  // 如 "我们在一起了"
  note?: string;  // 补充说明
}

export const milestones: MilestoneEntry[] = [
  { date: "2025-04-09", title: "我们在一起了", note: "（占位）故事从这里开始" },
  { date: "2025-08-22", title: "在一起 500 天", note: "（占位）纪念日快乐" },
];
