
import sanitizeHtml from "sanitize-html";
import { hostedMp3, audioPathPattern, youtubeIdPattern } from "./rich-media";

// RPC clients can submit HTML directly, so sanitize every render as well as saves.
export function cleanLessonHtml(html: string, { audio = false } = {}) {
  return sanitizeHtml(html, {
    allowedTags: [
      "p",
      "br",
      "h2",
      "h3",
      "strong",
      "em",
      "ul",
      "ol",
      "li",
      "a",
      "img",
      "span",
      "u",
      "div",
    ],
    allowedAttributes: {
      a: ["href", "target", "rel"],
      div: ["data-drive-video", "data-youtube-video", ...(audio ? ["data-mp3", "data-drive-audio", "data-exercise-audio"] : [])],
      img: ["src", "alt", "title"],
      span: ["style"],
    },
    allowedStyles: {
      span: {
        color: [
          /^#[0-9a-f]{3}$/i,
          /^#[0-9a-f]{6}$/i,
          /^rgb\(\d{1,3},\s*\d{1,3},\s*\d{1,3}\)$/,
        ],
      },
    },
    allowedSchemes: ["https", "http", "mailto"],
    allowedSchemesByTag: { img: ["https"] },
    allowProtocolRelative: false,
    exclusiveFilter(frame) {
      if (frame.tag !== "div") return false;
      const video = /^[A-Za-z0-9_-]{10,150}$/.test(frame.attribs["data-drive-video"] ?? "");
      const sound = audio && audioPathPattern.test(frame.attribs["data-exercise-audio"] ?? "");
      const driveAudio = audio && /^[A-Za-z0-9_-]{10,150}$/.test(frame.attribs["data-drive-audio"] ?? "");
      const youtube = youtubeIdPattern.test(frame.attribs["data-youtube-video"] ?? "");
      return (audio && hostedMp3(frame.attribs["data-mp3"] ?? "")) || video || youtube || sound || driveAudio ? false : "excludeTag";
    },
    transformTags: {
      a: sanitizeHtml.simpleTransform("a", {
        target: "_blank",
        rel: "noopener noreferrer",
      }),
    },
  });
}

export function legacyLessonHtml(course: string, lesson: number) {
  if (course !== "IELTS Foundation" || lesson !== 1) return "";
  return `<h2>Reading, Listening &amp; Writing</h2>
<h3>Reading: Global Warming</h3>
<p>Read for the main idea before looking for specific details. Use surrounding words to understand unfamiliar vocabulary, and check each answer against the passage.</p>
<h3>Listening: A guided tour</h3>
<p>Read the questions before listening. Pay attention to names, numbers and directions; check the spelling of the words you write.</p>
<h3>Writing: Describe a chart</h3>
<p>Introduce the chart, give an overview of the main trends, then compare key details in two body paragraphs. Use clear comparisons and support them with figures.</p>`;
}
