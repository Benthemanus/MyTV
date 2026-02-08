import { useDeviceAuth } from "@/contexts/DeviceAuthContext";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import ChannelGuide from "@/components/ChannelGuide";
import MediaPlayer from "@/components/MediaPlayer";
import MediaUpload from "@/components/MediaUpload";

export default function Home() {
  const { user, loading, isAuthenticated } = useDeviceAuth();
  const [selectedChannelId, setSelectedChannelId] = useState<number | null>(null);
  const [showUpload, setShowUpload] = useState(false);

  const { data: channels, isLoading: channelsLoading, refetch: refetchChannels } = trpc.channels.list.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  const { data: channelDetail, isLoading: detailLoading } = trpc.channels.getPlaybackInfo.useQuery(
    { channelId: selectedChannelId! },
    { enabled: isAuthenticated && selectedChannelId !== null }
  );

  useEffect(() => {
    if (channels && channels.length > 0 && !selectedChannelId) {
      setSelectedChannelId(channels[0].id);
    }
  }, [channels, selectedChannelId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="animate-spin mx-auto mb-4 text-cyan-400" size={48} />
          <p className="text-cyan-400 font-mono text-glow">INITIALIZING SYSTEM...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="animate-spin mx-auto mb-4 text-cyan-400" size={48} />
          <p className="text-cyan-400 font-mono text-glow">AUTHENTICATING DEVICE...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="border-b border-cyan-400/30 bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container py-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-cyan-400 font-mono text-glow">
            [MYTV]
          </h1>
          <div className="flex gap-4">
            <a href="/dashboard">
              <Button className="bg-pink-500 text-white hover:bg-pink-400 font-bold font-mono">
                DASHBOARD
              </Button>
            </a>
            <Button
              onClick={() => setShowUpload(!showUpload)}
              className="bg-cyan-400 text-black hover:bg-cyan-300 font-bold font-mono"
            >
              + ADD MEDIA
            </Button>
          </div>
        </div>
      </header>

      {/* Upload Modal */}
      {showUpload && (
        <div className="fixed inset-0 bg-black/80 z-40 flex items-center justify-center">
          <div className="bg-card border border-cyan-400 p-8 max-w-2xl w-full mx-4">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-cyan-400 font-mono">UPLOAD MEDIA</h2>
              <button
                onClick={() => setShowUpload(false)}
                className="text-cyan-400 hover:text-cyan-300 font-mono"
              >
                [X]
              </button>
            </div>
            <MediaUpload onSuccess={() => {
              setShowUpload(false);
              refetchChannels();
            }} />
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="container py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Channel Guide */}
          <div className="lg:col-span-1">
            <div className="channel-guide">
              <div className="p-4 border-b border-cyan-400/30">
                <h2 className="text-lg font-bold text-cyan-400 font-mono">
                  CHANNELS [{channels?.length || 0}]
                </h2>
              </div>
              {channelsLoading ? (
                <div className="p-8 text-center">
                  <Loader2 className="animate-spin mx-auto text-cyan-400" />
                </div>
              ) : channels && channels.length > 0 ? (
                <ChannelGuide
                  channels={channels}
                  selectedChannelId={selectedChannelId}
                  onSelectChannel={setSelectedChannelId}
                />
              ) : (
                <div className="p-8 text-center text-muted-foreground font-mono">
                  <p className="mb-4">NO CHANNELS DETECTED</p>
                  <p className="text-sm">Upload media to create channels</p>
                </div>
              )}
            </div>
          </div>

          {/* Player */}
          <div className="lg:col-span-2">
            {selectedChannelId && channelDetail ? (
              <MediaPlayer channel={{
                ...channelDetail.channel,
                mediaList: channelDetail.mediaList.map(cm => ({ media: cm.media })),
                currentPosition: channelDetail.currentPosition,
              }} />
            ) : (
              <div className="player-container flex items-center justify-center">
                <div className="text-center">
                  <p className="text-cyan-400 font-mono text-glow mb-4">
                    [NO CHANNEL SELECTED]
                  </p>
                  <p className="text-muted-foreground font-mono text-sm">
                    Select a channel from the guide to begin surfing
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
