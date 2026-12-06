"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Play } from "lucide-react";
import { playExerciseAudio } from "@/features/training/exercises/actions";
import { audioPathPattern } from "./rich-media";

export function EmbeddedMedia({ video, audio }: { video?: string; audio?: string }) {
  const [playing, setPlaying] = useState(false);
  const [sound, setSound] = useState("");
  const [error, setError] = useState("");
  const videoId = video && /^[A-Za-z0-9_-]{10,150}$/.test(video) ? video : null;
  const audioPath = audio && audioPathPattern.test(audio) ? audio : null;
  if (!videoId && !audioPath) return null;

  async function play() {
    setError("");
    setPlaying(true);
    if (!audioPath) return;
    try {
      const result = await playExerciseAudio(audioPath);
      if (result.url) setSound(result.url);
      else { setError(result.error ?? "Không thể mở audio."); setPlaying(false); }
    } catch { setError("Không thể mở audio. Hãy thử lại."); setPlaying(false); }
  }

  return (
    <div className="lesson-inline-media">
      {playing && videoId ? (
        <>
          <iframe src={`https://drive.google.com/file/d/${videoId}/preview`} title="Video bài học"
            allow="fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
          <a href={`https://drive.google.com/file/d/${videoId}/view`} target="_blank" rel="noopener noreferrer">Mở bằng Google Drive</a>
        </>
      ) : sound ? (
        <audio controls preload="none" autoPlay src={sound} onError={() => {
          setError("Không phát được audio. Hãy thử mở lại.");
          setSound("");
          setPlaying(false);
        }} />
      ) : (
        <button type="button" onClick={play} disabled={playing}>
          <Play size={16} /> {playing ? "Đang mở audio…" : videoId ? "Phát video" : "Phát audio"}
        </button>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}

// Only pass server-sanitized HTML. Portals let each media block maintain its own playback.
export function RichContent({ html }: { html: string }) {
  const container = useRef<HTMLDivElement>(null);
  const [slots, setSlots] = useState<HTMLElement[]>([]);
  useEffect(() => {
    setSlots(Array.from(container.current?.querySelectorAll<HTMLElement>("div[data-drive-video], div[data-exercise-audio]") ?? []));
  }, [html]);
  return <>
    <div ref={container} className="lesson-rich-text" dangerouslySetInnerHTML={{ __html: html }} />
    {slots.map((slot, index) => createPortal(
      <EmbeddedMedia video={slot.dataset.driveVideo} audio={slot.dataset.exerciseAudio} />, slot, String(index),
    ))}
  </>;
}
