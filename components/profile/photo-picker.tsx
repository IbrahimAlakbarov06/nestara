"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { Area, CropperProps } from "react-easy-crop";
import { Camera, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import { Avatar } from "@/components/shared/smart-image";
import { useServerAction } from "@/components/auth/use-action";
import { removePhoto, uploadPhoto } from "@/lib/actions/photo";
import { useI18n } from "@/lib/i18n";
import { useNestara, useViewer } from "@/lib/store";

// The cropper is only needed once a file is picked: its own chunk, loaded on demand (client only).
// (A class with defaultProps: `dynamic` loses those, so the props it fills in are typed optional.)
type LazyCropperProps = Pick<CropperProps, "image" | "crop" | "zoom" | "aspect" | "onCropChange"> & Partial<CropperProps>;
const Cropper = dynamic<LazyCropperProps>(() => import("react-easy-crop").then((m) => m.default as unknown as React.ComponentType<LazyCropperProps>), {
  ssr: false,
  loading: () => <Loader2 className="absolute inset-0 m-auto size-6 animate-spin text-muted" />,
});

const OUT = 512; // the server re-encodes to 512×512 WebP as well
const MAX_BYTES = 900_000;
type PhotoError = "notImage" | "tooLarge" | "tooSmall";

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

const toBlob = (c: HTMLCanvasElement, type: string, q: number) =>
  new Promise<Blob | null>((r) => c.toBlob(r, type, q));

/** Draw the chosen square onto a 512×512 canvas (EXIF orientation is applied by the browser; the canvas has no metadata). */
async function cropToBlob(src: string, area: Area): Promise<Blob> {
  const img = await loadImage(src);
  const canvas = document.createElement("canvas");
  canvas.width = OUT;
  canvas.height = OUT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, area.x, area.y, area.width, area.height, 0, 0, OUT, OUT);
  // Older Safari can't encode WebP and silently returns PNG: fall back to JPEG then.
  const webp = await toBlob(canvas, "image/webp", 0.9);
  if (webp && webp.type === "image/webp") return webp;
  const jpeg = await toBlob(canvas, "image/jpeg", 0.9);
  if (!jpeg) throw new Error("encode failed");
  return jpeg;
}

/** Profile photo: pick → crop square → upload. Used in onboarding and on /account. */
export function PhotoPicker({ showTitle = true }: { showTitle?: boolean }) {
  const { t } = useI18n();
  const call = useServerAction();
  const viewer = useViewer();
  const setViewerPhoto = useNestara((s) => s.setViewerPhoto);
  const input = useRef<HTMLInputElement>(null);

  const [src, setSrc] = useState<string | null>(null); // object URL of the picked file
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<Area | null>(null);
  const [busy, setBusy] = useState<"upload" | "remove" | null>(null);

  // Free the object URL when the dialog closes or a new file replaces it.
  useEffect(() => () => void (src && URL.revokeObjectURL(src)), [src]);

  const onComplete = useCallback((_: Area, px: Area) => setArea(px), []);

  if (!viewer) return null;
  const photo = viewer.photo;

  const fail = (e: PhotoError) => toast.error(t.photo.errors[e]);

  const pick = async (file: File | undefined) => {
    if (input.current) input.current.value = ""; // picking the same file again still fires
    if (!file) return;
    const url = URL.createObjectURL(file);
    try {
      await loadImage(url); // e.g. HEIC on desktop Chrome, or not an image at all
    } catch {
      URL.revokeObjectURL(url);
      return fail("notImage");
    }
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setArea(null);
    setSrc(url);
  };

  const save = async () => {
    if (!src || !area) return;
    setBusy("upload");
    let blob: Blob;
    try {
      blob = await cropToBlob(src, area);
    } catch {
      setBusy(null);
      return fail("notImage");
    }
    if (blob.size > MAX_BYTES) {
      setBusy(null);
      return fail("tooLarge");
    }
    const previous = photo;
    const preview = URL.createObjectURL(blob);
    setViewerPhoto(preview); // instant in the navbar and here
    setSrc(null);

    const form = new FormData();
    form.append("photo", new File([blob], blob.type === "image/webp" ? "photo.webp" : "photo.jpg", { type: blob.type }));
    const res = await uploadPhoto(form).catch(() => null);
    setBusy(null);
    if (res && !res.ok && res.error === "invalid") {
      setViewerPhoto(previous);
      URL.revokeObjectURL(preview);
      return fail((res.fieldErrors?.photo as PhotoError) ?? "notImage");
    }
    const data = await call(Promise.resolve(res ?? { ok: false as const, error: "error" }));
    if (!data) {
      setViewerPhoto(previous);
      URL.revokeObjectURL(preview);
      return;
    }
    setViewerPhoto(data.photo);
    URL.revokeObjectURL(preview);
    toast.success(t.photo.saved);
  };

  const remove = async () => {
    const previous = photo;
    setBusy("remove");
    setViewerPhoto(null);
    const ok = await call(removePhoto());
    setBusy(null);
    if (!ok) return setViewerPhoto(previous);
    toast.success(t.photo.removed);
  };

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center" data-testid="photo-picker">
      <div className="relative">
        <Avatar id={photo} name={viewer.name} className="size-28 ring-4 ring-white/10" />
        {busy === "upload" && (
          <div className="absolute inset-0 grid place-items-center rounded-full bg-black/40">
            <Loader2 className="size-6 animate-spin text-white" />
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1 text-center sm:text-left">
        {showTitle && <p className="mb-1 font-semibold">{t.photo.title}</p>}
        <p className="text-sm text-muted">{t.photo.hint}</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
          <Button type="button" size="sm" onClick={() => input.current?.click()} disabled={busy !== null}>
            <Camera /> {photo ? t.photo.change : t.photo.upload}
          </Button>
          {photo && (
            <Button type="button" size="sm" variant="ghost" onClick={remove} disabled={busy !== null}>
              {busy === "remove" ? <Loader2 className="animate-spin" /> : <Trash2 />} {t.photo.remove}
            </Button>
          )}
        </div>
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/*"
          hidden // opened by the button above, which is the accessible control
          data-testid="photo-input"
          onChange={(e) => pick(e.target.files?.[0])}
        />
      </div>

      <Dialog open={src !== null} onOpenChange={(open) => !open && setSrc(null)}>
        <DialogContent>
          <DialogTitle>{t.photo.crop}</DialogTitle>
          <DialogDescription>{t.photo.cropHint}</DialogDescription>
          <div className="relative mt-5 aspect-square w-full overflow-hidden rounded-2xl bg-black/40">
            {src && (
              <Cropper
                image={src}
                crop={crop}
                zoom={zoom}
                aspect={1}
                cropShape="round"
                showGrid={false}
                minZoom={1}
                maxZoom={4}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={onComplete}
              />
            )}
          </div>
          <div className="mt-4">
            <Slider aria-label={t.photo.zoom} min={1} max={4} step={0.01} value={[zoom]} onValueChange={([z]) => setZoom(z ?? 1)} />
          </div>
          <div className="mt-5 flex justify-end">
            <Button type="button" onClick={save} disabled={!area || busy !== null}>
              {busy === "upload" ? <Loader2 className="animate-spin" /> : <Camera />} {busy === "upload" ? t.photo.saving : t.photo.save}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
