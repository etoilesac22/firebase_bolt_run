import { useState, useEffect, useRef } from "react";
import {
  ref,
  onValue,
  push,
  set,
  remove,
  query as rtdbQuery,
  limitToLast,
} from "firebase/database";
import {
  collection,
  addDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
} from "firebase/firestore";
import { db, rtdb } from "./firebase";
import { useAuth } from "./AuthContext";
import { MatePost, ChatMessage } from "./types";
import {
  MapPin,
  Clock,
  Calendar,
  Users,
  Gauge,
  Plus,
  ArrowLeft,
  Send,
} from "lucide-react";

export default function RunningMates() {
  const { user, signInWithGoogle, signOutGoogle } = useAuth();
  const [posts, setPosts] = useState<MatePost[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    const q = query(collection(db, "mates"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(q, (snap) => {
      const list: MatePost[] = [];
      snap.forEach((d) => {
        const data = d.data() as any;
        list.push({
          id: d.id,
          hostUid: data.hostUid,
          hostName: data.hostName,
          hostPhoto: data.hostPhoto,
          date: data.date,
          time: data.time,
          location: data.location,
          pace: data.pace,
          capacity: data.capacity,
          currentCount: data.currentCount ?? 0,
          description: data.description ?? "",
          createdAt: data.createdAt?.toMillis?.() ?? 0,
          applicants: data.applicants ?? {},
        });
      });
      setPosts(list);
    });
    return () => unsub();
  }, []);

  const selected = posts.find((p) => p.id === selectedId) ?? null;

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">러닝 메이트</h1>
          <p className="text-sm text-gray-500">함께 달릴 메이트를 모집해요</p>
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

      {selected ? (
        <MateDetail
          post={selected}
          onBack={() => setSelectedId(null)}
        />
      ) : (
        <MateList posts={posts} onSelect={setSelectedId} />
      )}
    </div>
  );
}

