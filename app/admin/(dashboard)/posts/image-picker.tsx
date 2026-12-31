"use client";

import { useEffect, useState } from "react";
import { Modal } from "../../ui/feedback";
import { imageUrl } from "./upload-image";

type Image = { id: string; name: string };

export default function ImagePicker({
  onPick,
  onClose,
}: {
  onPick: (image: Image) => void;
  onClose: () => void;
}) {
  const [images, setImages] = useState<Image[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/admin/api/images")
      .then((response) => {
        if (!response.ok) throw new Error();
        return response.json();
      })
      .then(setImages)
      .catch(() => setError("Your images can't be loaded right now."));
  }, []);

  return (
    <Modal title="Choose an image" onClose={onClose} wide>
      {error && <p role="alert">{error}</p>}
      {!images && !error && <p>Loading…</p>}
      {images?.length === 0 && <p>You have not uploaded any images yet.</p>}
      <ul className="grid max-h-[60vh] grid-cols-2 gap-3 overflow-y-auto p-1 sm:grid-cols-4">
        {images?.map((image) => (
          <li key={image.id}>
            <button
              type="button"
              onClick={() => onPick(image)}
              className="block w-full cursor-pointer rounded-lg border border-slate-200 p-2 text-left hover:border-sky-600 focus:ring-2 focus:ring-sky-500 focus:outline-none dark:border-slate-700"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl(image.id)}
                alt=""
                loading="lazy"
                className="h-28 w-full rounded bg-slate-100 object-contain dark:bg-slate-800"
              />
              <span className="mt-1 block truncate text-xs">
                {image.name || "Unnamed image"}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
