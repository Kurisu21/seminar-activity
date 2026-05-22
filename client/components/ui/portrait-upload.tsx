"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "./button";
import { Input } from "./input";
import { Camera, Upload } from "lucide-react";

interface PortraitUploadProps {
  disabled?: boolean;
  onSelect: (file: File) => void;
}

export default function PortraitUpload({ disabled, onSelect }: PortraitUploadProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [hasCamera, setHasCamera] = useState(false);
  const [showCamera, setShowCamera] = useState(false);

  useEffect(() => {
    if (!navigator.mediaDevices?.enumerateDevices) {
      return;
    }

    navigator.mediaDevices
      .enumerateDevices()
      .then((devices) => {
        setHasCamera(devices.some((device) => device.kind === "videoinput"));
      })
      .catch(() => {
        setHasCamera(false);
      });
  }, []);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setShowCamera(false);
  }, []);

  const openCamera = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setShowCamera(true);
    } catch {
      setHasCamera(false);
      setShowCamera(false);
    }
  }, []);

  const capturePhoto = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) {
      return;
    }

    const video = videoRef.current;
    if (!video.videoWidth || !video.videoHeight) {
      return;
    }

    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) {
      return;
    }

    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          return;
        }
        stopCamera();
        onSelect(new File([blob], "profile_image.jpg", { type: "image/jpeg" }));
      },
      "image/jpeg",
      0.92
    );
  }, [onSelect, stopCamera]);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    stopCamera();
    onSelect(file);
    event.target.value = "";
  };

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  if (showCamera) {
    return (
      <div className="flex w-full flex-col items-center gap-3">
        <div className="relative aspect-video w-full overflow-hidden rounded-lg border bg-muted">
          <video ref={videoRef} autoPlay playsInline muted className="h-full w-full object-cover" />
          <canvas ref={canvasRef} className="hidden" />
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <Button type="button" onClick={capturePhoto} variant="secondary" disabled={disabled}>
            <Camera className="mr-2 h-4 w-4" />
            Capture Photo
          </Button>
          <Button type="button" onClick={stopCamera} variant="outline" disabled={disabled}>
            Cancel
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <label className="flex w-full cursor-pointer flex-col items-center gap-2 rounded-lg border border-dashed p-4 hover:bg-muted/50">
        <Upload className="size-5 text-muted-foreground" />
        <span className="text-sm font-medium">Choose image file</span>
        <Input
          type="file"
          accept="image/png,image/jpeg,image/jpg,image/gif"
          className="hidden"
          disabled={disabled}
          onChange={handleFileUpload}
        />
      </label>
      {hasCamera && (
        <Button type="button" variant="outline" disabled={disabled} onClick={openCamera}>
          <Camera className="mr-2 h-4 w-4" />
          Capture photo
        </Button>
      )}
    </div>
  );
}
