import { useEffect, useRef, useState } from "react";
import { globalWarming, writingTask } from "./lesson-two-source";
import {
  HighlightableReading,
  readingDraftKeys,
} from "./highlightable-reading";

export * from "./lesson-two-data";

export function ReadingSource({
  lesson,
  toolbarHost,
  draftKey,
}: {
  lesson: 1 | 2;
  toolbarHost: HTMLElement | null;
  draftKey?: string | null;
}) {
  return (
    <HighlightableReading
      toolbarHost={toolbarHost}
      title="Global Warming"
      paragraphs={globalWarming}
      draftKey={
        draftKey === undefined ?
        (lesson === 1 ? readingDraftKeys.lessonOne : readingDraftKeys.lessonTwo) : draftKey
      }
    />
  );
}

export function ListeningSource() {
  const audio = useRef<HTMLAudioElement>(null);
  const [rate, setRate] = useState(1);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (audio.current) audio.current.playbackRate = rate;
  }, [rate]);

  return (
    <div className="ed-recording">
      <audio
        ref={audio}
        controls
        preload="metadata"
        aria-label="Tour recording"
        src="https://ielts-up.com/listening/l1.mp3"
        onError={() => setFailed(true)}
      />
      <label>
        Playback speed
        <select
          value={rate}
          onChange={(event) => setRate(Number(event.target.value))}
        >
          <option value={0.8}>0.8× (slower)</option>
          <option value={1}>1× (normal)</option>
          <option value={1.25}>1.25× (faster)</option>
        </select>
      </label>
      {failed && (
        <p role="status">
          The recording could not load.{" "}
          <a
            href="https://ielts-up.com/listening/ielts-listening-sample-6.1.html"
            target="_blank"
            rel="noreferrer"
          >
            Open the original listening page
          </a>
          .
        </p>
      )}
    </div>
  );
}
