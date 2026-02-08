import { useState, useRef } from "react";
import { trpc } from "@/lib/trpc";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

interface MediaUploadProps {
  onSuccess?: () => void;
}

export default function MediaUpload({ onSuccess }: MediaUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const getPresignedUrlMutation = trpc.media.getPresignedUrl.useMutation();
  const createFromUrlMutation = trpc.media.createFromUrl.useMutation();
  const createChannelMutation = trpc.channels.create.useMutation();
  const { refetch: refetchMedia } = trpc.media.list.useQuery();

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      setSelectedFile(files[0]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.currentTarget.files;
    if (files && files.length > 0) {
      setSelectedFile(files[0]);
    }
  };

  const extractMediaDuration = (file: File): Promise<number> => {
    return new Promise((resolve) => {
      try {
        const fileType = file.type.startsWith("video/") ? "video" : "audio";
        const mediaElement = document.createElement(fileType) as HTMLMediaElement;
        mediaElement.src = URL.createObjectURL(file);

        const cleanup = () => {
          URL.revokeObjectURL(mediaElement.src);
        };

        mediaElement.onloadedmetadata = () => {
          const durationMs = Math.round(mediaElement.duration * 1000);
          cleanup();
          resolve(durationMs);
        };

        // Timeout after 10 seconds
        setTimeout(() => {
          cleanup();
          resolve(60000); // Default 1 minute
        }, 10000);
      } catch (err) {
        console.warn("Could not extract duration:", err);
        resolve(60000); // Default 1 minute
      }
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedFile || !title) {
      toast.error("Please select a file and enter a title");
      return;
    }

    setIsUploading(true);

    try {
      const fileType = selectedFile.type.startsWith("video/") ? "video" : "audio";

      // Step 1: Get presigned URL from backend
      const presignedResult = await getPresignedUrlMutation.mutateAsync({
        fileName: selectedFile.name,
        mimeType: selectedFile.type,
      });

      if (!presignedResult.success) {
        throw new Error("Failed to get presigned URL");
      }

      // Step 2: Upload file directly to S3 using presigned URL
      const uploadResponse = await fetch(presignedResult.url, {
        method: "PUT",
        headers: {
          "Content-Type": selectedFile.type,
        },
        body: selectedFile,
      });

      if (!uploadResponse.ok) {
        throw new Error(`S3 upload failed: ${uploadResponse.statusText}`);
      }

      // Step 3: Extract media duration
      const durationMs = await extractMediaDuration(selectedFile);

      // Step 4: Create media record in database
      const createResult = await createFromUrlMutation.mutateAsync({
        title,
        description,
        fileType,
        mimeType: selectedFile.type,
        durationMs,
        fileKey: presignedResult.key,
        fileUrl: presignedResult.url.split("?")[0], // Remove query params from URL
        fileSizeBytes: selectedFile.size,
      });

      if (!createResult.success) {
        throw new Error("Failed to create media record");
      }

      // Step 5: Refetch media list to get the new media ID
      const { data: mediaList } = await refetchMedia();
      const uploadedMedia = mediaList?.[mediaList.length - 1];

      if (uploadedMedia) {
        // Step 6: Create a channel for this media
        await createChannelMutation.mutateAsync({
          name: title,
          description,
          channelType: "individual",
          mediaIds: [uploadedMedia.id],
        });
      }

      toast.success("Media uploaded and channel created!");
      setSelectedFile(null);
      setTitle("");
      setDescription("");

      if (onSuccess) {
        onSuccess();
      }
    } catch (error) {
      console.error("Upload error:", error);
      toast.error(error instanceof Error ? error.message : "Failed to upload media");
    } finally {
      setIsUploading(false);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* File Drop Zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
          isDragging
            ? "border-cyan-400 bg-cyan-400/10"
            : "border-cyan-400/50 hover:border-cyan-400"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          onChange={handleFileSelect}
          className="hidden"
          accept="video/*,audio/*"
        />

        {selectedFile ? (
          <div className="space-y-2">
            <p className="text-cyan-400 font-mono font-bold">[FILE SELECTED]</p>
            <p className="text-white font-mono">{selectedFile.name}</p>
            <p className="text-muted-foreground font-mono text-sm">
              {formatFileSize(selectedFile.size)}
            </p>
          </div>
        ) : (
          <div
            onClick={() => fileInputRef.current?.click()}
            className="space-y-2"
          >
            <p className="text-cyan-400 font-mono font-bold">
              [DRAG & DROP OR CLICK TO SELECT]
            </p>
            <p className="text-muted-foreground font-mono text-sm">
              Video or audio files
            </p>
          </div>
        )}
      </div>

      {/* Channel Title */}
      <div>
        <label className="block text-cyan-400 font-mono font-bold mb-2">
          CHANNEL TITLE
        </label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Enter channel name"
          className="w-full bg-card border border-cyan-400/50 rounded px-4 py-2 text-white font-mono focus:outline-none focus:border-cyan-400"
        />
      </div>

      {/* Description */}
      <div>
        <label className="block text-cyan-400 font-mono font-bold mb-2">
          DESCRIPTION (OPTIONAL)
        </label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Enter channel description"
          rows={3}
          className="w-full bg-card border border-cyan-400/50 rounded px-4 py-2 text-white font-mono focus:outline-none focus:border-cyan-400"
        />
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={isUploading || !selectedFile}
        className="w-full bg-cyan-400 text-black font-bold font-mono py-3 rounded hover:bg-cyan-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        {isUploading ? (
          <>
            <Loader2 className="animate-spin" size={20} />
            UPLOADING...
          </>
        ) : (
          "UPLOAD & CREATE CHANNEL"
        )}
      </button>
    </form>
  );
}
