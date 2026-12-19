import type { PosterType } from "./image";
import { POSTER_PROMPT } from "./ilmu";

const NEBIUS_URL = "https://api.tokenfactory.nebius.com/v1/chat/completions";
const DEFAULT_NEBIUS_MODEL = "google/gemma-3-27b-it";
const NEBIUS_TIMEOUT_MS = 25_000;

function parseJsonObject(content: string): unknown {
  const trimmed = content.trim();
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();
  return JSON.parse(unfenced || "null");
}

/** Reads a Malaysian Islamic event poster via Nebius Token Factory's OpenAI-compatible vision API. */
export async function readWithNebius(
  image: { bytes: Uint8Array; type: PosterType },
  apiKey: string,
  model = process.env.NEBIUS_VISION_MODEL?.trim() || DEFAULT_NEBIUS_MODEL
): Promise<unknown> {
  const url = `data:${image.type};base64,${Buffer.from(image.bytes).toString("base64")}`;
  const response = await fetch(NEBIUS_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      temperature: 0,
      max_tokens: 1000,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: POSTER_PROMPT },
            { type: "image_url", image_url: { url } },
          ],
        },
      ],
    }),
    signal: AbortSignal.timeout(NEBIUS_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`Nebius returned status ${response.status}.`);
  }

  const reply = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  return parseJsonObject(reply.choices?.[0]?.message?.content ?? "null");
}