function MateList({
  posts,
  onSelect,
}: {
  posts: MatePost[];
  onSelect: (id: string) => void;
}) {
  const { user } = useAuth();
  const [showForm, setShowForm] = useState(false);

  if (showForm && user) {
    return <MateForm onCancel={() => setShowForm(false)} />;
  }

  return (
    <>
      {user && (
        <button
          onClick={() => setShowForm(true)}
          className="w-full mb-6 flex items-center justify-center gap-2 py-3 rounded-xl bg-blue-500 text-white font-semibold hover:bg-blue-600 transition-colors"
        >
          <Plus size={20} /> 모집글 작성
        </button>
      )}

      <div className="space-y-3">
        {posts.length === 0 && (
          <div className="text-center py-20 text-gray-400">
            아직 모집글이 없어요.
          </div>
        )}
        {posts.map((p) => (
          <button
            key={p.id}
            onClick={() => onSelect(p.id)}
            className="w-full text-left p-5 rounded-xl bg-white border border-gray-200 shadow-sm hover:shadow-md hover:border-blue-300 transition-all"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <img
                  src={p.hostPhoto || `https://ui-avatars.com/api/?name=${encodeURIComponent(p.hostName)}`}
                  alt={p.hostName}
                  className="w-7 h-7 rounded-full"
                />
                <span className="text-sm font-medium text-gray-700">{p.hostName}</span>
              </div>
              <span
                className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                  p.currentCount >= p.capacity
                    ? "bg-gray-100 text-gray-400"
                    : "bg-blue-100 text-blue-600"
                }`}
              >
                {p.currentCount}/{p.capacity}명
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-sm text-gray-600">
              <div className="flex items-center gap-1.5">
                <Calendar size={14} className="text-gray-400" />
                {p.date}
              </div>
              <div className="flex items-center gap-1.5">
                <Clock size={14} className="text-gray-400" />
                {p.time}
              </div>
              <div className="flex items-center gap-1.5">
                <MapPin size={14} className="text-gray-400" />
                {p.location}
              </div>
              <div className="flex items-center gap-1.5">
                <Gauge size={14} className="text-gray-400" />
                {p.pace}
              </div>
            </div>
          </button>
        ))}
      </div>
    </>
  );
}

function MateForm({ onCancel }: { onCancel: () => void }) {
  const { user } = useAuth();
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState("");
  const [location, setLocation] = useState("");
  const [pace, setPace] = useState("");
  const [capacity, setCapacity] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!user) return;
    if (!time || !location || !pace || !capacity) {
      alert("모든 항목을 입력하세요.");
      return;
    }
    setSubmitting(true);
    try {
      await addDoc(collection(db, "mates"), {
        hostUid: user.uid,
        hostName: user.displayName ?? "익명",
        hostPhoto: user.photoURL ?? "",
        date,
        time,
        location,
        pace,
        capacity: parseInt(capacity, 10),
        currentCount: 0,
        description,
        applicants: {},
        createdAt: serverTimestamp(),
      });
      onCancel();
    } catch (e) {
      console.error(e);
      alert("모집글 작성에 실패했습니다.");
    }
    setSubmitting(false);
  };

  return (
    <div className="p-5 rounded-xl bg-white border border-gray-200 space-y-4">
      <h2 className="text-lg font-bold text-gray-900">모집글 작성</h2>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs text-gray-500 mb-1 block">날짜</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
        </div>
        <div>
          <label className="text-xs text-gray-500 mb-1 block">시간</label>
          <input
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
        </div>
      </div>
      <div>
        <label className="text-xs text-gray-500 mb-1 block">장소</label>
        <input
          type="text"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="예: 한강공원 여의나루"
          className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs text-gray-500 mb-1 block">페이스</label>
          <input
            type="text"
            value={pace}
            onChange={(e) => setPace(e.target.value)}
            placeholder="예: 6:00/km"
            className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
        </div>
        <div>
          <label className="text-xs text-gray-500 mb-1 block">모집인원</label>
          <input
            type="number"
            value={capacity}
            onChange={(e) => setCapacity(e.target.value)}
            placeholder="예: 5"
            className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
        </div>
      </div>
      <div>
        <label className="text-xs text-gray-500 mb-1 block">설명</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="모집 내용을 적어주세요"
          rows={3}
          className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none"
        />
      </div>
      <div className="flex gap-2">
        <button
          onClick={onCancel}
          className="flex-1 py-2.5 rounded-lg border border-gray-300 text-gray-600 font-semibold hover:bg-gray-50"
        >
          취소
        </button>
        <button
          onClick={handleSubmit}
          disabled={submitting}
          className="flex-1 py-2.5 rounded-lg bg-blue-500 text-white font-semibold hover:bg-blue-600 disabled:opacity-50"
        >
          {submitting ? "등록 중..." : "모집글 등록"}
        </button>
      </div>
    </div>
  );
}

function MateDetail({ post, onBack }: { post: MatePost; onBack: () => void }) {
  const { user } = useAuth();
  const [showChat, setShowChat] = useState(false);
  const hasApplied = user ? !!post.applicants?.[user.uid] : false;
  const isHost = user?.uid === post.hostUid;

  if (!user) {
    return (
      <div>
        <button
          onClick={onBack}
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-4"
        >
          <ArrowLeft size={16} /> 목록으로
        </button>
        <div className="p-8 rounded-xl bg-white border border-gray-200 text-center">
          <p className="text-gray-500 mb-2">상세페이지 조회는 로그인 후 가능합니다.</p>
        </div>
      </div>
    );
  }

  if (showChat || isHost || hasApplied) {
    return (
      <ChatRoom
        mateId={post.id}
        post={post}
        onBack={onBack}
        onExit={() => setShowChat(false)}
      />
    );
  }

  const handleApply = async () => {
    if (!user) return;
    if (post.currentCount >= post.capacity) {
      alert("모집이 마감되었습니다.");
      return;
    }
    try {
      const mateRef = ref(rtdb, `mates/${post.id}/applicants/${user.uid}`);
      await set(mateRef, {
        name: user.displayName ?? "익명",
        photo: user.photoURL ?? "",
        appliedAt: Date.now(),
      });
      setShowChat(true);
    } catch (e) {
      console.error(e);
      alert("참가 신청에 실패했습니다.");
    }
  };

  return (
    <div>
      <button
        onClick={onBack}
        className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-4"
      >
        <ArrowLeft size={16} /> 목록으로
      </button>

      <div className="p-5 rounded-xl bg-white border border-gray-200 space-y-4">
        <div className="flex items-center gap-3">
          <img
            src={post.hostPhoto || `https://ui-avatars.com/api/?name=${encodeURIComponent(post.hostName)}`}
            alt={post.hostName}
            className="w-10 h-10 rounded-full"
          />
          <div>
            <p className="font-semibold text-gray-900 text-sm">{post.hostName}</p>
            <p className="text-xs text-gray-400">모집자</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <InfoTile icon={<Calendar size={16} />} label="날짜" value={post.date} color="emerald" />
          <InfoTile icon={<Clock size={16} />} label="시간" value={post.time} color="blue" />
          <InfoTile icon={<MapPin size={16} />} label="장소" value={post.location} color="amber" />
          <InfoTile icon={<Gauge size={16} />} label="페이스" value={post.pace} color="rose" />
        </div>

        <div className="flex items-center justify-between p-3 rounded-lg bg-blue-50">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Users size={16} className="text-blue-500" />
            모집 인원
          </div>
          <span className="font-bold text-blue-600">
            {post.currentCount}/{post.capacity}명
          </span>
        </div>

        {post.description && (
          <p className="text-sm text-gray-700 whitespace-pre-wrap">{post.description}</p>
        )}

        <button
          onClick={handleApply}
          disabled={post.currentCount >= post.capacity}
          className="w-full py-3 rounded-xl bg-blue-500 text-white font-semibold hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {post.currentCount >= post.capacity ? "모집 마감" : "참가 신청하기"}
        </button>
      </div>
    </div>
  );
}

function InfoTile({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  color: "emerald" | "blue" | "amber" | "rose";
}) {
  const colorMap = {
    emerald: "bg-emerald-50 text-emerald-600",
    blue: "bg-blue-50 text-blue-600",
    amber: "bg-amber-50 text-amber-600",
    rose: "bg-rose-50 text-rose-600",
  };
  return (
    <div className="p-3 rounded-lg bg-gray-50">
      <div className={`flex items-center gap-1.5 mb-1 ${colorMap[color]}`}>
        {icon}
        <span className="text-xs">{label}</span>
      </div>
      <p className="text-sm font-semibold text-gray-900">{value}</p>
    </div>
  );
}

function ChatRoom({
  mateId,
  post,
  onBack,
  onExit,
}: {
  mateId: string;
  post: MatePost;
  onBack: () => void;
  onExit: () => void;
}) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const msgRef = ref(rtdb, `chats/${mateId}/messages`);
    const q = rtdbQuery(msgRef, limitToLast(100));
    const unsub = onValue(q, (snap) => {
      const list: ChatMessage[] = [];
      snap.forEach((child) => {
        const v = child.val();
        list.push({
          id: child.key as string,
          uid: v.uid,
          userName: v.userName,
          text: v.text,
          timestamp: v.timestamp ?? 0,
        });
      });
      list.sort((a, b) => a.timestamp - b.timestamp);
      setMessages(list);
    });
    return () => unsub();
  }, [mateId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages]);

  const handleSend = async () => {
    if (!user || !text.trim()) return;
    try {
      const msgRef = ref(rtdb, `chats/${mateId}/messages`);
      await push(msgRef, {
        uid: user.uid,
        userName: user.displayName ?? "익명",
        text: text.trim(),
        timestamp: Date.now(),
      });
      setText("");
    } catch (e) {
      console.error(e);
    }
  };

  const handleCancel = async () => {
    if (!user) return;
    if (!confirm("참가를 취소하시겠습니까?")) return;
    try {
      await remove(ref(rtdb, `mates/${mateId}/applicants/${user.uid}`));
      onBack();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-200px)]">
      {/* Chat header */}
      <div className="flex items-center justify-between mb-3">
        <button
          onClick={onExit}
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
        >
          <ArrowLeft size={16} /> 상세로
        </button>
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-gray-700">
            {post.location} 채팅방
          </span>
          {user?.uid !== post.hostUid && (
            <button
              onClick={handleCancel}
              className="text-xs text-gray-400 hover:text-red-500"
            >
              참가 취소
            </button>
          )}
        </div>
      </div>

      {/* Messages */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto space-y-3 p-4 rounded-xl bg-white border border-gray-200"
      >
        {messages.length === 0 && (
          <div className="text-center text-gray-400 text-sm py-10">
            첫 메시지를 보내보세요!
          </div>
        )}
        {messages.map((m) => {
          const mine = m.uid === user?.uid;
          return (
            <div
              key={m.id}
              className={`flex ${mine ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[70%] px-4 py-2.5 rounded-2xl text-sm ${
                  mine
                    ? "bg-blue-500 text-white rounded-br-sm"
                    : "bg-gray-100 text-gray-800 rounded-bl-sm"
                }`}
              >
                {!mine && (
                  <p className="text-xs font-semibold mb-0.5 opacity-70">
                    {m.userName}
                  </p>
                )}
                <p>{m.text}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Input */}
      <div className="flex items-center gap-2 mt-3">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSend()}
          placeholder="메시지를 입력하세요"
          className="flex-1 px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
        />
        <button
          onClick={handleSend}
          disabled={!text.trim()}
          className="p-3 rounded-xl bg-blue-500 text-white hover:bg-blue-600 disabled:opacity-40"
        >
          <Send size={18} />
        </button>
      </div>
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
