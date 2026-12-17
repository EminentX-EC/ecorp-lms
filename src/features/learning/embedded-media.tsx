"use client";

import { memo, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ExternalLink, Headphones, Play } from "lucide-react";
import { playExerciseAudio } from "@/features/training/exercises/actions";
import { hostedMp3, audioPathPattern, youtubeIdPattern } from "./rich-media";

export function EmbeddedMedia({ mp3, video, audio, driveAudio, youtube }: { mp3?: string; youtube?: string; video?: string; audio?: string; driveAudio?: string }) {
  const [playing, setPlaying] = useState(false);
  const [sound, setSound] = useState("");
  const [error, setError] = useState("");
  const videoId = video && /^[A-Za-z0-9_-]{10,150}$/.test(video) ? video : null;
  const audioPath = audio && audioPathPattern.test(audio) ? audio : null;
  if (youtube && youtubeIdPattern.test(youtube)) {
    return (
      <div className="lesson-inline-media">
        {playing ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${youtube}?autoplay=1&playsinline=1`}
            title="Video YouTube"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : (
          <button type="button" onClick={() => setPlaying(true)}>
            <Play size={16} /> Phát video YouTube
          </button>
        )}
        <a className="lesson-youtube-link" href={`https://www.youtube.com/watch?v=${youtube}`}
          target="_blank" rel="noopener noreferrer">Mở trên YouTube <ExternalLink size={13} /></a>
      </div>
    );
  }
  const source = hostedMp3(mp3 ?? "");
  if (source) return <ListeningPlayer key={source} source={source} />;
  if (driveAudio && /^[A-Za-z0-9_-]{10,150}$/.test(driveAudio)) {
    const base = `https://drive.google.com/file/d/${driveAudio}`;
    return (
      <div className="lesson-inline-media drive-listening">
        <div>
          <strong><Headphones size={16} /> Bài nghe</strong>
          <a href={base + "/view"} target="_blank" rel="noopener noreferrer">
            Mở trên Drive <ExternalLink size={13} />
          </a>
        </div>
        <iframe key={driveAudio} src={base + "/preview"} title="Bài nghe Google Drive"
          loading="lazy" referrerPolicy="strict-origin-when-cross-origin" />
      </div>
    );
  }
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
export const RichContent = memo(function RichContent({ html }: { html: string }) {
  const container = useRef<HTMLDivElement>(null);
  const [slots, setSlots] = useState<HTMLElement[]>([]);
  useEffect(() => {
    setSlots(Array.from(container.current?.querySelectorAll<HTMLElement>("div[data-mp3], div[data-drive-video], div[data-youtube-video], div[data-drive-audio], div[data-exercise-audio]") ?? []));
  }, [html]);
  return <>
    <div ref={container} className="lesson-rich-text" dangerouslySetInnerHTML={{ __html: html }} />
    {slots.map((slot, index) => createPortal(
      <EmbeddedMedia mp3={slot.dataset.mp3} youtube={slot.dataset.youtubeVideo} driveAudio={slot.dataset.driveAudio} video={slot.dataset.driveVideo} audio={slot.dataset.exerciseAudio} />, slot, String(index),
    ))}
  </>;
});

function ListeningPlayer({ source }: { source: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [rate, setRate] = useState(1);
  const [failed, setFailed] = useState(false);
  return <section className="hosted-listening" aria-label="Bài nghe">
    <audio ref={audio} src={source} controls preload="metadata" aria-label="Phát và tua bài nghe"
      onError={() => setFailed(true)} onRateChange={e => setRate(e.currentTarget.playbackRate)} />
    <div className="listening-speeds" role="group" aria-label="Tốc độ phát">
      {[[0.75,"Slow"],[1,"Normal"],[1.25,"Fast"]].map(([speed,label]) =>
        <button key={speed} className={rate === speed ? "exercise-primary" : "exercise-secondary"} type="button" aria-pressed={rate === speed} onClick={() => {
          if (audio.current) audio.current.playbackRate = Number(speed);
        }}>{label} <span>{speed}×</span></button>)}
    </div>
    {failed && <small role="alert">Không tải được bài nghe. <a href={source} target="_blank" rel="noreferrer">Mở file MP3</a></small>}
  </section>;
}
