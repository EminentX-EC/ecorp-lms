// Convert only standalone Drive audio references supplied in the current Part.
export function embedListeningAudio(html: string) {
  return html.replace(
    /<p>\s*(?:Link|Audio|Recording)?\s*:?\s*https:\/\/drive\.google\.com\/file\/d\/([\w-]{10,150})\/(?:view|preview)(?:\?[^<\s]*)?\s*<\/p>/gi,
    (_, id) => '<div data-drive-audio="' + id + '"></div>',
  );
}
