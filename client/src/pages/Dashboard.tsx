import { useState } from "react";
import { useDeviceAuth } from "@/contexts/DeviceAuthContext";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { trpc } from "@/lib/trpc";
import AnalyticsDashboard from "@/components/AnalyticsDashboard";
import ChannelManagement from "@/components/ChannelManagement";
import MediaUpload from "@/components/MediaUpload";

type TabType = "analytics" | "channels" | "upload";

export default function Dashboard() {
  const { user, loading } = useDeviceAuth();
  const [activeTab, setActiveTab] = useState<TabType>("analytics");
  const { data: channels, refetch: refetchChannels } = trpc.channels.list.useQuery();

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="animate-spin text-cyan-400" size={48} />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="border-b border-cyan-400/30 bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container py-4">
          <h1 className="text-2xl font-bold text-cyan-400 font-mono text-glow">
            [DASHBOARD]
          </h1>
        </div>
      </header>

      {/* Tabs */}
      <div className="border-b border-cyan-400/30 bg-card/30">
        <div className="container flex gap-0">
          <button
            onClick={() => setActiveTab("analytics")}
            className={`px-6 py-4 font-mono font-bold transition-colors border-b-2 ${
              activeTab === "analytics"
                ? "text-cyan-400 border-cyan-400"
                : "text-muted-foreground border-transparent hover:text-cyan-400"
            }`}
          >
            ANALYTICS
          </button>
          <button
            onClick={() => setActiveTab("channels")}
            className={`px-6 py-4 font-mono font-bold transition-colors border-b-2 ${
              activeTab === "channels"
                ? "text-cyan-400 border-cyan-400"
                : "text-muted-foreground border-transparent hover:text-cyan-400"
            }`}
          >
            CHANNELS
          </button>
          <button
            onClick={() => setActiveTab("upload")}
            className={`px-6 py-4 font-mono font-bold transition-colors border-b-2 ${
              activeTab === "upload"
                ? "text-cyan-400 border-cyan-400"
                : "text-muted-foreground border-transparent hover:text-cyan-400"
            }`}
          >
            UPLOAD
          </button>
        </div>
      </div>

      {/* Content */}
      <main className="container py-8">
        {activeTab === "analytics" && <AnalyticsDashboard />}

        {activeTab === "channels" && (
          <ChannelManagement
            channels={channels || []}
            onChannelDeleted={() => refetchChannels()}
          />
        )}

        {activeTab === "upload" && (
          <div className="max-w-2xl">
            <MediaUpload
              onSuccess={() => {
                setActiveTab("channels");
                refetchChannels();
              }}
            />
          </div>
        )}
      </main>
    </div>
  );
}
