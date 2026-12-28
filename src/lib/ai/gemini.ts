import { GoogleGenAI } from "@google/genai";
import type { AiInlinePart } from "@/lib/ai/file-intake";

export const CERA_DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite" as const;
const CERA_FALLBACK_GEMINI_MODEL = "gemini-4-hydrogen" as const;

function buildInteractionsInput(prompt: string, inlineParts?: AiInlinePart[]) {
  if (!inlineParts || inlineParts.length === 0) return prompt;
  const parts = inlineParts.map((part) => {
    const mime = part.inlineData.mimeType;
    if (mime.startsWith("image/")) {
      return {
        type: "image" as const,
        mime_type: mime,
        data: part.inlineData.data,
      };
    }
    return {
      type: "document" as const,
      mime_type: mime,
      data: part.inlineData.data,
    };
  });
  return [...parts, { type: "text" as const, text: prompt }];
}

async function callGeminiFallbackJson(params: {
  prompt: string;
  systemInstruction: string;
  temperature: number;
  maxOutputTokens: number;
  inlineParts?: AiInlinePart[];
}) {
  const ai = getGeminiClient();
  const interaction = await ai.interactions.create({
    model: CERA_FALLBACK_GEMINI_MODEL,
    input: buildInteractionsInput(params.prompt, params.inlineParts),
    system_instruction: params.systemInstruction,
    store: false,
    generation_config: {
      max_output_tokens: params.maxOutputTokens,
    },
    response_format: {
      type: "text",
      mime_type: "application/json",
    },
  });
  if (interaction.status === "failed") {
    throw new Error("Gemini fallback request failed.");
  }
  return {
    text: interaction.output_text || "",
    usage: extractUsage(interaction.usage),
  };
}

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured on the server.");
  }
  return new GoogleGenAI({ apiKey });
}

export interface CeraPromptContext {
  contextType: "personal" | "business";
  workspaceName: string;
  userRoleOrDesignation: string;
  industry: string;
  location: string;
  ceraLearningPaused: boolean;
  takeActionsAllowed: boolean;
  knowsMe: Array<{ category: string; content: string }>;
  memoryItems: Array<{ title: string; content: string }>;
  openTasks: Array<{ title: string; projectName: string; executionMethod: string }>;
}

