import "server-only";

import Groq from "groq-sdk";
import { z } from "zod";

const groqApiKeySchema = z
  .string()
  .trim()
  .min(1)
  .refine((value) => !/replace|example|your[_-]/i.test(value));

export class GroqConfigurationError extends Error {
  constructor() {
    super("GROQ_API_KEY is missing or invalid.");
    this.name = "GroqConfigurationError";
  }
}

let cachedClient: Groq | undefined;

export function getGroqClient(): Groq {
  if (cachedClient) return cachedClient;

  const parsedKey = groqApiKeySchema.safeParse(process.env.GROQ_API_KEY);
  if (!parsedKey.success) throw new GroqConfigurationError();

  cachedClient = new Groq({
    apiKey: parsedKey.data,
    timeout: 120_000,
    maxRetries: 1,
  });

  return cachedClient;
}
