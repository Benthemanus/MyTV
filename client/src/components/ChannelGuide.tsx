import { useEffect, useState } from "react";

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

interface Channel {
  id: number;
  name: string;
  description?: string | null;
  currentPosition: {
    currentMediaIndex: number;
    positionInMediaMs: number;
    totalDurationMs: number;
  };
  mediaCount: number;
}

interface ChannelGuideProps {
  channels: Channel[];
  selectedChannelId: number | null;
  onSelectChannel: (channelId: number) => void;
}

export default function ChannelGuide({
  channels,
  selectedChannelId,
  onSelectChannel,
}: ChannelGuideProps) {
  const [positions, setPositions] = useState<Record<number, typeof channels[0]["currentPosition"]>>({});

  // Update positions in real-time
  useEffect(() => {
    const interval = setInterval(() => {
      setPositions((prev) => {
        const updated = { ...prev };
        channels.forEach((channel) => {
          const current = prev[channel.id] || channel.currentPosition;
          const elapsed = current.positionInMediaMs + 1000; // Add 1 second
          
          if (elapsed >= current.totalDurationMs) {
            // Loop back to start
            updated[channel.id] = {
              ...current,
              currentMediaIndex: 0,
              positionInMediaMs: 0,
            };
          } else {
            updated[channel.id] = {
              ...current,
              positionInMediaMs: elapsed,
            };
          }
        });
        return updated;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [channels]);

  return (
    <div className="space-y-0">
      {channels.map((channel) => {
        const position = positions[channel.id] || channel.currentPosition;
        const progressPercent = (position.positionInMediaMs / position.totalDurationMs) * 100;

        return (
          <div
            key={channel.id}
            onClick={() => onSelectChannel(channel.id)}
            className={`channel-item ${
              selectedChannelId === channel.id ? "bg-cyan-400/10" : ""
            }`}
          >
            <div className="flex items-start justify-between mb-2">
              <div className="flex-1">
                <h3 className="font-bold text-foreground font-mono text-sm">
                  {channel.name}
                </h3>
                {channel.description && (
                  <p className="text-xs text-muted-foreground font-mono mt-1">
                    {channel.description}
                  </p>
                )}
              </div>
              <span className="text-xs text-cyan-400 font-mono ml-2 whitespace-nowrap">
                {formatTime(position.positionInMediaMs)}
              </span>
            </div>
            <div className="channel-progress">
              <div
                className="channel-progress-bar transition-all duration-1000"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <div className="text-xs text-muted-foreground font-mono mt-2">
              Media {position.currentMediaIndex + 1} / {channel.mediaCount}
            </div>
          </div>
        );
      })}
    </div>
  );
}
