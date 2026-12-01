"use server";

import { CATEGORIES, type Category } from "@/lib/catalog";
import { getRouterClient, routerModel } from "@/lib/perplexity";
import { createClient } from "@/lib/supabase/server";

export type PluginSuggestion = { developerId: number | null; category: Category | null };

const NONE = "unknown";
const EMPTY: PluginSuggestion = { developerId: null, category: null };

// Sell form, plugin not in the catalogue yet: guess its developer (only from our own list,
// that's where the transfer rules live) and its category. A pre-fill the seller checks, never
// a decision: any failure just leaves the two fields empty, as before.
export async function suggestPluginInfo(pluginName: string): Promise<PluginSuggestion> {
  const name = pluginName.trim();
  const client = getRouterClient();
  if (!client || name.length < 2 || name.length > 80) return EMPTY;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return EMPTY;

  const { data: developers } = await supabase
    .from("developers")
    .select("id, name")
    .order("name")
    .returns<{ id: number; name: string }[]>();
  if (!developers?.length) return EMPTY;

  const categoryKeys = Object.keys(CATEGORIES) as Category[];

  try {
    const response = await client.chat.completions.create(
      {
        model: routerModel(),
        max_completion_tokens: 200,
        temperature: 0,
        messages: [
          {
            role: "system",
            content:
              "You identify commercial audio software (plugins, virtual instruments, sample libraries, DAWs). " +
              "Given a product name typed by a seller, return the company that makes it and its category. " +
              `Only pick a developer from the allowed list. If the maker is not in the list, or you are not sure, answer "${NONE}". ` +
              "Never pick a developer just because it sells or hosts the product. " +
              `Categories: ${categoryKeys.map((k) => `${k} (${CATEGORIES[k]})`).join(", ")}.`,
          },
          { role: "user", content: `Product name: ${name}` },
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "plugin_suggestion",
            strict: true,
            schema: {
              type: "object",
              additionalProperties: false,
              required: ["developer", "category"],
              properties: {
                developer: { type: "string", enum: [...developers.map((d) => d.name), NONE] },
                category: { type: "string", enum: [...categoryKeys, NONE] },
              },
            },
          },
        },
      },
      { timeout: 8000, maxRetries: 1 },
    );

    const content = response.choices[0]?.message.content ?? "";
    const parsed = JSON.parse(content.slice(content.indexOf("{"), content.lastIndexOf("}") + 1));
    const developer = developers.find((d) => d.name === parsed.developer);
    const category = categoryKeys.find((k) => k === parsed.category);
    return { developerId: developer?.id ?? null, category: category ?? null };
  } catch (error) {
    console.error("suggestPluginInfo failed:", error instanceof Error ? error.message : error);
    return EMPTY;
  }
}
