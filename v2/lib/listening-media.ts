import { hostedMp3 } from "../../src/features/learning/rich-media";
// Convert only standalone Drive audio references supplied in the current Part.
export function embedListeningAudio(html: string) {
  return html.replace(/<p>\s*(?:Link(?: file nghe| bài nghe)?|Audio|Recording)?\s*:?\s*(https?:\/\/[^<\s]+)\s*<\/p>/gi, (paragraph, link: string) => {
    const source = hostedMp3(link.replace(/&amp;/g, "&"));
    return source ? '<div data-mp3="' + source.replace(/&/g, "&amp;").replace(/"/g, "&quot;") + '"></div>' : paragraph;
  }).replace(
    /<p>\s*(?:Link(?: file nghe| bài nghe)?|Audio|Recording)?\s*:?\s*https:\/\/drive\.google\.com\/file\/d\/([\w-]{10,150})\/(?:view|preview)(?:\?[^<\s]*)?\s*<\/p>/gi,
    (_, id) => '<div data-drive-audio="' + id + '"></div>',
  );
}
