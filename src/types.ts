// ============================================================
//  DB 구조 정의 (참고용)
//
//  [Firestore] runs 컬렉션
//  ─────────────────────────────────────────
//  runs/{runId}
//    uid: string
//    userName: string
//    userPhoto: string
//    date: string          // "YYYY-MM-DD"
//    distanceKm: number
//    durationMin: number
//    memo: string
//    likeCount: number
//    createdAt: Timestamp
//
//    runs/{runId}/likes/{uid}     // 좋아요 토글
//      uid: string
//      createdAt: Timestamp
//
//    runs/{runId}/comments/{commentId}
//      uid: string
//      userName: string
//      userPhoto: string
//      text: string
//      createdAt: Timestamp
//
//  [Realtime DB] mates 노드
//  ─────────────────────────────────────────
//  mates/{mateId}
//    hostUid, hostName, hostPhoto
//    date, time, location, pace, capacity
//    currentCount: number
//    description: string
//    createdAt: number
//    applicants/{uid}: { name, photo, appliedAt }
//
//  chats/{mateId}/messages/{pushId}
//    uid, userName, text, timestamp
// ============================================================

export interface RunRecord {
  id: string;
  uid: string;
  userName: string;
  userPhoto: string;
  date: string;
  distanceKm: number;
  durationMin: number;
  memo: string;
  likeCount: number;
  createdAt: number;
}

export interface Comment {
  id: string;
  uid: string;
  userName: string;
  userPhoto: string;
  text: string;
  createdAt: number;
}

export interface MatePost {
  id: string;
  hostUid: string;
  hostName: string;
  hostPhoto: string;
  date: string;
  time: string;
  location: string;
  pace: string;
  capacity: number;
  currentCount: number;
  description: string;
  createdAt: number;
  applicants: Record<string, { name: string; photo: string; appliedAt: number }>;
}

export interface ChatMessage {
  id: string;
  uid: string;
  userName: string;
  text: string;
  timestamp: number;
}
