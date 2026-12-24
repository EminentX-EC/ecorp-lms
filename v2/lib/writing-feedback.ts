import { z } from "zod";

export const writingFeedbackSchema = z.object({
  simpleSentences: z.number().int().nonnegative(),
  complexSentences: z.number().int().nonnegative(),
  grammarErrors: z.array(z.object({
    name: z.string().trim().min(1).max(120),
    original: z.string().trim().min(1).max(250),
    revision: z.string().trim().min(1).max(250),
    explanation: z.string().trim().min(1).max(400),
  })).max(2),
  topic: z.enum(["on_topic", "partly_on_topic", "off_topic", "unclear"]),
  topicExplanation: z.string().trim().min(1).max(400),
});

export type WritingFeedbackResult = z.infer<typeof writingFeedbackSchema>;
