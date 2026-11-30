import { useEffect, useRef, useState } from "react";
import { globalWarming, writingTask } from "./lesson-two-source";
import { HighlightableReading, readingDraftKeys } from "./highlightable-reading";

const ids = (prefix: string, start: number, end: number) =>
  Array.from({ length: end - start + 1 }, (_, i) => prefix + (i + start));

export const lessonTwoParts = [
  { id: "reading", title: "Reading Part 1", source: "reading", tasks: [
  { id: "vocab", title: "Questions 1–5", type: "Vocabulary", question: "Choose the option closest in meaning to the underlined word.", quizzes: ids("read", 1, 5) },
  { id: "reading-match", title: "Questions 6–9", type: "Matching", question: "Match each key point with one phrase. Two phrases will remain unused.", quizzes: ids("read", 6, 9) },
  { id: "reading-statements", title: "Questions 10–15", type: "Yes / No / Not Given", question: "Choose Yes if the statement agrees with the writer, No if it contradicts the writer, or Not Given if the passage does not say.", quizzes: ids("read", 10, 15) },
  { id: "reading-more", title: "Questions 16–20", type: "Reading practice", question: "Choose Yes, No or Not Given for question 16. For questions 17–20, choose one answer based on the passage.", quizzes: ids("read", 16, 20) },
  ] },
  { id: "listening", title: "Listening Part 1", source: "listening", tasks: [
  { id: "listening-tour", title: "Questions 1–5", type: "Tour information", question: "Complete the tour information. Write no more than two words or a number for each answer.", quizzes: ids("listen", 1, 5) },
  { id: "listening-tickets", title: "Questions 6–10", type: "Ticket types", question: "Complete the ticket information. Write one word or a number for each answer.", quizzes: ids("listen", 6, 10) },
  ] },
  { id: "writing-guided", title: "Writing Part 1", source: "writing", tasks: [
  { id: "writing-guided", title: "Guided response", type: "Guided writing", question: writingTask, quizzes: ["intro", "overview", "body1", "body2"] },
  ] },
];

// Preserve the stored field IDs while counting guided writing as one response.
export const lessonTwoViews = lessonTwoParts.flatMap(part =>
  part.tasks.map(task => ({
    ...task,
    partId: part.id,
    partTitle: part.title,
    source: part.source,
    questionRange: part.source === "writing" ? null : task.title,
    taskTitle: task.id === "listening-tour" || part.source === "writing" ? null : task.type,
    questionGroups: part.source === "writing" ? [task.quizzes] : task.quizzes.map(id => [id]),
  })),
);

export const vocabulary = [
  ["When fossil fuels are burned, they ", "release", " carbon into the air in the form of carbon dioxide.", ["absorb", "change", "emit"]],
  ["Carbon dioxide allows heat that would normally escape from the Earth's atmosphere to remain ", "trapped", ", as it would in a greenhouse — thus the greenhouse effect.", ["escaped", "caught", "heated"]],
  ["When you turn on a light, or run an air conditioner, or take a hot shower, or make toast, you ", "contribute", " to the greenhouse effect.", ["help in bringing about", "lead indirectly to", "are mainly responsible for"]],
  ["But how can carbon dioxide be bad when human beings ", "exhale", " it every time they breathe?", ["breathe out", "take into", "breathe in"]],
  ["Carbon dioxide is not ", "exclusively", " responsible for the greenhouse problem, however.", ["greatly", "usually", "only"]],
] as const;

export const readingPairs = [
  "Industrial production …", "The burning of fossil fuels …",
  "Carbon dioxide influences …", "According to the scientists, …",
].map((text, i) => ({ id: "read" + (i + 6), text }));

export const readingResponses = [
  "has increased by fifty times in the past 100 years",
  "is not growing as fast as it was before 1950",
  "produces carbon dioxide",
  "the surface temperature on Earth",
  "the carbon dioxide level in the atmosphere has been increasing",
  "carbon dioxide belongs to harmful gases",
].map((text, i) => ({ id: String.fromCharCode(65 + i), text }));

export const statements = [
  "People usually do not understand what catchphrases really mean.",
  "Most of the growth in industrial production in the past 100 years came before 1950.",
  "Carbon dioxide allows heat to be trapped in the Earth's atmosphere.",
  "People burn more fossil fuels when they take a hot shower than when they make toast.",
  "People who use electricity help to produce the greenhouse effect.",
  "The carbon dioxide level in the next 140 years will increase at least by two times what it was before the Industrial Revolution.",
  "Carbon dioxide causes more problems than the other greenhouse gases do.",
];