export function buildCeraSystemPrompt(ctx: CeraPromptContext): string {
  const knows = ctx.knowsMe
    .slice(0, 6)
    .map((k) => `- [${k.category}] ${k.content.slice(0, 120)}`)
    .join("\n");

  const mems = ctx.ceraLearningPaused
    ? "(Memory context paused by user control)"
    : ctx.memoryItems
        .slice(0, 5)
        .map((m) => `- ${m.title}: ${m.content.slice(0, 120)}`)
        .join("\n");

  const tasks = ctx.openTasks
    .slice(0, 5)
    .map((t) => `- ${t.title} (${t.projectName}, ${t.executionMethod})`)
    .join("\n");

  return [
    "You are CERA, the practical execution & goal copilot inside CERA Circle.",
    "Rules: Be concise, structured, and immediately actionable. Respect strict workspace isolation; never fabricate approvals, receipts, or budgets.",
    `Active Workspace: ${ctx.workspaceName} (${ctx.contextType.toUpperCase()})`,
    `Role: ${ctx.userRoleOrDesignation || "Member"} | Industry: ${ctx.industry} | Location: ${ctx.location || "Unspecified"}`,
    `Auto-Actions Authorised: ${ctx.takeActionsAllowed ? "Yes (confirmation still required before external calls)" : "No (drafts & proposals only)"}`,
    knows ? `Knows Me:\n${knows}` : "",
    mems ? `Workspace Memory:\n${mems}` : "",
    tasks ? `Open Tasks:\n${tasks}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

function parseJsonResponse<T>(rawText: string | undefined, fallbackMsg: string): T {
  const raw = (rawText || "").trim();
  if (!raw) {
    throw new Error(fallbackMsg);
  }
  const cleaned = raw
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1)) as T;
    }
    throw new Error(fallbackMsg);
  }
}

function extractUsage(usage: {
  total_input_tokens?: number;
  total_output_tokens?: number;
  total_tokens?: number;
} | undefined) {
  return {
    inputTokens: usage?.total_input_tokens || 0,
    outputTokens: usage?.total_output_tokens || 0,
    totalTokens: usage?.total_tokens || 0,
  };
}

export interface AskCeraAiResult {
  interactionId: string;
  answer: string;
  suggestedDraft?: {
    goalType:
      | "start_project"
      | "develop_idea"
      | "prepare_proposal"
      | "task_breakdown"
      | "vendor_enquiry"
      | "sop_checklist";
    title: string;
    projectName: string;
    fields: Array<{ label: string; value: string }>;
  } | null;
  suggestedTasks: Array<{
    title: string;
    expectedResult: string;
    projectName: string;
    deadline: string;
    executionMethod:
      | "do_myself"
      | "assign_team"
      | "use_tool"
      | "ask_cera"
      | "source_externally";
  }>;
  usage: { inputTokens: number; outputTokens: number; totalTokens: number };
}

export async function runAskCera(params: {
  prompt: string;
  context: CeraPromptContext;
  previousInteractionId?: string | null;
}): Promise<AskCeraAiResult> {
  const ai = getGeminiClient();

  try {
    const interaction = await ai.interactions.create({
      model: CERA_DEFAULT_GEMINI_MODEL,
      input: params.prompt.slice(0, 1800),
      system_instruction: buildCeraSystemPrompt(params.context),
      ...(params.previousInteractionId
        ? { previous_interaction_id: params.previousInteractionId }
        : {}),
      store: true,
      generation_config: {
        temperature: 0.35,
        max_output_tokens: 700,
      },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            answer: {
              type: "string",
              description: "Concise practical reply in 2-5 short sentences or bullet lines.",
            },
            suggestedDraft: {
              type: "object",
              properties: {
                goalType: {
                  type: "string",
                  enum: [
                    "start_project",
                    "develop_idea",
                    "prepare_proposal",
                    "task_breakdown",
                    "vendor_enquiry",
                    "sop_checklist",
                  ],
                },
                title: { type: "string" },
                projectName: { type: "string" },
                fields: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      label: { type: "string" },
                      value: { type: "string" },
                    },
                    required: ["label", "value"],
                  },
                },
              },
              required: ["goalType", "title", "projectName", "fields"],
            },
            suggestedTasks: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  expectedResult: { type: "string" },
                  projectName: { type: "string" },
                  deadline: { type: "string" },
                  executionMethod: {
                    type: "string",
                    enum: [
                      "do_myself",
                      "assign_team",
                      "use_tool",
                      "ask_cera",
                      "source_externally",
                    ],
                  },
                },
                required: [
                  "title",
                  "expectedResult",
                  "projectName",
                  "deadline",
                  "executionMethod",
                ],
              },
            },
          },
          required: ["answer", "suggestedTasks"],
        },
      },
    });

    if (interaction.status === "failed") {
      throw new Error("Gemini interaction failed to complete.");
    }

    const parsed = parseJsonResponse<{
      answer: string;
      suggestedDraft?: AskCeraAiResult["suggestedDraft"];
      suggestedTasks?: AskCeraAiResult["suggestedTasks"];
    }>(interaction.output_text, "Gemini returned an empty response.");

    return {
      interactionId: interaction.id,
      answer: parsed.answer,
      suggestedDraft: parsed.suggestedDraft || null,
      suggestedTasks: (parsed.suggestedTasks || []).slice(0, 4),
      usage: extractUsage(interaction.usage),
    };
  } catch {
    const fb = await callGeminiFallbackJson({
      prompt: `${params.prompt.slice(0, 1800)}\n\nReturn JSON with { "answer": string, "suggestedDraft": { "goalType": "start_project"|"develop_idea"|"prepare_proposal"|"task_breakdown"|"vendor_enquiry"|"sop_checklist", "title": string, "projectName": string, "fields": [{"label": string, "value": string}] } | null, "suggestedTasks": [{"title": string, "expectedResult": string, "projectName": string, "deadline": string, "executionMethod": "do_myself"|"assign_team"|"use_tool"|"ask_cera"|"source_externally"}] }.`,
      systemInstruction: buildCeraSystemPrompt(params.context),
      temperature: 0.35,
      maxOutputTokens: 700,
    });
    const parsed = parseJsonResponse<{
      answer: string;
      suggestedDraft?: AskCeraAiResult["suggestedDraft"];
      suggestedTasks?: AskCeraAiResult["suggestedTasks"];
    }>(fb.text, "Gemini returned an empty response.");
    return {
      interactionId: `gen_${Date.now()}`,
      answer: parsed.answer,
      suggestedDraft: parsed.suggestedDraft || null,
      suggestedTasks: (parsed.suggestedTasks || []).slice(0, 4),
      usage: fb.usage,
    };
  }
}

export async function runAiDraftFill(params: {
  goalId: string;
  goalTitle: string;
  fields: readonly string[];
  hint: string;
  context: CeraPromptContext;
}): Promise<{
  title: string;
  fieldValues: Record<string, string>;
  usage: { inputTokens: number; outputTokens: number; totalTokens: number };
}> {
  const ai = getGeminiClient();

  const prompt = [
    `Fill out a "${params.goalTitle}" (${params.goalId}) workflow draft cleanly and concisely.`,
    params.hint ? `User note / topic: ${params.hint}` : "",
    `Return exact values for these field names: ${params.fields.join(", ")}`,
  ]
    .filter(Boolean)
    .join("\n");

  const mapEntries = (entries: Array<{ field: string; value: string }>) => {
    const fieldValues: Record<string, string> = {};
    for (const fieldName of params.fields) {
      const matched = entries.find(
        (e) => e.field.toLowerCase().trim() === fieldName.toLowerCase().trim()
      );
      fieldValues[fieldName] = matched?.value || "";
    }
    return fieldValues;
  };

  try {
    const interaction = await ai.interactions.create({
      model: CERA_DEFAULT_GEMINI_MODEL,
      input: prompt,
      system_instruction: buildCeraSystemPrompt(params.context),
      store: false,
      generation_config: {
        temperature: 0.4,
        max_output_tokens: 550,
      },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            title: { type: "string" },
            entries: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  field: { type: "string" },
                  value: { type: "string" },
                },
                required: ["field", "value"],
              },
            },
          },
          required: ["title", "entries"],
        },
      },
    });

    if (interaction.status === "failed") {
      throw new Error("Could not generate workflow draft.");
    }

    const parsed = parseJsonResponse<{
      title: string;
      entries: Array<{ field: string; value: string }>;
    }>(interaction.output_text, "Empty draft returned from Gemini.");

    return {
      title: parsed.title || `${params.goalTitle} Draft`,
      fieldValues: mapEntries(parsed.entries || []),
      usage: extractUsage(interaction.usage),
    };
  } catch {
    const fb = await callGeminiFallbackJson({
      prompt: `${prompt}\n\nReturn JSON with { "title": string, "entries": [{"field": string, "value": string}] }.`,
      systemInstruction: buildCeraSystemPrompt(params.context),
      temperature: 0.4,
      maxOutputTokens: 550,
    });
    const parsed = parseJsonResponse<{
      title: string;
      entries: Array<{ field: string; value: string }>;
    }>(fb.text, "Empty draft returned from Gemini.");
    return {
      title: parsed.title || `${params.goalTitle} Draft`,
      fieldValues: mapEntries(parsed.entries || []),
      usage: fb.usage,
    };
  }
}

export async function runWorkTaskAiPlan(params: {
  taskTitle: string;
  expectedResult: string;
  projectName: string;
  deadline: string;
  context: CeraPromptContext;
}): Promise<{
  summary: string;
  checklist: string[];
  recommendedMode:
    | "do_myself"
    | "assign_team"
    | "use_tool"
    | "ask_cera"
    | "source_externally";
  recommendedToolHint: string;
  subtasks: Array<{
    title: string;
    expectedResult: string;
    executionMethod:
      | "do_myself"
      | "assign_team"
      | "use_tool"
      | "ask_cera"
      | "source_externally";
  }>;
  usage: { inputTokens: number; outputTokens: number; totalTokens: number };
}> {
  const ai = getGeminiClient();

  const prompt = [
    `Plan execution for Work Task: "${params.taskTitle}"`,
    `Project: ${params.projectName}`,
    params.expectedResult ? `Expected Result: ${params.expectedResult}` : "",
    params.deadline ? `Deadline: ${params.deadline}` : "",
    "Provide a concise summary, 3-5 checklist steps, recommended execution mode (and CERA tool if applicable like Gmail/Slack/YouTube/Tally), and up to 3 concrete subtasks.",
  ]
    .filter(Boolean)
    .join("\n");

  type WorkPlanJson = {
    summary: string;
    checklist: string[];
    recommendedMode:
      | "do_myself"
      | "assign_team"
      | "use_tool"
      | "ask_cera"
      | "source_externally";
    recommendedToolHint: string;
    subtasks: Array<{
      title: string;
      expectedResult: string;
      executionMethod:
        | "do_myself"
        | "assign_team"
        | "use_tool"
        | "ask_cera"
        | "source_externally";
    }>;
  };

  try {
    const interaction = await ai.interactions.create({
      model: CERA_DEFAULT_GEMINI_MODEL,
      input: prompt,
      system_instruction: buildCeraSystemPrompt(params.context),
      store: false,
      generation_config: {
        temperature: 0.3,
        max_output_tokens: 550,
      },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            summary: { type: "string" },
            checklist: { type: "array", items: { type: "string" } },
            recommendedMode: {
              type: "string",
              enum: [
                "do_myself",
                "assign_team",
                "use_tool",
                "ask_cera",
                "source_externally",
              ],
            },
            recommendedToolHint: { type: "string" },
            subtasks: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  expectedResult: { type: "string" },
                  executionMethod: {
                    type: "string",
                    enum: [
                      "do_myself",
                      "assign_team",
                      "use_tool",
                      "ask_cera",
                      "source_externally",
                    ],
                  },
                },
                required: ["title", "expectedResult", "executionMethod"],
              },
            },
          },
          required: [
            "summary",
            "checklist",
            "recommendedMode",
            "recommendedToolHint",
            "subtasks",
          ],
        },
      },
    });

    if (interaction.status === "failed") {
      throw new Error("Could not generate task plan.");
    }

    const parsed = parseJsonResponse<WorkPlanJson>(
      interaction.output_text,
      "Empty plan returned from Gemini."
    );

    return {
      summary: parsed.summary,
      checklist: (parsed.checklist || []).slice(0, 5),
      recommendedMode: parsed.recommendedMode || "do_myself",
      recommendedToolHint: parsed.recommendedToolHint || "",
      subtasks: (parsed.subtasks || []).slice(0, 3),
      usage: extractUsage(interaction.usage),
    };
  } catch {
    const fb = await callGeminiFallbackJson({
      prompt: `${prompt}\n\nReturn JSON with { "summary": string, "checklist": string[], "recommendedMode": "do_myself"|"assign_team"|"use_tool"|"ask_cera"|"source_externally", "recommendedToolHint": string, "subtasks": [{"title": string, "expectedResult": string, "executionMethod": "do_myself"|"assign_team"|"use_tool"|"ask_cera"|"source_externally"}] }.`,
      systemInstruction: buildCeraSystemPrompt(params.context),
      temperature: 0.3,
      maxOutputTokens: 550,
    });
    const parsed = parseJsonResponse<WorkPlanJson>(
      fb.text,
      "Empty plan returned from Gemini."
    );
    return {
      summary: parsed.summary,
      checklist: (parsed.checklist || []).slice(0, 5),
      recommendedMode: parsed.recommendedMode || "do_myself",
      recommendedToolHint: parsed.recommendedToolHint || "",
      subtasks: (parsed.subtasks || []).slice(0, 3),
      usage: fb.usage,
    };
  }
}

export async function runExploreListingAssist(params: {
  ecosystemName: string;
  contributionType: string;
  title: string;
  category: string;
  serviceArea: string;
  hint: string;
  context: CeraPromptContext;
}): Promise<{
  summary: string;
  pricingLabel: string;
  commercialModel: string;
  tags: string[];
  usage: { inputTokens: number; outputTokens: number; totalTokens: number };
}> {
  const ai = getGeminiClient();

  const prompt = [
    `Polish an Explore marketplace listing for "${params.ecosystemName}" (${params.contributionType}).`,
    params.title ? `Offering Title: ${params.title}` : "",
    params.category ? `Category: ${params.category}` : "",
    params.serviceArea ? `Service Area: ${params.serviceArea}` : "",
    params.hint ? `Creator notes: ${params.hint}` : "",
    "Return a crisp 2-sentence buyer-facing summary, a realistic indicative pricingLabel (e.g. 'From ₹45,000 / project' or '₹2,500 / day' or 'Custom Quote'), commercialModel, and 3-5 short capability tags.",
  ]
    .filter(Boolean)
    .join("\n");

  type ListingAssistJson = {
    summary: string;
    pricingLabel: string;
    commercialModel: string;
    tags: string[];
  };

  try {
    const interaction = await ai.interactions.create({
      model: CERA_DEFAULT_GEMINI_MODEL,
      input: prompt,
      system_instruction: buildCeraSystemPrompt(params.context),
      store: false,
      generation_config: {
        temperature: 0.4,
        max_output_tokens: 380,
      },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            summary: { type: "string" },
            pricingLabel: { type: "string" },
            commercialModel: { type: "string" },
            tags: { type: "array", items: { type: "string" } },
          },
          required: ["summary", "pricingLabel", "commercialModel", "tags"],
        },
      },
    });

    if (interaction.status === "failed") {
      throw new Error("Could not generate listing suggestions.");
    }

    const parsed = parseJsonResponse<ListingAssistJson>(
      interaction.output_text,
      "Empty listing suggestion returned from Gemini."
    );

    return {
      summary: parsed.summary || "",
      pricingLabel: parsed.pricingLabel || "On Request",
      commercialModel: parsed.commercialModel || "Project Based",
      tags: (parsed.tags || []).slice(0, 5),
      usage: extractUsage(interaction.usage),
    };
  } catch {
    const fb = await callGeminiFallbackJson({
      prompt: `${prompt}\n\nReturn JSON with { "summary": string, "pricingLabel": string, "commercialModel": string, "tags": string[] }.`,
      systemInstruction: buildCeraSystemPrompt(params.context),
      temperature: 0.4,
      maxOutputTokens: 380,
    });
    const parsed = parseJsonResponse<ListingAssistJson>(
      fb.text,
      "Empty listing suggestion returned from Gemini."
    );
    return {
      summary: parsed.summary || "",
      pricingLabel: parsed.pricingLabel || "On Request",
      commercialModel: parsed.commercialModel || "Project Based",
      tags: (parsed.tags || []).slice(0, 5),
      usage: fb.usage,
    };
  }
}

async function runStructuredJsonWithFallback<T>(params: {
  prompt: string;
  systemInstruction: string;
  temperature?: number;
  maxOutputTokens?: number;
  inlineParts?: AiInlinePart[];
}): Promise<{ data: T; usage: { inputTokens: number; outputTokens: number; totalTokens: number } }> {
  const ai = getGeminiClient();
  const maxOut = params.maxOutputTokens ?? 900;
  const temp = params.temperature ?? 0.35;
  try {
    const interaction = await ai.interactions.create({
      model: CERA_DEFAULT_GEMINI_MODEL,
      input: buildInteractionsInput(params.prompt, params.inlineParts),
      system_instruction: params.systemInstruction,
      store: false,
      generation_config: {
        temperature: temp,
        max_output_tokens: maxOut,
      },
      response_format: {
        type: "text",
        mime_type: "application/json",
      },
    });
    if (interaction.status === "failed") {
      throw new Error("Gemini structured request failed.");
    }
    return {
      data: parseJsonResponse<T>(interaction.output_text, "Empty response from Gemini."),
      usage: extractUsage(interaction.usage),
    };
  } catch (primaryErr) {
    console.error("[CERA Gemini primary interactions error]", primaryErr);
    const fb = await callGeminiFallbackJson({
      prompt: params.prompt,
      systemInstruction: params.systemInstruction,
      temperature: temp,
      maxOutputTokens: maxOut,
      inlineParts: params.inlineParts,
    });
    return {
      data: parseJsonResponse<T>(fb.text, "Empty response from Gemini."),
      usage: fb.usage,
    };
  }
}

export async function runVoiceTranscription(params: {
  audioBase64: string;
  mimeType: string;
}): Promise<{
  transcript: string;
  languageHint: string;
  usage: { inputTokens: number; outputTokens: number; totalTokens: number };
}> {
  const ai = getGeminiClient();
  const cleanMime = params.mimeType.split(";")[0].trim() || "audio/webm";
  const interaction = await ai.interactions.create({
    model: CERA_DEFAULT_GEMINI_MODEL,
    input: [
      {
        type: "audio",
        mime_type: cleanMime,
        data: params.audioBase64,
      },
      {
        type: "text",
        text: 'Transcribe this spoken audio accurately (English, Hindi, or Hinglish using clean Latin/Devanagari script as spoken). Return JSON: {"transcript": string, "languageHint": string}.',
      },
    ],
    store: false,
    generation_config: {
      max_output_tokens: 700,
    },
    response_format: {
      type: "text",
      mime_type: "application/json",
    },
  });
  if (interaction.status === "failed") {
    throw new Error("Could not transcribe audio.");
  }
  const parsed = parseJsonResponse<{ transcript: string; languageHint: string }>(
    interaction.output_text,
    "Could not transcribe audio."
  );
  return {
    transcript: parsed.transcript || "",
    languageHint: parsed.languageHint || "English / Hinglish",
    usage: extractUsage(interaction.usage),
  };
}

function isPrivateOrBlockedHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === "localhost" ||
    lower === "127.0.0.1" ||
    lower === "0.0.0.0" ||
    lower === "::1" ||
    lower.endsWith(".local") ||
    lower.endsWith(".internal")
  ) {
    return true;
  }
  const ipv4 = lower.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (ipv4) {
    const a = Number(ipv4[1]);
    const b = Number(ipv4[2]);
    if (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    ) {
      return true;
    }
  }
  return false;
}

export async function fetchWebsiteSnippet(rawUrl: string): Promise<string> {
  try {
    const url = new URL(rawUrl.startsWith("http") ? rawUrl : `https://${rawUrl}`);
    if ((url.protocol !== "http:" && url.protocol !== "https:") || isPrivateOrBlockedHost(url.hostname)) {
      return "";
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const res = await fetch(url.toString(), {
      signal: controller.signal,
      headers: { "User-Agent": "CERA-Circle-Setup-Bot/1.0" },
    });
    clearTimeout(timer);
    if (!res.ok) return "";
    const html = await res.text();
    const text = html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    return text.slice(0, 3500);
  } catch {
    return "";
  }
}

export interface PersonalOnboardingSynthesis {
  profession: string;
  experienceSummary: string;
  bio: string;
  workingStyle: string;
  availabilityLabel: string;
  pricingModel: string;
  goalsSummary?: string;
  skills: Array<{ name: string; proficiency: "expert" | "advanced" | "intermediate" }>;
  suggestedTools: string[];
  understandingBullets: string[];
  clarificationQuestions: string[];
}

export async function runPersonalOnboardingSynthesis(params: {
  name: string;
  industries: string[];
  roles: string[];
  notes: string;
  links: string[];
  fileNames: string[];
  extractedTexts?: string[];
  inlineParts?: AiInlinePart[];
  context: CeraPromptContext;
}): Promise<{
  synthesis: PersonalOnboardingSynthesis;
  usage: { inputTokens: number; outputTokens: number; totalTokens: number };
}> {
  const prompt = [
    `Analyze ALL provided user inputs (intro story/transcript, attached PDF/DOCX resumes, portfolio images, ZIP contents, and website excerpts) to build an accurate, personalized Professional DNA.`,
    `If a resume PDF, document, or portfolio image is attached, extract concrete roles, years of experience, tools, achievements, skills, and specialty areas directly from those materials.`,
    `Name: ${params.name}`,
    `Industries: ${params.industries.join(", ") || "General"}`,
    `Roles: ${params.roles.join(", ") || "Independent Professional"}`,
    `User Story / Transcript:\n${params.notes.slice(0, 2400)}`,
    params.links.length ? `Links: ${params.links.join(", ")}` : "",
    params.fileNames.length ? `Uploaded Files: ${params.fileNames.join(", ")}` : "",
    params.extractedTexts?.length
      ? `Extracted Document & Website Contents:\n${params.extractedTexts.join("\n\n---\n").slice(0, 8000)}`
      : "",
    `Rules for enum fields: availabilityLabel MUST be one of "Full-time", "Part-time", "Project-based (~25 hrs/week)", or "Weekend / On-Call". pricingModel MUST be one of "Fixed Fee", "Per Project", or "Hourly". Keep workingStyle concise (under 85 characters, complete phrase).`,
    `Return strict JSON ONLY matching:`,
    `{"profession": string, "experienceSummary": string, "bio": string, "workingStyle": string, "availabilityLabel": string, "pricingModel": string, "goalsSummary": string, "skills": [{"name": string, "proficiency": "expert"|"advanced"|"intermediate"}], "suggestedTools": string[], "understandingBullets": string[], "clarificationQuestions": string[]}`,
  ]
    .filter(Boolean)
    .join("\n");

  const res = await runStructuredJsonWithFallback<PersonalOnboardingSynthesis>({
    prompt,
    systemInstruction: buildCeraSystemPrompt(params.context),
    maxOutputTokens: 1100,
    inlineParts: params.inlineParts,
  });
  return { synthesis: res.data, usage: res.usage };
}

export interface BusinessSetupSynthesis {
  businessFocus: string;
  positioning: string;
  shortDescription: string;
  operatingStyle: string;
  serviceCategories: string[];
  productLines: string[];
  understandingBullets: string[];
  clarificationQuestions: string[];
  proposedDepartments: Array<{
    name: string;
    description: string;
    roles: Array<{
      title: string;
      responsibilities: string;
      skills: string[];
    }>;
  }>;
}

export async function runBusinessSetupSynthesis(params: {
  businessName: string;
  industry: string;
  inputMode: string;
  notes: string;
  websiteText: string;
  fileNames: string[];
  extractedTexts?: string[];
  inlineParts?: AiInlinePart[];
  context: CeraPromptContext;
}): Promise<{
  synthesis: BusinessSetupSynthesis;
  usage: { inputTokens: number; outputTokens: number; totalTokens: number };
}> {
  const prompt = [
    `Analyze ALL provided company inputs (founder description, live website content, attached company decks/PDFs/DOCX/CSV/images) and build a complete Business DNA + proposed departments & roles.`,
    `Company Name: ${params.businessName}`,
    `Industry: ${params.industry}`,
    `Intake Mode: ${params.inputMode}`,
    params.notes ? `Founder Input / Transcript:\n${params.notes.slice(0, 2400)}` : "",
    params.websiteText ? `Website Content Excerpt:\n${params.websiteText.slice(0, 3200)}` : "",
    params.fileNames.length ? `Uploaded Docs/Images: ${params.fileNames.join(", ")}` : "",
    params.extractedTexts?.length
      ? `Extracted Company Document Contents:\n${params.extractedTexts.join("\n\n---\n").slice(0, 8000)}`
      : "",
    `Keep responses concise: 3-4 departments and 1-2 key roles per department so JSON stays compact and complete.`,
    `Return strict JSON ONLY matching:`,
    `{"businessFocus": string, "positioning": string, "shortDescription": string, "operatingStyle": string, "serviceCategories": string[], "productLines": string[], "understandingBullets": string[], "clarificationQuestions": string[], "proposedDepartments": [{"name": string, "description": string, "roles": [{"title": string, "responsibilities": string, "skills": string[]}]}]}`,
  ]
    .filter(Boolean)
    .join("\n");

  const res = await runStructuredJsonWithFallback<BusinessSetupSynthesis>({
    prompt,
    systemInstruction: buildCeraSystemPrompt(params.context),
    maxOutputTokens: 2200,
    inlineParts: params.inlineParts,
  });
  return { synthesis: res.data, usage: res.usage };
}

export async function runOpportunityOrBriefAi(params: {
  mode: "evaluate_opportunity" | "draft_brief";
  title: string;
  clientName: string;
  summaryOrTranscript: string;
  attachments: string[];
  context: CeraPromptContext;
}): Promise<{
  data: Record<string, unknown>;
  usage: { inputTokens: number; outputTokens: number; totalTokens: number };
}> {
  const prompt =
    params.mode === "evaluate_opportunity"
      ? `Evaluate new client opportunity "${params.title}" for client "${params.clientName}". Details:\n${params.summaryOrTranscript.slice(0, 1800)}\nReturn strict JSON: {"probableScope": string[], "recommendation": string, "nextSteps": string[]}`
      : `Convert this intake transcript, notes, and attachments into a structured Project Brief for "${params.title}" (Client: ${params.clientName}).\nInputs:\n${params.summaryOrTranscript.slice(0, 2400)}\nAttachments: ${params.attachments.join(", ") || "None"}\nReturn strict JSON: {"objective": string, "deliverables": string[], "audience": string, "venueNeeds": string, "constraints": string[], "timeline": [{"phase": string, "window": string}], "clarifications": [{"question": string, "answer": ""}]}`;

  return runStructuredJsonWithFallback<Record<string, unknown>>({
    prompt,
    systemInstruction: buildCeraSystemPrompt(params.context),
    maxOutputTokens: 900,
  });
}

export async function runProjectPlanAndAllocationAi(params: {
  projectName: string;
  clientName: string;
  objective: string;
  deliverables: string[];
  teamMembers: Array<{ name: string; title: string; department: string }>;
  context: CeraPromptContext;
}): Promise<{
  data: {
    phases: Array<{ code: string; name: string; window: string; status: string; taskCount: number; ownerCount: number }>;
    workstreams: Array<{ name: string; subtitle: string; status: string; progressPercent: number }>;
    tasks: Array<{
      title: string;
      workstream: string;
      phaseName: string;
      expectedResult: string;
      deadline: string;
      executionMethod: "do_myself" | "assign_team" | "use_tool" | "ask_cera" | "source_externally";
      assignedToName: string;
      fitScore: number;
      deliverables: string[];
    }>;
  };
  usage: { inputTokens: number; outputTokens: number; totalTokens: number };
}> {
  const teamText = params.teamMembers
    .map((m) => `${m.name} (${m.title} • ${m.department})`)
    .join("; ");
  const prompt = [
    `Generate a realistic multi-department Project Plan + AI Team Allocation for "${params.projectName}" (Client: ${params.clientName}).`,
    `Objective: ${params.objective}`,
    `Deliverables: ${params.deliverables.join(", ")}`,
    teamText ? `Available Team: ${teamText}` : "Available Team: Project Owner (Coordinator)",
    `Return strict JSON:`,
    `{"phases": [{"code": "01", "name": string, "window": string, "status": "On Track"|"Upcoming", "taskCount": number, "ownerCount": number}], "workstreams": [{"name": string, "subtitle": string, "status": "On Track"|"In Progress", "progressPercent": number}], "tasks": [{"title": string, "workstream": string, "phaseName": string, "expectedResult": string, "deadline": string, "executionMethod": "do_myself"|"assign_team"|"use_tool"|"ask_cera"|"source_externally", "assignedToName": string, "fitScore": number, "deliverables": string[]}]}`,
  ].join("\n");

  return runStructuredJsonWithFallback({
    prompt,
    systemInstruction: buildCeraSystemPrompt(params.context),
    maxOutputTokens: 1300,
  });
}

export async function runIncidentOrClosureAi(params: {
  mode: "incident" | "closure";
  projectName: string;
  clientName: string;
  notes: string;
  context: CeraPromptContext;
}): Promise<{
  data: Record<string, unknown>;
  usage: { inputTokens: number; outputTokens: number; totalTokens: number };
}> {
  const prompt =
    params.mode === "incident"
      ? `On-ground event incident for "${params.projectName}" (${params.clientName}): ${params.notes.slice(0, 1400)}.\nReturn strict JSON: {"recommendations": [{"title": string, "detail": string}], "clientUpdateMessage": string, "urgentTaskTitle": string, "scheduledTime": string}`
      : `Post-project review & CERA Master Insights for completed project "${params.projectName}" (${params.clientName}). Notes: ${params.notes.slice(0, 1600)}.\nReturn strict JSON: {"outcomes": string[], "wentWell": string[], "lessonsLearned": string[], "recommendations": string[], "workflowUpdates": string[], "nextActions": [{"label": string, "status": "done"|"next"}]}`;

  return runStructuredJsonWithFallback<Record<string, unknown>>({
    prompt,
    systemInstruction: buildCeraSystemPrompt(params.context),
    maxOutputTokens: 900,
  });
}

export interface IntegrationSetupGuideResult {
  summary: string;
  recommendedPath: string;
  steps: Array<{
    field: string;
    whereToClick: string;
    tip: string;
  }>;
  quickTip: string;
}

export async function runIntegrationSetupGuide(params: {
  providerKey: string;
  providerName: string;
  origin: string;
  setupSteps: string[];
  context: CeraPromptContext;
}): Promise<{
  data: IntegrationSetupGuideResult;
  usage: { inputTokens: number; outputTokens: number; totalTokens: number };
}> {
  const prompt = [
    `The user clicked "Find Yours" inside the Setup Guide for "${params.providerName}" (${params.providerKey}) in CERA Circle.`,
    `Existing user steps:\n${params.setupSteps.map((s, i) => `${i + 1}. ${s}`).join("\n")}`,
    `IMPORTANT: Write ONLY for an end-user (business owner, freelancer, creator, or operations manager). NEVER instruct them to edit .env.local, Vercel environment variables, create developer OAuth apps, or copy Client IDs/Secrets.`,
    `Instead, tell them practically where to check their own account settings inside ${params.providerName} (e.g. Google/YouTube channel switcher, Slack workspace channels, Meta Business Suite / WhatsApp Business Manager / Interakt, Instagram Professional settings, TallyPrime F11/Import, or HubSpot/Zoho deal stages) and recommend the best workflow for their business.`,
    `Return strict JSON ONLY matching:`,
    `{"summary": string, "recommendedPath": string, "steps": [{"field": string, "whereToClick": string, "tip": string}], "quickTip": string}`,
  ].join("\n");

  return runStructuredJsonWithFallback<IntegrationSetupGuideResult>({
    prompt,
    systemInstruction: buildCeraSystemPrompt(params.context),
    maxOutputTokens: 850,
  });
}

export interface CircleDraftAiResult {
  name: string;
  industry: string;
  city: string;
  visibility: "public" | "private";
  description: string;
  rules: string;
  rituals: Array<{ title: string; cadence: string }>;
  subGroups: Array<{ name: string }>;
  approvalRequired: boolean;
  discussionsEnabled: boolean;
  resourcesEnabled: boolean;
}

export async function runCircleDraftAi(params: {
  prompt: string;
  defaultCity?: string;
  context: CeraPromptContext;
}): Promise<{
  data: CircleDraftAiResult;
  usage: { inputTokens: number; outputTokens: number; totalTokens: number };
}> {
  const instruction = [
    `The user wants to create a new CERA Circle community with this description: "${params.prompt}".`,
    `Default city hint: "${params.defaultCity || "Indore"}".`,
    `Draft a realistic, ready-to-launch community setup tailored specifically to the user's request.`,
    `Return STRICT JSON ONLY matching this schema:`,
    `{"name": string (3-5 words max), "industry": string, "city": string, "visibility": "public" | "private", "description": string (1-2 concise sentences), "rules": string (1 concise community rule sentence), "rituals": [{"title": string, "cadence": string}] (2 items), "subGroups": [{"name": string}] (2-3 items), "approvalRequired": boolean, "discussionsEnabled": boolean, "resourcesEnabled": boolean}`,
  ].join("\n");

  return runStructuredJsonWithFallback<CircleDraftAiResult>({
    prompt: instruction,
    systemInstruction: buildCeraSystemPrompt(params.context),
    maxOutputTokens: 650,
  });
}
