"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ImageIcon, LoaderCircle, RotateCw, ZoomIn, ZoomOut } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function HomeworkPhotoViewer({
  submissionId,
  kind,
  label,
  studentName,
  inspection = false,
  preview = false,
}: {
  submissionId: string;
  kind: "first" | "final";
  label: string;
  studentName: string;
  inspection?: boolean;
  preview?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [imageStatus, setImageStatus] = useState<"loading" | "loaded" | "unavailable">("loading");
  const pushedHistoryEntry = useRef(false);
  const dialogId = `homework-photo-${submissionId}-${kind}`;
  const source = `/api/homework/photos/${submissionId}/${kind}`;
  const [previewFailed, setPreviewFailed] = useState(false);
  const [previewLoaded, setPreviewLoaded] = useState(false);
  const [ratio, setRatio] = useState(4 / 3);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const sideways = rotation % 180 !== 0;
  const frameRatio = sideways ? 1 / ratio : ratio;

  useEffect(() => {
    const closeFromBrowserBack = () => {
      if (!pushedHistoryEntry.current) return;
      pushedHistoryEntry.current = false;
      setOpen(false);
    };
    window.addEventListener("popstate", closeFromBrowserBack);
    return () => window.removeEventListener("popstate", closeFromBrowserBack);
  }, []);

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) {
      setImageStatus("loading");
      setZoom(1);
      setRotation(0);
      if (!pushedHistoryEntry.current) {
        window.history.pushState(
          { ...window.history.state, homeworkPhotoDialog: dialogId },
          "",
          `${window.location.pathname}${window.location.search}#${dialogId}`,
        );
        pushedHistoryEntry.current = true;
      }
      setOpen(true);
      return;
    }

    if (pushedHistoryEntry.current) {
      window.history.back();
    } else {
      setOpen(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {preview ? (
          <button type="button" className="tv7-photo-thumb">
            <span className="tv7-photo-preview-box">
              {previewFailed ? <ImageIcon aria-hidden="true" /> : (
                <>
                  {!previewLoaded && <LoaderCircle className="animate-spin" aria-hidden="true" />}
                  <Image src={source} width={1400} height={1000} unoptimized alt="" onLoad={() => setPreviewLoaded(true)} onError={() => setPreviewFailed(true)} />
                </>
              )}
            </span>
            <span>{previewFailed ? `Open ${label.toLowerCase()} to retry` : `Inspect ${label.toLowerCase()}`}</span>
          </button>
        ) : <Button type="button" size="sm" variant="outline"><ImageIcon aria-hidden="true" />{label}</Button>}
      </DialogTrigger>
      <DialogContent className={inspection ? "tv7 max-w-5xl p-3 sm:p-5" : "max-w-5xl p-3 sm:p-5"}>
        <DialogHeader className="pr-8">
          <DialogTitle>{studentName} · {label}</DialogTitle>
          <DialogDescription>
            Close this viewer or press your device Back button to return to the same homework record.
          </DialogDescription>
        </DialogHeader>
        {inspection && <div className="tv7-photo-controls">
          <Button type="button" variant="outline" size="icon" aria-label="Zoom out" disabled={zoom <= 1 || imageStatus !== "loaded"} onClick={() => setZoom((amount) => amount - .5)}><ZoomOut aria-hidden="true" /></Button>
          <Button type="button" variant="outline" size="icon" aria-label="Zoom in" disabled={zoom >= 3 || imageStatus !== "loaded"} onClick={() => setZoom((amount) => amount + .5)}><ZoomIn aria-hidden="true" /></Button>
          <Button type="button" variant="outline" size="icon" aria-label="Rotate clockwise" disabled={imageStatus !== "loaded"} onClick={() => setRotation((angle) => (angle + 90) % 360)}><RotateCw aria-hidden="true" /></Button>
          <span role="status">{Math.round(zoom * 100)}%{rotation ? ` · ${rotation}°` : ""}</span>
        </div>}
        <div className={inspection ? "relative max-h-[60dvh] min-h-48 overflow-auto rounded-lg bg-black/90" : "relative flex min-h-64 items-center justify-center overflow-hidden rounded-lg bg-black/90"}
          role={inspection ? "region" : undefined} aria-label={inspection ? "Photo canvas" : undefined} tabIndex={inspection ? 0 : undefined}>
          {imageStatus === "loading" && (
            <div className="absolute inset-0 z-10 flex items-center justify-center text-white" role="status">
              <LoaderCircle className="mr-2 h-5 w-5 animate-spin" aria-hidden="true" />
              Loading photo…
            </div>
          )}
          {imageStatus === "unavailable" ? <p role="status" className="p-4 text-center text-white">
            Could not open this photo. Check your connection and reopen the viewer to retry.
          </p> : <div className={inspection ? "relative mx-auto" : "contents"}
            style={inspection ? { width: `${zoom * 100}%`, aspectRatio: frameRatio } : undefined}>
            <Image
            src={source}
            alt={`${studentName} ${label.toLowerCase()}`}
            width={1600}
            height={1200}
            unoptimized
            className={inspection ? "absolute left-1/2 top-1/2 max-w-none object-contain" : "max-h-[75dvh] h-auto w-auto max-w-full object-contain"}
            style={inspection ? {
              width: sideways ? `${100 / frameRatio}%` : "100%",
              height: sideways ? `${frameRatio * 100}%` : "100%",
              transform: `translate(-50%, -50%) rotate(${rotation}deg)`,
            } : undefined}
            onLoad={(event) => {
              const { naturalWidth, naturalHeight } = event.currentTarget;
              if (inspection && naturalWidth && naturalHeight) setRatio(naturalWidth / naturalHeight);
              setImageStatus("loaded");
            }}
            onError={() => setImageStatus("unavailable")}
          /></div>}
        </div>
      </DialogContent>
    </Dialog>
  );
}
