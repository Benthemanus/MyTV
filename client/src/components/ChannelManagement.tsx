import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";

interface ChannelManagementProps {
  channels: Array<{
    id: number;
    name: string;
    description?: string | null;
    channelType: "individual" | "series" | "playlist";
    mediaCount: number;
  }>;
  onChannelDeleted?: () => void;
}

export default function ChannelManagement({
  channels,
  onChannelDeleted,
}: ChannelManagementProps) {
  const [editingChannelId, setEditingChannelId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");

  const deleteChannelMutation = trpc.channels.delete.useMutation();
  const updateChannelMutation = trpc.channels.update.useMutation();

  const handleEdit = (channel: typeof channels[0]) => {
    setEditingChannelId(channel.id);
    setEditName(channel.name);
    setEditDescription(channel.description || "");
  };

  const handleSaveEdit = async (channelId: number) => {
    try {
      await updateChannelMutation.mutateAsync({
        channelId,
        name: editName,
        description: editDescription,
      });
      toast.success("Channel updated");
      setEditingChannelId(null);
      onChannelDeleted?.();
    } catch (error) {
      toast.error("Failed to update channel");
    }
  };

  const handleDelete = async (channelId: number) => {
    if (!confirm("Are you sure you want to delete this channel?")) return;

    try {
      await deleteChannelMutation.mutateAsync({ channelId });
      toast.success("Channel deleted");
      onChannelDeleted?.();
    } catch (error) {
      toast.error("Failed to delete channel");
    }
  };

  return (
    <div className="space-y-4">
      {channels.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground font-mono">
          <p>NO CHANNELS TO MANAGE</p>
        </div>
      ) : (
        channels.map((channel) => (
          <div
            key={channel.id}
            className="bg-card border border-cyan-400/30 p-4 space-y-3"
          >
            {editingChannelId === channel.id ? (
              <>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full bg-input border border-cyan-400/30 text-foreground font-mono p-2 placeholder-muted-foreground focus:outline-none focus:border-cyan-400"
                />
                <textarea
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  rows={2}
                  className="w-full bg-input border border-cyan-400/30 text-foreground font-mono p-2 placeholder-muted-foreground focus:outline-none focus:border-cyan-400"
                />
                <div className="flex gap-2">
                  <button
                    onClick={() => handleSaveEdit(channel.id)}
                    disabled={updateChannelMutation.isPending}
                    className="flex-1 bg-cyan-400 text-black hover:bg-cyan-300 disabled:bg-cyan-400/50 font-bold font-mono py-2 px-3 transition-colors text-sm"
                  >
                    {updateChannelMutation.isPending ? (
                      <Loader2 className="animate-spin inline mr-2" size={14} />
                    ) : null}
                    SAVE
                  </button>
                  <button
                    onClick={() => setEditingChannelId(null)}
                    className="flex-1 bg-pink-500 text-white hover:bg-pink-400 font-bold font-mono py-2 px-3 transition-colors text-sm"
                  >
                    CANCEL
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-start justify-between">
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
                    {channel.channelType.toUpperCase()}
                  </span>
                </div>
                <div className="text-xs text-muted-foreground font-mono">
                  {channel.mediaCount} media file{channel.mediaCount !== 1 ? "s" : ""}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleEdit(channel)}
                    className="flex-1 bg-cyan-400 text-black hover:bg-cyan-300 font-bold font-mono py-2 px-3 transition-colors text-sm"
                  >
                    EDIT
                  </button>
                  <button
                    onClick={() => handleDelete(channel.id)}
                    disabled={deleteChannelMutation.isPending}
                    className="bg-pink-500 text-white hover:bg-pink-400 disabled:bg-pink-500/50 font-bold font-mono py-2 px-3 transition-colors text-sm"
                  >
                    {deleteChannelMutation.isPending ? (
                      <Loader2 className="animate-spin" size={14} />
                    ) : (
                      <Trash2 size={14} />
                    )}
                  </button>
                </div>
              </>
            )}
          </div>
        ))
      )}
    </div>
  );
}
