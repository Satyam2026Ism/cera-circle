import { GoogleGenAI } from "@google/genai";

export const CERA_DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite" as const;
const CERA_FALLBACK_GEMINI_MODEL = "gemini-2.5-flash" as const;

async function callGeminiFallbackJson(params: {
  prompt: string;
  systemInstruction: string;
  temperature: number;
  maxOutputTokens: number;
}) {
  const ai = getGeminiClient();
  const res = await ai.models.generateContent({
    model: CERA_FALLBACK_GEMINI_MODEL,
    contents: params.prompt,
    config: {
      systemInstruction: params.systemInstruction,
      temperature: params.temperature,
      maxOutputTokens: params.maxOutputTokens,
      responseMimeType: "application/json",
    },
  });
  return {
    text: res.text || "",
    usage: {
      inputTokens: res.usageMetadata?.promptTokenCount || 0,
      outputTokens: res.usageMetadata?.candidatesTokenCount || 0,
      totalTokens: res.usageMetadata?.totalTokenCount || 0,
    },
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
  return JSON.parse(cleaned) as T;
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