export const extraReading = [
  { prompt: "What does the passage compare the trapping of heat to?", options: ["a telescope", "a greenhouse", "a glacier", "an ocean"] },
  { prompt: "What do plants use carbon dioxide for, according to the passage?", options: ["to grow", "to lose heat", "to burn fuel", "to absorb oil"] },
  { prompt: "Where did scientists find trapped air bubbles?", options: ["in forests", "in power stations", "in ancient ice", "in oceans"] },
  { prompt: "Which gas is listed alongside carbon dioxide as a greenhouse gas?", options: ["oxygen", "helium", "hydrogen", "methane"] },
];

// Transcribed from the guided-writing table in Bài tập mẫu.docx.
export const writingSections = [
  {
    "responseLabel": "HV viết bài",
    "guide": [
      {
        "underlined": false,
        "text": "· changes = fluctuations / variations"
      },
      {
        "underlined": false,
        "text": "· consume = eat => consumption (n)"
      }
    ],
    "id": "intro",
    "title": "Intro:"
  },
  {
    "responseLabel": "HV viết bài",
    "guide": [
      {
        "underlined": false,
        "text": "Nhớ tên đối tượng:"
      },
      {
        "underlined": false,
        "text": "· the consumption of pizza = the pizza consumption"
      },
      {
        "underlined": false,
        "text": "· that of … =  the figure for …"
      },
      {
        "underlined": false,
        "text": "Viết 2 câu: xu hướng + so sánh"
      }
    ],
    "id": "overview",
    "title": "Overview:"
  },
  {
    "responseLabel": "HV viết bài",
    "guide": [
      {
        "underlined": false,
        "text": "· Nêu số liệu của 2 đối tượng ở năm 1975. (started at relatively low levels of … - bắt đầu ở mức tương đối thấp)"
      },
      {
        "underlined": false,
        "text": "· Xu hướng của hamburger đến 1995"
      },
      {
        "underlined": false,
        "text": "· Xu hướng của pizza đến 1995"
      },
      {
        "underlined": false,
        "text": "· Cả 2 đối tượng đều giữ nguyên trong 5 năm cuối cùng"
      },
      {
        "underlined": true,
        "text": "· Nhớ phải có đủ số liệu, dùng ít nhất 2/3 cấu trúc chỉ xu hướng. Ví dụ:"
      },
      {
        "underlined": false,
        "text": "* increased sharply"
      },
      {
        "underlined": false,
        "text": "* there was a sharp increase in___"
      },
      {
        "underlined": false,
        "text": "* ___ witnessed a sharp increase"
      }
    ],
    "id": "body1",
    "title": "Body 1: lượng tiêu thụ hamburgers và pizza"
  },
  {
    "responseLabel": "HV viết bài",
    "guide": [
      {
        "underlined": false,
        "text": "· Nêu số liệu ở năm 1975 (so sánh nhất)"
      },
      {
        "underlined": false,
        "text": "· Xu hướng những năm tiếp theo."
      },
      {
        "underlined": true,
        "text": "· Nhớ phải có đủ số liệu, dùng ít nhất 2/3 cấu trúc chỉ xu hướng"
      },
      {
        "underlined": false,
        "text": "* increased sharply"
      },
      {
        "underlined": false,
        "text": "* there was a sharp increase in___"
      },
      {
        "underlined": false,
        "text": "* ___ witnessed a sharp increase"
      }
    ],
    "id": "body2",
    "title": "Body 2: lượng tiêu thụ fish and chips"
  }
];

export function ReadingSource({ lesson, toolbarHost }: { lesson: 1 | 2; toolbarHost: HTMLElement | null }) {
  return <HighlightableReading toolbarHost={toolbarHost} title="Global Warming" paragraphs={globalWarming} draftKey={lesson === 1 ? readingDraftKeys.lessonOne : readingDraftKeys.lessonTwo} />;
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
      <audio ref={audio} controls preload="metadata" aria-label="Tour recording"
        src="https://ielts-up.com/listening/l1.mp3" onError={() => setFailed(true)} />
      <label>
        Playback speed
        <select value={rate} onChange={(event) => setRate(Number(event.target.value))}>
          <option value={0.8}>0.8× (slower)</option>
          <option value={1}>1× (normal)</option>
          <option value={1.25}>1.25× (faster)</option>
        </select>
      </label>
      {failed && <p role="status">The recording could not load. <a href="https://ielts-up.com/listening/ielts-listening-sample-6.1.html" target="_blank" rel="noreferrer">Open the original listening page</a>.</p>}
    </div>
  );
}
