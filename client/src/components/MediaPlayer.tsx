import { useEffect, useRef, useState } from "react";
import { trpc } from "@/lib/trpc";

const formatTime = (ms: number): string => {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  }
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
};

interface MediaPlayerProps {
  channel: {
    id: number;
    name: string;
    description?: string | null;
    mediaList: Array<{ media: { id: number; title: string; durationMs: number; fileUrl: string; fileType: "video" | "audio" } }>;
    currentPosition: {
      currentMediaIndex: number;
      positionInMediaMs: number;
      totalDurationMs: number;
    };
  };
}

export default function MediaPlayer({ channel }: MediaPlayerProps) {
  const playerRef = useRef<HTMLVideoElement | HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(channel.currentPosition.positionInMediaMs / 1000);
  const recordWatchMutation = trpc.playback.recordWatch.useMutation();

  const currentMedia = channel.mediaList[channel.currentPosition.currentMediaIndex]?.media;
  const isVideo = currentMedia?.fileType === "video";

  // Sync player to virtual timeline
  useEffect(() => {
    if (playerRef.current && currentMedia) {
      const targetTime = channel.currentPosition.positionInMediaMs / 1000;
      playerRef.current.currentTime = targetTime;
      if (isPlaying) {
        playerRef.current.play().catch(() => {
          // Autoplay might be blocked
        });
      }
    }
  }, [currentMedia, channel.currentPosition, isPlaying]);

  // Record watch time periodically
  useEffect(() => {
    if (!currentMedia) return;

    const interval = setInterval(() => {
      recordWatchMutation.mutate({
        channelId: channel.id,
        mediaId: currentMedia.id,
        watchedDurationMs: 5000, // Record 5 seconds of watch time
      });
    }, 5000);

    return () => clearInterval(interval);
  }, [currentMedia, channel.id, recordWatchMutation]);

  const handleTimeUpdate = (e: React.SyntheticEvent<HTMLVideoElement | HTMLAudioElement>) => {
    const target = e.currentTarget;
    setCurrentTime(target.currentTime);
  };

  const handlePlayPause = () => {
    if (playerRef.current) {
      if (isPlaying) {
        playerRef.current.pause();
      } else {
        playerRef.current.play().catch(() => {});
      }
      setIsPlaying(!isPlaying);
    }
  };

  if (!currentMedia) {
    return (
      <div className="player-container flex items-center justify-center">
        <div className="text-center">
          <p className="text-cyan-400 font-mono text-glow">LOADING MEDIA...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Player */}
      <div className="player-container flex flex-col items-center justify-center bg-black relative">
        {isVideo ? (
          <video
            ref={playerRef as React.RefObject<HTMLVideoElement>}
            src={currentMedia.fileUrl}
            onTimeUpdate={handleTimeUpdate}
            className="w-full h-full object-contain"
            controls
            autoPlay
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center">
            <audio
              ref={playerRef as React.RefObject<HTMLAudioElement>}
              src={currentMedia.fileUrl}
              onTimeUpdate={handleTimeUpdate}
              autoPlay
              controls
              className="w-full"
            />
            <div className="mt-8 text-center">
              <div className="text-cyan-400 font-mono text-glow text-2xl mb-4">
                ♪ AUDIO STREAM ♪
              </div>
              <p className="text-foreground font-mono">{currentMedia.title}</p>
            </div>
          </div>
        )}
      </div>

      {/* Player Info */}
      <div className="bg-card border border-cyan-400 p-6 space-y-4">
        <div>
          <h3 className="text-lg font-bold text-cyan-400 font-mono mb-2">
            [CHANNEL: {channel.name}]
          </h3>
          {channel.description && (
            <p className="text-sm text-muted-foreground font-mono">{channel.description}</p>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-sm font-mono">
            <span className="text-cyan-400">NOW PLAYING:</span>
            <span className="text-foreground">{currentMedia.title}</span>
          </div>
          <div className="flex justify-between text-sm font-mono">
            <span className="text-cyan-400">POSITION:</span>
            <span className="text-pink-500">
              {formatTime(currentTime * 1000)} / {formatTime(currentMedia.durationMs)}
            </span>
          </div>
          <div className="flex justify-between text-sm font-mono">
            <span className="text-cyan-400">MEDIA:</span>
            <span className="text-foreground">
              {channel.currentPosition.currentMediaIndex + 1} / {channel.mediaList.length}
            </span>
          </div>
          <div className="flex justify-between text-sm font-mono">
            <span className="text-cyan-400">STATUS:</span>
            <span className="text-cyan-400">{isPlaying ? "[PLAYING]" : "[PAUSED]"}</span>
          </div>
        </div>

        {/* Controls */}
        <div className="flex gap-4 pt-4">
          <button
            onClick={handlePlayPause}
            className="flex-1 bg-cyan-400 text-black hover:bg-cyan-300 font-bold font-mono py-2 px-4 transition-colors"
          >
            {isPlaying ? "PAUSE" : "PLAY"}
          </button>
        </div>
      </div>
    </div>
  );
}
