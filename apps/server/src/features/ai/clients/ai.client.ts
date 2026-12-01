export const DEFAULT_OPENROUTER_MODEL = "google/gemma-4-26b-a4b-it:free";

export const FALLBACK_MODELS = [
  "google/gemma-4-26b-a4b-it:free",
  "google/gemma-4-31b-it:free",
  "inclusionai/ling-2.6-1t:free",
  "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
];

export interface OpenRouterRequestOptions {
  systemPrompt: string;
  userPrompt: string;
  title?: string;
  maxTokens?: number;
  temperature?: number;
}

interface OpenRouterResponseBody {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
}

async function callSingleModel(
  apiKey: string,
  model: string,
  options: OpenRouterRequestOptions,
): Promise<string> {
  const response = await fetch(
    "https://openrouter.ai/api/v1/chat/completions",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        "HTTP-Referer": process.env.FRONTEND_URL || "http://localhost:3000",
        "X-Title": options.title ?? "Amertask AI Generator",
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: options.systemPrompt },
          { role: "user", content: options.userPrompt },
        ],
        temperature: options.temperature ?? 0.7,
        max_tokens: options.maxTokens ?? 1500,
      }),
    },
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenRouter API error: ${response.status} - ${errorText}`);
  }

  const data = (await response.json()) as OpenRouterResponseBody;
  return (data.choices?.[0]?.message?.content ?? "").trim();
}

export async function callOpenRouterWithFallback(
  options: OpenRouterRequestOptions,
): Promise<string> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error(
      "OPENROUTER_API_KEY tidak ditemukan di environment variables",
    );
  }

  const primaryModel = process.env.OPENROUTER_MODEL || DEFAULT_OPENROUTER_MODEL;
  const modelsToTry = [
    primaryModel,
    ...FALLBACK_MODELS.filter((m) => m !== primaryModel),
  ];

  let lastError: Error | null = null;

  for (const model of modelsToTry) {
    try {
      return await callSingleModel(apiKey, model, options);
    } catch (err: unknown) {
      lastError = err instanceof Error ? err : new Error(String(err));
      console.warn(`[openrouter] Model ${model} failed: ${lastError.message}`);

      if (lastError.message.includes("429")) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }

      if (
        lastError.message.includes("401") ||
        lastError.message.includes("403")
      ) {
        throw new Error(`OpenRouter API key tidak valid: ${lastError.message}`);
      }
    }
  }

  throw new Error(
    `Semua model AI gagal. Error terakhir: ${lastError?.message ?? "Unknown error"}. ` +
      "Pastikan OPENROUTER_API_KEY valid dan ada model yang tersedia.",
  );
}
