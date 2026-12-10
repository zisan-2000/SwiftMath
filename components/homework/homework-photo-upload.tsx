"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Camera, Check, ImageIcon, LoaderCircle, UploadCloud, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  HomeworkUploadError,
  MAX_HOMEWORK_PHOTO_BYTES,
  type HomeworkUploadTicket,
} from "@/lib/homework-upload";
import {
  homeworkUploadRequest,
  confirmHomeworkUpload,
  inspectHomeworkPhoto,
  prepareHomeworkPhoto,
  uploadLocalPhoto,
} from "@/lib/homework-upload-client";

const photoTypes = "image/jpeg,image/png,image/webp,image/heic,image/heif";
const noSubscription = () => () => {};
const noCamera = () => false;
const checkedNavigationClicks = new WeakSet<MouseEvent>();

function supportsCameraCapture() {
  return /Android|iPhone|iPad|iPod/.test(navigator.userAgent) &&
    "capture" in document.createElement("input");
}

function forgetUploadRecovery(key: string) {
  try {
    sessionStorage.removeItem(key);
  } catch {
    // Retry still works in memory when browser storage is unavailable.
  }
}

export function HomeworkPhotoUpload({
  kind,
  expectationId,
  submissionId,
  studentId,
  showTimer,
}: {
  kind: "FIRST" | "FINAL";
  expectationId?: string;
  submissionId?: string;
  studentId: string;
  showTimer: boolean;
}) {
  const { refresh } = useRouter();
  const [selection, setSelection] = useState<{ file: File; url: string } | null>(null),
    [page, setPage] = useState(""),
    [reduce, setReduce] = useState(false),
    [ticket, setTicket] = useState<HomeworkUploadTicket | null>(null);
  const [busy, setBusy] = useState(false),
    [stage, setStage] = useState(""),
    [progress, setProgress] = useState<number | null>(null),
    [error, setError] = useState(""),
    [authError, setAuthError] = useState(false),
    [done, setDone] = useState(false),
    [note, setNote] = useState("");
  const [previewFailed, setPreviewFailed] = useState(false);
  const [checkingPhoto, setCheckingPhoto] = useState(false);
  const [recovery, setRecovery] = useState<"checking" | "retry" | null>(null);
  const capture = useSyncExternalStore(noSubscription, supportsCameraCapture, noCamera);
  const abort = useRef<AbortController | null>(null),
    cameraInput = useRef<HTMLInputElement | null>(null),
    galleryInput = useRef<HTMLInputElement | null>(null),
    selectionRequest = useRef<AbortController | null>(null),
    recoveryRequest = useRef<AbortController | null>(null),
    retryRecovery = useRef<(() => void) | null>(null),
    knownTicketId = useRef<string | null>(null),
    confirmationButton = useRef<HTMLButtonElement | null>(null),
    active = useRef(false),
    requestId = useRef("");
  const recoveryKey = `homework-upload:v1:${studentId}:${kind}:${expectationId ?? submissionId}`;
  const inputId = `photo-${kind}-${expectationId ?? submissionId}`;
  const previewUrl = selection?.url;
  const savedMessage = kind === "FINAL" ? "Homework submitted for teacher review."
    : showTimer ? "First photo saved. Timer started." : "First photo saved. You can take your final photo.";
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  useEffect(() => {
    if (!selection || done) return;

    const warnBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    const warnBeforeLink = (event: MouseEvent) => {
      if (event.defaultPrevented || checkedNavigationClicks.has(event) || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!link || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;
      const destination = new URL(link.href);
      if (destination.origin !== window.location.origin ||
        (destination.pathname === window.location.pathname && destination.search === window.location.search)) return;
      checkedNavigationClicks.add(event);
      if (!window.confirm("Leave this page? The selected photo may need to be chosen again.")) {
        event.preventDefault();
      }
    };

    window.addEventListener("beforeunload", warnBeforeUnload);
    document.addEventListener("click", warnBeforeLink, true);
    return () => {
      window.removeEventListener("beforeunload", warnBeforeUnload);
      document.removeEventListener("click", warnBeforeLink, true);
    };
  }, [selection, done]);

  async function selectPhoto(event: React.ChangeEvent<HTMLInputElement>) {
    const photo = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!photo) return;
    selectionRequest.current?.abort();
    const request = new AbortController();
    selectionRequest.current = request;
    setError("");
    setAuthError(false);
    setCheckingPhoto(true);
    try {
      const type = await inspectHomeworkPhoto(photo);
      if (type === "image/heic" && photo.size > MAX_HOMEWORK_PHOTO_BYTES) {
        throw new HomeworkUploadError("IMAGE_SIZE", "Choose a HEIC photo up to 8 MiB, or retake it as JPG.");
      }
      if (request.signal.aborted) return;
      if (!ticket) {
        requestId.current = "";
        setNote("");
      }
      setPreviewFailed(false);
      setSelection({
        file: photo,
        url: typeof URL.createObjectURL === "function" && photo.size <= MAX_HOMEWORK_PHOTO_BYTES
          ? URL.createObjectURL(new Blob([photo], { type }))
          : "",
      });
      requestAnimationFrame(() => confirmationButton.current?.focus());
    } catch (cause) {
      if (!request.signal.aborted) {
        setError(cause instanceof HomeworkUploadError ? cause.message : "This photo could not be read. Choose another photo.");
      }
    } finally {
      if (!request.signal.aborted) setCheckingPhoto(false);
    }
  }
  function remember(value: HomeworkUploadTicket) {
    knownTicketId.current = value.id;
    try {
      sessionStorage.setItem(
        recoveryKey,
        JSON.stringify({ v: 1, id: value.id, reduce }),
      );
    } catch {
      /* Private browsing can disable storage; in-memory retry still works. */
    }
  }
  useEffect(() => {
    let cancelled = false;
    function checkRecovery() {
      if (cancelled || active.current || recoveryRequest.current) return;
      let id: string | null = null;
      let reducePhoto = false;
      try {
        const saved = sessionStorage.getItem(recoveryKey);
        if (saved?.startsWith("{")) {
          const record = JSON.parse(saved);
          if (record.v === 1 && typeof record.id === "string") {
            id = record.id;
            reducePhoto = record.reduce === true;
          }
        } else id = saved;
      } catch {}
      if (!id || !/^[a-f0-9-]{36}$/i.test(id)) return;
      const known = knownTicketId.current === id;
      if (!navigator.onLine) {
        if (!known) setRecovery("retry");
        return;
      }

      const controller = new AbortController();
      recoveryRequest.current = controller;
      if (!known) setRecovery("checking");
      const timeout = window.setTimeout(() => {
        recoveryRequest.current = null;
        controller.abort();
        if (!known) setRecovery("retry");
      }, 12_000);
      controller.signal.addEventListener("abort", () => window.clearTimeout(timeout), { once: true });
      void homeworkUploadRequest<HomeworkUploadTicket>(
        `/api/student/homework/uploads/${id}`, undefined, controller.signal,
      ).then((ticketStatus) => {
        if (controller.signal.aborted) return;
        if (ticketStatus.id !== id || ticketStatus.kind !== kind) {
          forgetUploadRecovery(recoveryKey);
          return;
        }
        if (ticketStatus.completedSubmissionId) {
          forgetUploadRecovery(recoveryKey);
          setSelection(null);
          setError("");
          setAuthError(false);
          setNote("");
          setStage(savedMessage);
          setDone(true);
          refresh();
        } else if (knownTicketId.current !== id) {
          knownTicketId.current = id;
          setTicket(ticketStatus);
          setReduce(reducePhoto);
          if (ticketStatus.pageNumber) setPage(ticketStatus.pageNumber);
          setError("");
          setAuthError(false);
          setNote("A previous upload can be recovered. Select Retry or recover upload before choosing another photo.");
        }
      }).catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        if (cause instanceof HomeworkUploadError && cause.status === 404) {
          forgetUploadRecovery(recoveryKey);
          knownTicketId.current = null;
          setTicket(null);
          setNote("The earlier upload is unavailable. Choose your photo again.");
          return;
        }
        if (cause instanceof HomeworkUploadError && cause.status === 401) {
          setAuthError(true);
          setError(cause.message);
        }
        if (!known) setRecovery("retry");
      }).finally(() => {
        window.clearTimeout(timeout);
        if (recoveryRequest.current === controller) {
          recoveryRequest.current = null;
          setRecovery((state) => state === "checking" ? null : state);
        }
      });
    }

    function checkWhenVisible() {
      if (document.visibilityState === "visible") checkRecovery();
    }
    retryRecovery.current = checkRecovery;
    void Promise.resolve().then(checkRecovery);
    window.addEventListener("online", checkRecovery);
    window.addEventListener("pageshow", checkRecovery);
    document.addEventListener("visibilitychange", checkWhenVisible);
    return () => {
      cancelled = true;
      window.removeEventListener("online", checkRecovery);
      window.removeEventListener("pageshow", checkRecovery);
      document.removeEventListener("visibilitychange", checkWhenVisible);
      retryRecovery.current = null;
      const check = recoveryRequest.current;
      recoveryRequest.current = null;
      check?.abort();
      selectionRequest.current?.abort();
      abort.current?.abort();
    };
  }, [recoveryKey, kind, refresh, savedMessage]);
  function changePhoto() {
    selectionRequest.current?.abort();
    recoveryRequest.current?.abort();
    recoveryRequest.current = null;
    setCheckingPhoto(false);
    forgetUploadRecovery(recoveryKey);
    knownTicketId.current = null;
    setRecovery(null);
    setTicket(null);
    requestId.current = "";
    setSelection(null);
    setError("");
    setAuthError(false);
    setNote("");
  }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (active.current || checkingPhoto || recovery || done || (!selection && !ticket)) return;
    if (!navigator.onLine) {
      setError("You’re offline. Keep this page open, reconnect, then retry.");
      return;
    }
    // Explicit retry uses the same ticket and takes precedence over a background status lookup.
    recoveryRequest.current?.abort();
    recoveryRequest.current = null;
    active.current = true;
    setBusy(true);
    setError("");
    setAuthError(false);
    setProgress(null);
    const controller = new AbortController();
    abort.current = controller;
    let current = ticket;
    const file = selection?.file;
    try {
      let prepared: Awaited<ReturnType<typeof prepareHomeworkPhoto>> | null =
        null;
      if (!current) {
        if (!file)
          throw new HomeworkUploadError("IMAGE_EMPTY", "Choose a photo first.");
        setStage("Checking photo…");
        prepared = await prepareHomeworkPhoto(file, reduce);
        if (!requestId.current) requestId.current = crypto.randomUUID();
        setNote(
          prepared.file.size < file.size
            ? `Photo reduced from ${(file.size / 1048576).toFixed(2)} to ${(prepared.file.size / 1048576).toFixed(2)} MiB. Compression was requested.`
            : `Original photo preserved · ${(prepared.file.size / 1048576).toFixed(2)} MiB.`,
        );
        setStage("Authorizing upload…");
        current = await homeworkUploadRequest<HomeworkUploadTicket>(
          "/api/student/homework/uploads",
          {
            requestId: requestId.current,
            kind,
            expectationId,
            submissionId,
            pageNumber: page,
            byteSize: prepared.file.size,
            contentType: prepared.file.type,
            sha256: prepared.sha256,
          },
          controller.signal,
        );
        setTicket(current);
        remember(current);
      }
      const finish = () =>
        confirmHomeworkUpload(current!.id, controller.signal);
      setStage("Checking saved upload…");
      try {
        await finish();
      } catch (cause) {
        if (
          !(cause instanceof HomeworkUploadError) ||
          cause.code !== "PHOTO_NOT_READY"
        )
          throw cause;
        if (!prepared) {
          if (!file)
            throw new HomeworkUploadError(
              "SELECT_PHOTO",
              "The photo transfer is incomplete. Select the same photo to retry, or choose ‘Change photo / page’.",
            );
          prepared = await prepareHomeworkPhoto(file, reduce);
        }
        if (prepared.sha256 !== current.sha256)
          throw new HomeworkUploadError(
            "PHOTO_MISMATCH",
            "Select the original photo for this retry, or choose ‘Change photo / page’.",
          );
        setStage("Uploading photo…");
        let recovered = false;
        try {
          if (current.transport === "local")
            await uploadLocalPhoto(
              current.id,
              prepared.file,
              controller.signal,
              setProgress,
            );
          else {
            const { upload } = await import("@vercel/blob/client");
            await upload(current.pathname, prepared.file, {
              access: "private",
              handleUploadUrl: "/api/student/homework/blob",
              clientPayload: JSON.stringify({ uploadId: current.id }),
              contentType: prepared.file.type,
              abortSignal: controller.signal,
              onUploadProgress: ({ percentage }) =>
                setProgress(Math.round(percentage)),
            });
          }
        } catch (transferError) {
          // Lost upload acknowledgement / existing object: finalize the already stored object first.
          if (controller.signal.aborted) throw transferError;
          setStage("Checking whether the photo was saved…");
          try {
            await finish();
            recovered = true;
          } catch (recoveryError) {
            if (recoveryError instanceof HomeworkUploadError && recoveryError.code === "PHOTO_NOT_READY") {
              throw transferError;
            }
            throw recoveryError;
          }
        }
        if (!recovered) {
          setStage("Verifying and saving…");
          await finish();
        }
      }
      forgetUploadRecovery(recoveryKey);
      setSelection(null);
      setDone(true);
      setStage(savedMessage);
      refresh();
    } catch (cause) {
      console.warn(
        JSON.stringify({
          event: "homework-upload",
          stage: "client",
          code:
            cause instanceof HomeworkUploadError
              ? cause.code
              : "NETWORK_OR_STORAGE",
          status: cause instanceof HomeworkUploadError ? cause.status : 0,
          cancelled: controller.signal.aborted,
        }),
      );
      if (cause instanceof HomeworkUploadError) {
        setError(cause.message);
        setAuthError(cause.status === 401);
        if (["UPLOAD_EXPIRED", "INTENT_CONFLICT"].includes(cause.code)) {
          forgetUploadRecovery(recoveryKey);
          knownTicketId.current = null;
          setTicket(null);
          requestId.current = "";
        }
      } else
        setError(
          controller.signal.aborted
            ? "Upload paused. Retry to recover it; a saved submission will not be duplicated."
            : "Connection or storage interrupted. Check your connection and retry to recover the upload.",
        );
      if (current)
        void fetch("/api/student/homework/uploads/diagnostics", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            uploadId: current.id,
            status: cause instanceof HomeworkUploadError ? cause.status : 0,
          }),
          keepalive: true,
        }).catch(() => {});
    } finally {
      active.current = false;
      setBusy(false);
      abort.current = null;
    }
  }
  const photoStep = kind === "FIRST" ? "first photo" : "final photo";
  const needsReduction = Boolean(selection && selection.file.size > MAX_HOMEWORK_PHOTO_BYTES);
  const canConfirm = Boolean(ticket || (selection && (!needsReduction || reduce) && (kind === "FINAL" || page.trim())));
  const picking = !selection && !ticket;

  return (
    <form
      onSubmit={submit}
      className="hw-photo-form"
      data-homework-upload-pending={!done && (selection || checkingPhoto || busy || ticket || recovery) ? "" : undefined}
    >
      {kind === "FIRST" && (
        <div className="hw-photo-page">
          <Label htmlFor={`${inputId}-page`}>Workbook page</Label>
          <Input
            id={`${inputId}-page`}
            list="homework-page-suggestions"
            maxLength={80}
            value={page}
            onChange={(event) => {
              setPage(event.target.value);
              requestId.current = "";
            }}
            placeholder="Type or select a page"
            autoComplete="off"
            required
            disabled={busy || !!ticket || !!recovery || done}
          />
        </div>
      )}
      {!done && recovery === "checking" && <p className="hw-help" role="status">Checking the previous upload…</p>}
      {!done && recovery === "retry" && <div className="hw-recovery">
        <p role="status">The previous upload status is unavailable. Reconnect to check whether it was saved.</p>
        <Button type="button" variant="outline" onClick={() => retryRecovery.current?.()}>
          Check saved upload
        </Button>
      </div>}
      {!done && !recovery && (
        <>
          <input ref={galleryInput} type="file" accept={photoTypes} aria-label="Photo from device"
            hidden onChange={selectPhoto} disabled={busy || checkingPhoto} />
          {capture && <input ref={cameraInput} type="file" accept={photoTypes} capture="environment"
            aria-label="Rear camera photo" hidden onChange={selectPhoto} disabled={busy || checkingPhoto} />}
          {selection && (
            <figure className="hw-photo-preview">
              {previewUrl && !previewFailed ? (
                // eslint-disable-next-line @next/next/no-img-element -- The local Blob URL never leaves the browser.
                <img src={previewUrl} alt={kind === "FIRST" ? "Selected first photo" : "Selected final photo"} decoding="async" onError={() => setPreviewFailed(true)} />
              ) : <p className="hw-help">Preview unavailable for this file. Check the original photo before uploading.</p>}
              <figcaption>
                <span><strong>{selection.file.name}</strong><small>{selection.file.size >= 1048576
                  ? `${(selection.file.size / 1048576).toFixed(2)} MiB`
                  : `${Math.max(1, Math.round(selection.file.size / 1024))} KiB`}</small></span>
                {!ticket && <Button type="button" variant="ghost" disabled={busy} onClick={changePhoto}>
                  <X aria-hidden="true" /> Remove photo
                </Button>}
              </figcaption>
              <p className="hw-help">Keep this page open until saved. If you leave, you may need to choose the same photo again.</p>
            </figure>
          )}
          {checkingPhoto && <p className="hw-help" role="status">Checking selected photo…</p>}
          {kind === "FIRST" && selection && !page.trim() && <p className="hw-help">Enter your workbook page before uploading.</p>}
          {needsReduction && !ticket && <p className="hw-late-note">This photo is over 8 MiB. Enable Reduce photo size or choose a smaller photo.</p>}
          <div className="hw-photo-actions">
            {!picking && <Button ref={confirmationButton} type="submit" className="hw-primary-action" disabled={busy || checkingPhoto || !canConfirm}>
              {busy ? (
                <LoaderCircle className="animate-spin" aria-hidden="true" />
              ) : (
                <UploadCloud aria-hidden="true" />
              )}
              {busy
                ? stage
                : ticket
                  ? "Retry or recover upload"
                  : kind === "FIRST"
                    ? "Upload first photo & start"
                    : "Submit final photo"}
            </Button>}
            {busy ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => abort.current?.abort()}
              >
                Pause upload
              </Button>
            ) : ticket ? (
              <>
                {!selection && <Button type="button" variant="outline" onClick={() => galleryInput.current?.click()} disabled={checkingPhoto}>
                  Choose the same photo
                </Button>}
                <Button type="button" variant="outline" onClick={changePhoto}>
                  Change photo / page
                </Button>
              </>
            ) : (
              <>
                {capture && <Button type="button" variant={picking ? "default" : "outline"}
                  className={picking ? "hw-primary-action" : undefined}
                  disabled={checkingPhoto} onClick={() => cameraInput.current?.click()}>
                  <Camera aria-hidden="true" />{selection ? "Retake photo" : `Take ${photoStep}`}
                </Button>}
                <Button type="button" variant={picking && !capture ? "default" : "outline"}
                  className={picking && !capture ? "hw-primary-action" : undefined}
                  disabled={checkingPhoto} onClick={() => galleryInput.current?.click()}>
                  <ImageIcon aria-hidden="true" />{selection ? "Replace photo" : "Choose from gallery"}
                </Button>
              </>
            )}
          </div>
          {!ticket && !busy && <p className="hw-help">{kind === "FIRST" && showTimer
            ? "The timer starts when your first photo is saved."
            : "Keep the whole page and all handwriting in view."}</p>}
          <details className="hw-photo-options" open={needsReduction || undefined}>
            <summary>Photo requirements</summary>
            <p className="hw-help">JPG, PNG, WebP or HEIC/HEIF · up to 8 MiB per upload.</p>
            <label>
              <input type="checkbox" checked={reduce} disabled={busy || !!ticket}
                onChange={(event) => setReduce(event.target.checked)} />
              Reduce photo size
            </label>
            <p className="hw-help">Optional for JPG, PNG and WebP. Check that small writing stays readable.</p>
          </details>
        </>
      )}
      <div>
        {busy && (
          <div className="hw-transfer">
            <p role="status">
              {stage}
            </p>
            {stage === "Uploading photo…" && (
              <>
                {progress !== null && <span aria-hidden="true">{progress}%</span>}
                <progress value={progress ?? undefined} max={100} aria-label="Photo upload progress" />
              </>
            )}
            <p className="text-xs text-muted-foreground">
              Keep this page open. Upload is complete only after “saved” is
              confirmed.
            </p>
          </div>
        )}
        {done && (
          <p role="status" className="hw-upload-success">
            <Check aria-hidden="true" /> {stage}
          </p>
        )}
        {note && <p className="mt-2 text-xs text-muted-foreground">{note}</p>}
      </div>
      {error && (
        <div
          role="alert"
          className="space-y-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm"
        >
          <p>{error}</p>
          {authError && (
            <a
              href="/login?redirect=%2Fstudent%2Fhomework"
              className="underline"
            >
              Sign in again
            </a>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => recovery ? retryRecovery.current?.() : refresh()}
          >
            Refresh homework status
          </Button>
        </div>
      )}
      <noscript>
        Enable JavaScript to upload photos securely without the large-request
        limit.
      </noscript>
    </form>
  );
}
