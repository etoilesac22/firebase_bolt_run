import { useState, useEffect } from "react";
import {
  collection,
  addDoc,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
  increment,
  runTransaction,
  doc as firestoreDoc,
} from "firebase/firestore";
import { db } from "./firebase";
import { useAuth } from "./AuthContext";
import { RunRecord, Comment } from "./types";
import {
  Zap,
  Trash2,
  Plus,
  Send,
} from "lucide-react";

export default function RunningRecords() {
  const { user, signInWithGoogle, signOutGoogle } = useAuth();
  const [records, setRecords] = useState<RunRecord[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [distance, setDistance] = useState("");
  const [duration, setDuration] = useState("");
  const [memo, setMemo] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const q = query(collection(db, "runs"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(q, (snap) => {
      const list: RunRecord[] = [];
      snap.forEach((d) => {
        const data = d.data() as any;
        list.push({
          id: d.id,
          uid: data.uid,
          userName: data.userName,
          userPhoto: data.userPhoto,
          date: data.date,
          distanceKm: data.distanceKm,
          durationMin: data.durationMin,
          memo: data.memo,
          likeCount: data.likeCount ?? 0,
          createdAt: data.createdAt?.toMillis?.() ?? 0,
        });
      });
      setRecords(list);
    });
    return () => unsub();
  }, []);

  const handleWrite = async () => {
    if (!user) return;
    const dist = parseFloat(distance);
    const dur = parseInt(duration, 10);
    if (isNaN(dist) || dist <= 0 || isNaN(dur) || dur <= 0) {
      alert("거리와 시간을 올바르게 입력하세요.");
      return;
    }
    setSubmitting(true);
    try {
      await addDoc(collection(db, "runs"), {
        uid: user.uid,
        userName: user.displayName ?? "익명",
        userPhoto: user.photoURL ?? "",
        date,
        distanceKm: dist,
        durationMin: dur,
        memo,
        likeCount: 0,
        createdAt: serverTimestamp(),
      });
      setDistance("");
      setDuration("");
      setMemo("");
      setShowForm(false);
    } catch (e) {
      console.error(e);
      alert("기록 작성에 실패했습니다.");
    }
    setSubmitting(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("이 기록을 삭제하시겠습니까?")) return;
    try {
      await deleteDoc(doc(db, "runs", id));
    } catch (e) {
      console.error(e);
    }
  };

  const handleLike = async (record: RunRecord) => {
    if (!user) return;
    const likeRef = firestoreDoc(db, "runs", record.id, "likes", user.uid);
    const runRef = doc(db, "runs", record.id);
    try {
      await runTransaction(db, async (tx) => {
        const likeSnap = await tx.get(likeRef);
        if (likeSnap.exists()) {
          tx.delete(likeRef);
          tx.update(runRef, { likeCount: increment(-1) });
        } else {
          tx.set(likeRef, { uid: user.uid, createdAt: serverTimestamp() });
          tx.update(runRef, { likeCount: increment(1) });
        }
      });
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">러닝 기록</h1>
          <p className="text-sm text-gray-500">함께 달린 기록을 공유해요</p>
        </div>
        {user ? (
          <div className="flex items-center gap-3">
            <img
              src={user.photoURL ?? ""}
              alt={user.displayName ?? ""}
              className="w-9 h-9 rounded-full"
            />
            <span className="text-sm font-medium text-gray-700 hidden sm:inline">
              {user.displayName}
            </span>
            <button
              onClick={signOutGoogle}
              className="text-sm text-gray-500 hover:text-gray-700"
            >
              로그아웃
            </button>
          </div>
        ) : (
          <button
            onClick={signInWithGoogle}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-gray-300 hover:bg-gray-50 text-sm font-medium text-gray-700"
          >
            <GoogleIcon /> 구글 로그인
          </button>
        )}
      </div>

      {/* Write button */}
      {user && (
        <button
          onClick={() => setShowForm(!showForm)}
          className="w-full mb-6 flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-500 text-white font-semibold hover:bg-emerald-600 transition-colors"
        >
          <Plus size={20} /> {showForm ? "작성 취소" : "러닝 기록 작성"}
        </button>
      )}

      {/* Write form */}
      {showForm && user && (
        <div className="mb-6 p-5 rounded-xl bg-white border border-gray-200 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs text-gray-500 mb-1 block">날짜</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
              />
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">거리 (km)</label>
              <input
                type="number"
                step="0.1"
                value={distance}
                onChange={(e) => setDistance(e.target.value)}
                placeholder="5.0"
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
              />
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">시간 (분)</label>
              <input
                type="number"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="30"
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
              />
            </div>
          </div>
          <div>
            <label className="text-xs text-gray-500 mb-1 block">한 줄 메모</label>
            <input
              type="text"
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              placeholder="오늘 달리기 소감"
              className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
            />
          </div>
          <button
            onClick={handleWrite}
            disabled={submitting}
            className="w-full py-2.5 rounded-lg bg-emerald-500 text-white font-semibold hover:bg-emerald-600 disabled:opacity-50"
          >
            {submitting ? "등록 중..." : "기록 등록"}
          </button>
        </div>
      )}

      {/* Feed */}
      <div className="space-y-4">
        {records.length === 0 && (
          <div className="text-center py-20 text-gray-400">
            아직 기록이 없어요. 첫 기록을 올려보세요!
          </div>
        )}
        {records.map((r) => (
          <RecordCard
            key={r.id}
            record={r}
            isOwner={user?.uid === r.uid}
            loggedIn={!!user}
            onLike={() => handleLike(r)}
            onDelete={() => handleDelete(r.id)}
          />
        ))}
      </div>
    </div>
  );
}

function RecordCard({
  record,
  isOwner,
  loggedIn,
  onLike,
  onDelete,
}: {
  record: RunRecord;
  isOwner: boolean;
  loggedIn: boolean;
  onLike: () => void;
  onDelete: () => void;
}) {
  const { user } = useAuth();
  const [liked, setLiked] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentText, setCommentText] = useState("");

  useEffect(() => {
    const q = query(
      collection(db, "runs", record.id, "comments"),
      orderBy("createdAt", "asc")
    );
    const unsub = onSnapshot(q, (snap) => {
      const list: Comment[] = [];
      snap.forEach((d) => {
        const data = d.data() as any;
        list.push({
          id: d.id,
          uid: data.uid,
          userName: data.userName,
          userPhoto: data.userPhoto,
          text: data.text,
          createdAt: data.createdAt?.toMillis?.() ?? 0,
        });
      });
      setComments(list);
    });
    return () => unsub();
  }, [record.id]);

  useEffect(() => {
    if (!user) {
      setLiked(false);
      return;
    }
    const unsub = onSnapshot(
      firestoreDoc(db, "runs", record.id, "likes", user.uid),
      (snap) => setLiked(snap.exists())
    );
    return () => unsub();
  }, [record.id, user]);

  const handleComment = async () => {
    if (!user || !commentText.trim()) return;
    try {
      await addDoc(collection(db, "runs", record.id, "comments"), {
        uid: user.uid,
        userName: user.displayName ?? "익명",
        userPhoto: user.photoURL ?? "",
        text: commentText.trim(),
        createdAt: serverTimestamp(),
      });
      setCommentText("");
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteComment = async (cid: string) => {
    try {
      await deleteDoc(doc(db, "runs", record.id, "comments", cid));
    } catch (e) {
      console.error(e);
    }
  };

  const pace = record.durationMin > 0
    ? (record.durationMin / record.distanceKm).toFixed(1)
    : "0";

  return (
    <div className="p-5 rounded-xl bg-white border border-gray-200 shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <img
            src={record.userPhoto || `https://ui-avatars.com/api/?name=${encodeURIComponent(record.userName)}`}
            alt={record.userName}
            className="w-10 h-10 rounded-full"
          />
          <div>
            <p className="font-semibold text-gray-900 text-sm">{record.userName}</p>
            <p className="text-xs text-gray-400">{record.date}</p>
          </div>
        </div>
        {isOwner && (
          <button
            onClick={onDelete}
            className="text-gray-400 hover:text-red-500 transition-colors"
          >
            <Trash2 size={18} />
          </button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="text-center p-3 rounded-lg bg-emerald-50">
          <p className="text-xs text-gray-500 mb-1">거리</p>
          <p className="text-lg font-bold text-emerald-600">{record.distanceKm} km</p>
        </div>
        <div className="text-center p-3 rounded-lg bg-blue-50">
          <p className="text-xs text-gray-500 mb-1">시간</p>
          <p className="text-lg font-bold text-blue-600">{record.durationMin} 분</p>
        </div>
        <div className="text-center p-3 rounded-lg bg-amber-50">
          <p className="text-xs text-gray-500 mb-1">페이스</p>
          <p className="text-lg font-bold text-amber-600">{pace}/km</p>
        </div>
      </div>

      {/* Memo */}
      {record.memo && (
        <p className="text-sm text-gray-700 mb-4">{record.memo}</p>
      )}

      {/* Like */}
      <div className="flex items-center gap-2 mb-3 pb-3 border-b border-gray-100">
        <button
          onClick={onLike}
          disabled={!loggedIn}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
            liked
              ? "bg-amber-100 text-amber-600"
              : loggedIn
              ? "bg-gray-100 text-gray-600 hover:bg-gray-200"
              : "bg-gray-50 text-gray-300 cursor-not-allowed"
          }`}
        >
          <Zap size={16} fill={liked ? "currentColor" : "none"} />
          {record.likeCount}
        </button>
        {!loggedIn && (
          <span className="text-xs text-gray-400">로그인 후 누를 수 있어요</span>
        )}
      </div>

      {/* Comments */}
      <div className="space-y-2">
        {comments.map((c) => (
          <div key={c.id} className="flex items-start gap-2 group">
            <img
              src={c.userPhoto || `https://ui-avatars.com/api/?name=${encodeURIComponent(c.userName)}`}
              alt={c.userName}
              className="w-7 h-7 rounded-full flex-shrink-0"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-gray-700">{c.userName}</span>
                {user?.uid === c.uid && (
                  <button
                    onClick={() => handleDeleteComment(c.id)}
                    className="text-gray-300 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 size={12} />
                  </button>
                )}
              </div>
              <p className="text-sm text-gray-600">{c.text}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Comment input */}
      {user ? (
        <div className="flex items-center gap-2 mt-3">
          <input
            type="text"
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleComment()}
            placeholder="댓글을 입력하세요"
            className="flex-1 px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
          />
          <button
            onClick={handleComment}
            disabled={!commentText.trim()}
            className="p-2 rounded-lg bg-emerald-500 text-white hover:bg-emerald-600 disabled:opacity-40"
          >
            <Send size={16} />
          </button>
        </div>
      ) : (
        <p className="text-xs text-gray-400 mt-3">댓글 작성은 로그인 후 가능합니다.</p>
      )}
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}
