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
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadMutation = trpc.media.upload.useMutation();
  const createChannelMutation = trpc.channels.create.useMutation();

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedFile || !title) {
      toast.error("Please select a file and enter a title");
      return;
    }

    try {
      // Read file as buffer
      const arrayBuffer = await selectedFile.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      // Get file duration (basic approach for video/audio)
      const fileType = selectedFile.type.startsWith("video/") ? "video" : "audio";
      
      // For now, we'll estimate duration from file size
      // In production, you'd want to properly parse media metadata
      const durationMs = 60000; // Default 1 minute

      // Upload media
      const uploadResult = await uploadMutation.mutateAsync({
        title,
        description,
        fileType,
        mimeType: selectedFile.type,
        durationMs,
        fileData: buffer,
        fileName: selectedFile.name,
        fileSizeBytes: selectedFile.size,
      });

      if (uploadResult.success) {
        // Create a channel for this media
        await createChannelMutation.mutateAsync({
          name: title,
          description,
          channelType: "individual",
          mediaIds: [], // Will be added after media is created
        });

        toast.success("Media uploaded successfully!");
        setSelectedFile(null);
        setTitle("");
        setDescription("");
        onSuccess?.();
      }
    } catch (error) {
      console.error("Upload error:", error);
      toast.error("Failed to upload media");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* File Upload Area */}
      <div
        className={`upload-area ${isDragging ? "active" : ""}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="video/*,audio/*"
          onChange={handleFileSelect}
          className="hidden"
        />
        {selectedFile ? (
          <div className="text-cyan-400 font-mono">
            <p className="font-bold mb-2">[FILE SELECTED]</p>
            <p className="text-sm text-foreground">{selectedFile.name}</p>
            <p className="text-xs text-muted-foreground mt-1">
              {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
            </p>
          </div>
        ) : (
          <div className="text-muted-foreground font-mono">
            <p className="font-bold mb-2 text-cyan-400">[DRAG & DROP]</p>
            <p className="text-sm">Drop video or audio files here</p>
            <p className="text-xs text-muted-foreground mt-2">or click to browse</p>
          </div>
        )}
      </div>

      {/* Title Input */}
      <div>
        <label className="block text-sm font-mono text-cyan-400 mb-2">
          CHANNEL TITLE
        </label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Enter media title"
          className="w-full bg-input border border-cyan-400/30 text-foreground font-mono p-3 placeholder-muted-foreground focus:outline-none focus:border-cyan-400"
        />
      </div>

      {/* Description Input */}
      <div>
        <label className="block text-sm font-mono text-cyan-400 mb-2">
          DESCRIPTION (OPTIONAL)
        </label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Enter channel description"
          rows={3}
          className="w-full bg-input border border-cyan-400/30 text-foreground font-mono p-3 placeholder-muted-foreground focus:outline-none focus:border-cyan-400"
        />
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={uploadMutation.isPending || createChannelMutation.isPending}
        className="w-full bg-cyan-400 text-black hover:bg-cyan-300 disabled:bg-cyan-400/50 font-bold font-mono py-3 px-4 transition-colors flex items-center justify-center gap-2"
      >
        {uploadMutation.isPending || createChannelMutation.isPending ? (
          <>
            <Loader2 className="animate-spin" size={18} />
            UPLOADING...
          </>
        ) : (
          "UPLOAD & CREATE CHANNEL"
        )}
      </button>
    </form>
  );
}
