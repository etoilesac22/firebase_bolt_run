import { useState } from "react";
import { AuthProvider } from "./AuthContext";
import RunningRecords from "./RunningRecords";
import RunningMates from "./RunningMates";
import { Activity, Users } from "lucide-react";

type Tab = "records" | "mates";

function App() {
  const [tab, setTab] = useState<Tab>("records");

  return (
    <AuthProvider>
      <div className="min-h-screen bg-gray-50">
        {/* Tab bar */}
        <div className="sticky top-0 z-10 bg-white border-b border-gray-200">
          <div className="max-w-2xl mx-auto flex">
            <button
              onClick={() => setTab("records")}
              className={`flex-1 flex items-center justify-center gap-2 py-4 text-sm font-semibold transition-colors relative ${
                tab === "records"
                  ? "text-emerald-600"
                  : "text-gray-400 hover:text-gray-600"
              }`}
            >
              <Activity size={18} />
              러닝 기록
              {tab === "records" && (
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-12 h-0.5 bg-emerald-500 rounded-full" />
              )}
            </button>
            <button
              onClick={() => setTab("mates")}
              className={`flex-1 flex items-center justify-center gap-2 py-4 text-sm font-semibold transition-colors relative ${
                tab === "mates"
                  ? "text-blue-600"
                  : "text-gray-400 hover:text-gray-600"
              }`}
            >
              <Users size={18} />
              러닝 메이트
              {tab === "mates" && (
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-12 h-0.5 bg-blue-500 rounded-full" />
              )}
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="pb-8">
          {tab === "records" ? <RunningRecords /> : <RunningMates />}
        </div>
      </div>
    </AuthProvider>
  );
}

export default App;
