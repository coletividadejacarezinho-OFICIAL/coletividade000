import {
  analyze,
  answerFormForAi,
  type Chat,
  type Result,
  type Rules,
} from "@/lib/enigma-conference";

export const AI_BATCH_LIMIT = 16;
export const AI_EXCERPT_LIMIT = 240;

export interface AiExcerpt {
  id: string;
  text: string;
}

export interface AiBatch {
  correct: string;
  accepted: string[];
  options: string[];
  items: AiExcerpt[];
  omitted: number;
}

export type AiClassification = "answer" | "not_answer" | "uncertain";

export interface AiSuggestion {
  id: string;
  classification: AiClassification;
  answer: string | null;
  reason: string;
}

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Remove identidades conhecidas e dados de contato antes de qualquer envio. */
export function redactExcerpt(text: string, authors: string[]): string {
  let redacted = text
    .replace(/https?:\/\/\S+/gi, "[link]")
    .replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi, "[contato]")
    .replace(/\+?\d[\d\s().-]{7,}\d/g, "[telefone]");
  const names = [...new Set(authors.map((name) => name.trim()).filter((name) => name.length >= 2))]
    .sort((a, b) => b.length - a.length);
  for (const name of names) {
    const pattern = new RegExp(
      `(?<![\\p{L}\\p{N}])${escapeRegExp(name)}(?![\\p{L}\\p{N}])`,
      "giu",
    );
    redacted = redacted.replace(pattern, name.match(/^[\d +().-]+$/) ? "[telefone]" : "[nome]");
  }
  return redacted.replace(/\s+/g, " ").trim().slice(0, AI_EXCERPT_LIMIT);
}

/** Somente ambiguidade textual elegível à IA; exclusões e horários nunca são enviados. */
export function prepareAiBatch(chat: Chat, result: Result, rules: Rules): AiBatch {
  const candidates = result.people
    .filter((person) => person.category === "review" && person.reason === "Texto ambíguo")
    .flatMap((person) => person.evidence)
    .filter((evidence) => evidence.kind === "uncertain")
    .map((evidence) => evidence.message)
    .filter((message, index, all) => all.findIndex((item) => item.id === message.id) === index)
    .sort((a, b) => a.id - b.id);
  const authors = chat.messages.map((message) => message.author);
  return {
    correct: rules.correct.slice(0, 80),
    accepted: (rules.acceptedAliases ?? []).slice(0, 12).map((value) => value.slice(0, 80)),
    options: (rules.alternatives ?? []).slice(0, 12).map((value) => value.slice(0, 80)),
    items: candidates.slice(0, AI_BATCH_LIMIT).map((message) => ({
      id: `M${message.id}`,
      text: redactExcerpt(message.text, authors),
    })).filter((item) => item.text.length > 0),
    omitted: Math.max(0, candidates.length - AI_BATCH_LIMIT),
  };
}

function validSuggestions(value: unknown): AiSuggestion[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const suggestions: AiSuggestion[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const candidate = item as Record<string, unknown>;
    if (
      typeof candidate["id"] !== "string" ||
      !/^M\d+$/.test(candidate["id"]) ||
      seen.has(candidate["id"]) ||
      !["answer", "not_answer", "uncertain"].includes(String(candidate["classification"])) ||
      !(typeof candidate["answer"] === "string" || candidate["answer"] === null) ||
      typeof candidate["reason"] !== "string"
    ) continue;
    seen.add(candidate["id"]);
    suggestions.push({
      id: candidate["id"],
      classification: candidate["classification"] as AiClassification,
      answer: typeof candidate["answer"] === "string" ? candidate["answer"].slice(0, 120) : null,
      reason: candidate["reason"].slice(0, 200),
    });
  }
  return suggestions;
}

/**
 * A IA só remove conversa comum ou confirma a forma integral da resposta.
 * A elegibilidade final continua calculada pelas regras determinísticas.
 */
export function applyAiSuggestions(
  chat: Chat,
  result: Result,
  rules: Rules,
  rawSuggestions: unknown,
): Result {
  const allowed = new Map<string, Chat["messages"][number]>(
    result.people
      .filter((person) => person.category === "review" && person.reason === "Texto ambíguo")
      .flatMap((person) => person.evidence)
      .filter((evidence) => evidence.kind === "uncertain")
      .map((evidence) => [`M${evidence.message.id}`, evidence.message]),
  );
  const interpretations: Rules["aiInterpretations"] = {};
  for (const suggestion of validSuggestions(rawSuggestions)) {
    const message = allowed.get(suggestion.id);
    if (!message || suggestion.classification === "uncertain") continue;
    if (suggestion.classification === "not_answer") {
      interpretations[message.id] = { classification: "not_answer" };
      continue;
    }
    // Não aceitar uma alternativa inventada ou destacada de uma mensagem com várias opções.
    if (
      suggestion.answer !== null &&
      answerFormForAi(suggestion.answer) === answerFormForAi(message.text)
    ) {
      interpretations[message.id] = {
        classification: "answer",
        answer: suggestion.answer,
      };
    }
  }
  return analyze(chat, { ...rules, aiInterpretations: interpretations });
}
