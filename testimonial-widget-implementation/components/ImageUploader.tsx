// components/ImageUploader.tsx
// Image upload component with drag-and-drop and preview

'use client';

import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import Image from 'next/image';
import { X, Upload, Image as ImageIcon } from 'lucide-react';

interface ImageUploaderProps {
  onUploadComplete: (url: string, thumbnailUrl?: string) => void;
  onError?: (error: string) => void;
  projectId?: string;
  apiKey?: string;
  maxSize?: number;
  className?: string;
}

export default function ImageUploader({
  onUploadComplete,
  onError,
  projectId,
  apiKey,
  maxSize = 10 * 1024 * 1024, // 10MB default
  className = '',
}: ImageUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      const file = acceptedFiles[0];
      if (!file) return;

      // Validate file size
      if (file.size > maxSize) {
        onError?.(`File size exceeds ${maxSize / 1024 / 1024}MB limit`);
        return;
      }

      // Create preview
      const reader = new FileReader();
      reader.onload = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(file);

      // Upload file
      setUploading(true);
      setProgress(0);

      try {
        const formData = new FormData();
        formData.append('file', file);
        
        if (projectId) {
          formData.append('projectId', projectId);
        }
        
        if (apiKey) {
          formData.append('apiKey', apiKey);
        }

        // Simulate progress (since we can't track actual upload progress easily)
        const progressInterval = setInterval(() => {
          setProgress((prev) => Math.min(prev + 10, 90));
        }, 200);

        const endpoint = apiKey ? '/api/upload/image' : '/api/upload/image';
        const method = apiKey ? 'PUT' : 'POST';

        const response = await fetch(endpoint, {
          method,
          body: formData,
        });

        clearInterval(progressInterval);
        setProgress(100);

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.error || 'Upload failed');
        }

        const data = await response.json();
        
        if (data.success) {
          onUploadComplete(data.url || data.data.url, data.thumbnailUrl || data.data.thumbnailUrl);
        } else {
          throw new Error('Upload failed');
        }
      } catch (error) {
        console.error('Upload error:', error);
        onError?.(error instanceof Error ? error.message : 'Upload failed');
        setPreview(null);
      } finally {
        setUploading(false);
        setProgress(0);
      }
    },
    [onUploadComplete, onError, projectId, apiKey, maxSize]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg', '.webp', '.gif'],
    },
    maxFiles: 1,
    disabled: uploading,
  });

  const removePreview = () => {
    setPreview(null);
  };

  return (
    <div className={className}>
      {preview ? (
        <div className="relative">
          <div className="relative w-full h-64 rounded-lg overflow-hidden bg-gray-100">
            <Image
              src={preview}
              alt="Preview"
              fill
              className="object-cover"
            />
          </div>
          {!uploading && (
            <button
              onClick={removePreview}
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
              </div>
            </div>
          )}
        </div>
      ) : (
        <div
          {...getRootProps()}
          className={`
            border-2 border-dashed rounded-lg p-8 text-center cursor-pointer
            transition-colors duration-200
            ${
              isDragActive
                ? 'border-blue-500 bg-blue-50'
                : 'border-gray-300 hover:border-gray-400 bg-gray-50'
            }
            ${uploading ? 'opacity-50 cursor-not-allowed' : ''}
          `}
        >
          <input {...getInputProps()} />
          <ImageIcon className="w-12 h-12 mx-auto mb-4 text-gray-400" />
          {isDragActive ? (
            <p className="text-gray-600">Drop the image here...</p>
          ) : (
            <>
              <p className="text-gray-600 mb-2">
                Drag & drop an image here, or click to select
              </p>
              <p className="text-sm text-gray-500">
                PNG, JPG, WEBP up to {maxSize / 1024 / 1024}MB
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
