import { trpc } from "@/lib/trpc";
import { Loader2 } from "lucide-react";

export default function AnalyticsDashboard() {
  const { data: analytics, isLoading } = trpc.viewing.getAnalytics.useQuery();
  const { data: viewingHistory } = trpc.viewing.getHistory.useQuery();

  const formatTime = (ms: number): string => {
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);

    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="animate-spin text-cyan-400" />
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="text-center py-8 text-muted-foreground font-mono">
        <p>NO ANALYTICS DATA</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-card border border-cyan-400/30 p-4">
          <p className="text-xs text-cyan-400 font-mono mb-2">TOTAL MEDIA</p>
          <p className="text-2xl font-bold text-foreground font-mono">
            {analytics.totalMediaFiles}
          </p>
        </div>
        <div className="bg-card border border-cyan-400/30 p-4">
          <p className="text-xs text-cyan-400 font-mono mb-2">CHANNELS</p>
          <p className="text-2xl font-bold text-foreground font-mono">
            {analytics.totalChannels}
          </p>
        </div>
        <div className="bg-card border border-cyan-400/30 p-4">
          <p className="text-xs text-cyan-400 font-mono mb-2">WATCH TIME</p>
          <p className="text-2xl font-bold text-foreground font-mono">
            {formatTime(analytics.totalWatchTimeMs)}
          </p>
        </div>
        <div className="bg-card border border-cyan-400/30 p-4">
          <p className="text-xs text-cyan-400 font-mono mb-2">SESSIONS</p>
          <p className="text-2xl font-bold text-foreground font-mono">
            {viewingHistory?.length || 0}
          </p>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-card border border-cyan-400/30 p-4">
        <h3 className="text-sm font-bold text-cyan-400 font-mono mb-4">
          RECENT ACTIVITY
        </h3>
        {viewingHistory && viewingHistory.length > 0 ? (
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {viewingHistory.slice(0, 10).map((entry: any, idx: number) => (
              <div
                key={idx}
                className="text-xs text-muted-foreground font-mono border-b border-cyan-400/10 pb-2"
              >
                <p>
                  <span className="text-cyan-400">Channel #{entry.channelId}</span>
                  {" - "}
                  <span className="text-foreground">
                    {formatTime(entry.watchedDurationMs)} watched
                  </span>
                </p>
                <p className="text-xs text-muted-foreground">
                  {new Date(entry.createdAt).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground font-mono">
            NO VIEWING HISTORY
          </p>
        )}
      </div>
    </div>
  );
}
