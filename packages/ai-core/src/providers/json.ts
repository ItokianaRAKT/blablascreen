import { askGemini } from "./gemini";
import { askGroq } from "./groq";
import type { AiKeys } from "./key-rotator";

/** Parses JSON from a model, tolerating code fences or prose around the object. */
export function parseModelJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
  }
}

/** Reads a list of non-empty strings from a parsed answer, or throws. */
export function readStrings(answer: unknown, field: string): string[] {
  const value = (answer as Record<string, unknown> | null)?.[field];
  if (!Array.isArray(value)) throw new TypeError(`Expected "${field}" to be a list`);
  const strings = value.filter((item) => typeof item === "string").map((item) => item.trim());
  return [...new Set(strings.filter(Boolean))];
}

/** JSON schema of an object whose fields are all required lists of strings. */
export function stringListsSchema(...fields: string[]): object {
  const list = { type: "array", items: { type: "string" } };
  return {
    type: "object",
    properties: Object.fromEntries(fields.map((field) => [field, list])),
    required: fields,
    additionalProperties: false,
  };
}

export interface JsonQuestion<T> {
  system: string;
  user: string;
  schema: object;
  /** Validates the parsed answer. Throwing moves on to the next provider. */
  read: (answer: unknown) => T;
}

/** Asks each provider in turn until one gives a valid answer. */
export async function askJson<T>(
  keys: AiKeys,
  order: readonly ("groq" | "gemini")[],
  groqModel: string,
  { system, user, schema, read }: JsonQuestion<T>,
): Promise<T> {
  const errors: unknown[] = [];
  for (const provider of order) {
    try {
      const text =
        provider === "groq"
          ? await askGroq(keys.groq, groqModel, system, user, schema)
          : await askGemini(keys.gemini, system, [{ text: user }], schema);
      return read(parseModelJson(text));
    } catch (error) {
      errors.push(error);
    }
  }
  throw new AggregateError(errors, "No AI provider gave a valid answer");
}
