// components/VideoUploader.tsx
// Video upload component with recording and file upload options

'use client';

import { useState, useRef, useCallback } from 'react';
import { Video, Upload, X, StopCircle, PlayCircle } from 'lucide-react';

interface VideoUploaderProps {
  onUploadComplete: (url: string, thumbnailUrl?: string) => void;
  onError?: (error: string) => void;
  projectId?: string;
  apiKey?: string;
  maxSize?: number;
  maxDuration?: number;
  allowRecording?: boolean;
  className?: string;
}

export default function VideoUploader({
  onUploadComplete,
  onError,
  projectId,
  apiKey,
  maxSize = 50 * 1024 * 1024, // 50MB default
  maxDuration = 60, // 60 seconds default
  allowRecording = true,
  className = '',
}: VideoUploaderProps) {
  const [mode, setMode] = useState<'select' | 'upload' | 'record' | 'preview'>('select');
  const [uploading, setUploading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [recordingTime, setRecordingTime] = useState(0);
  const [progress, setProgress] = useState(0);

  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Start video recording
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 1280, height: 720 },
        audio: true,
      });

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'video/webm;codecs=vp9',
      });

      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        setVideoUrl(url);
        setMode('preview');

        // Stop all tracks
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start();
      setRecording(true);
      setMode('record');

      // Start timer
      let seconds = 0;
      timerRef.current = setInterval(() => {
        seconds++;
        setRecordingTime(seconds);

        // Auto-stop at max duration
        if (seconds >= maxDuration) {
          stopRecording();
        }
      }, 1000);
    } catch (error) {
      console.error('Error starting recording:', error);
      onError?.('Failed to access camera/microphone');
    }
  };

  // Stop video recording
  const stopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);

      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    }
  };

  // Handle file selection
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file size
    if (file.size > maxSize) {
      onError?.(`File size exceeds ${maxSize / 1024 / 1024}MB limit`);
      return;
    }

    // Create preview
    const url = URL.createObjectURL(file);
    setVideoUrl(url);
    setMode('preview');
  };

  // Upload video
  const uploadVideo = async () => {
    if (!videoUrl) return;

    setUploading(true);
    setProgress(0);

    try {
      // Get video blob
      const response = await fetch(videoUrl);
      const blob = await response.blob();

      // Create form data
      const formData = new FormData();
      const file = new File([blob], 'video.webm', { type: 'video/webm' });
      formData.append('file', file);

      if (projectId) {
        formData.append('projectId', projectId);
      }

      if (apiKey) {
        formData.append('apiKey', apiKey);
      }

      // Simulate progress
      const progressInterval = setInterval(() => {
        setProgress((prev) => Math.min(prev + 5, 90));
      }, 500);

      const endpoint = apiKey ? '/api/upload/video' : '/api/upload/video';
      const method = apiKey ? 'PUT' : 'POST';

      const uploadResponse = await fetch(endpoint, {
        method,
        body: formData,
      });

      clearInterval(progressInterval);
      setProgress(100);

      if (!uploadResponse.ok) {
        const error = await uploadResponse.json();
        throw new Error(error.error || 'Upload failed');
      }

      const data = await uploadResponse.json();

      if (data.success) {
        onUploadComplete(data.url || data.data.url, data.thumbnailUrl || data.data.thumbnailUrl);
      } else {
        throw new Error('Upload failed');
      }
    } catch (error) {
      console.error('Upload error:', error);
      onError?.(error instanceof Error ? error.message : 'Upload failed');
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  // Reset to initial state
  const reset = () => {
    if (videoUrl) {
      URL.revokeObjectURL(videoUrl);
    }
    setVideoUrl(null);
    setMode('select');
    setRecordingTime(0);
    setProgress(0);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className={className}>
      {mode === 'select' && (
        <div className="space-y-4">
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
            <Video className="w-12 h-12 mx-auto mb-4 text-gray-400" />
            <p className="text-gray-600 mb-4">Upload or record a video testimonial</p>
            
            <div className="flex gap-3 justify-center">
              {allowRecording && (
                <button
                  onClick={startRecording}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
                  type="button"
                >
                  <Video className="w-4 h-4" />
                  Record Video
                </button>
              )}
              
              <button
                onClick={() => fileInputRef.current?.click()}
                className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors flex items-center gap-2"
                type="button"
              >
                <Upload className="w-4 h-4" />
                Upload File
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="video/*"
              onChange={handleFileSelect}
              className="hidden"
            />

            <p className="text-sm text-gray-500 mt-4">
              Max {maxSize / 1024 / 1024}MB, {maxDuration}s duration
            </p>
          </div>
        </div>
      )}

      {mode === 'record' && (
        <div className="relative">
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className="w-full h-64 rounded-lg bg-black object-cover"
          />
          
          <div className="absolute top-4 left-4 bg-red-600 text-white px-3 py-1 rounded-full flex items-center gap-2">
            <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
            <span className="font-mono text-sm">{formatTime(recordingTime)}</span>
          </div>

          <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2">
            <button
              onClick={stopRecording}
              className="p-4 bg-red-600 text-white rounded-full hover:bg-red-700 transition-colors"
              type="button"
            >
              <StopCircle className="w-6 h-6" />
            </button>
          </div>
        </div>
      )}

      {mode === 'preview' && videoUrl && (
        <div className="space-y-4">
          <div className="relative">
            <video
              src={videoUrl}
              controls
              className="w-full h-64 rounded-lg bg-black"
            />
            
            {!uploading && (
              <button
                onClick={reset}
                className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
                type="button"
              >
                <X className="w-4 h-4" />
              </button>
            )}

            {uploading && (
              <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center rounded-lg">
                <div className="text-center text-white">
                  <div className="w-16 h-16 border-4 border-white border-t-transparent rounded-full animate-spin mb-2"></div>
                  <p className="text-sm">Uploading... {progress}%</p>
                  <p className="text-xs mt-1">Processing and compressing video</p>
                </div>
              </div>
            )}
          </div>

          {!uploading && (
            <div className="flex gap-3">
              <button
                onClick={uploadVideo}
                className="flex-1 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                type="button"
              >
                Upload Video
              </button>
              <button
                onClick={reset}
                className="px-6 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors"
                type="button"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
