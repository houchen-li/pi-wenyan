// Adds wenyan.md to the system prompt as a section, and has compaction and branch summaries written in Classical Chinese as well.
// Applies to every model. Some Claude models may refuse to answer because of it; see the README.
import { readFileSync } from "node:fs";
import { compact, type ExtensionAPI } from "@earendil-works/pi-coding-agent";

const SUMMARY = "標題依式不改；其文以先秦兩漢文言、繁體書之。路徑、識別名、數、錯誤之文用原文；未竟之事、用戶之命，毋漏。";
const REMINDER = "內思以文言，首字書「今」。";

export default function (pi: ExtensionAPI) {
  const prompt = readFileSync(new URL("../wenyan.md", import.meta.url), "utf8").trim();
  const withSummary = (instructions?: string) => [instructions, SUMMARY].filter(Boolean).join("\n");

  // Subagent sessions load extensions too, so this also applies to them.
  pi.on("before_agent_start", (event) => {
    event.systemPromptOptions.sections.wenyan = prompt;
  });

  // A session that starts thinking in English mostly stays in English, so a reminder follows every user message.
  // It is added to the request only, not stored: pi treats a stored extension message as the start of a turn, and a
  // compaction that splits the turn would then record the reminder as the user's request.
  pi.on("context", (event) => {
    const messages: typeof event.messages = [];
    for (const message of event.messages) {
      messages.push(message);
      if (message.role === "user") messages.push({ role: "user", content: [{ type: "text", text: REMINDER }], timestamp: 0 });
    }
    return { messages };
  });

  // Extensions cannot change only the summary prompt (earendil-works/pi#11406), so call pi's own compact() with one more instruction.
  // If it throws, pi falls back to its default compaction.
  pi.on("session_before_compact", async ({ preparation, branchEntries, customInstructions, signal }, ctx) => {
    if (!ctx.model) return;
    // pi does not carry over the file lists of a compaction made by an extension, so restore them here.
    const details = branchEntries.findLast((entry) => entry.type === "compaction")?.details as
      | { readFiles?: string[]; modifiedFiles?: string[] }
      | undefined;
    for (const path of details?.readFiles ?? []) preparation.fileOps.read.add(path);
    for (const path of details?.modifiedFiles ?? []) preparation.fileOps.edited.add(path);

    const stream = (...args: Parameters<typeof ctx.modelRegistry.streamSimple>) => ctx.modelRegistry.streamSimple(...args);
    // The user's retry settings over pi's defaults: without a policy, compact() gives up on the first rate limit.
    const retry = { enabled: true, maxRetries: 3, baseDelayMs: 2000, ...pi.getSettings().retry };
    const compaction = await compact(preparation, ctx.model, undefined, undefined, withSummary(customInstructions), signal, ctx.thinkingLevel, stream, undefined, retry);
    return { compaction };
  });

  // The summary of the branch left behind with /tree
  pi.on("session_before_tree", ({ preparation }) => {
    if (preparation.userWantsSummary) return { customInstructions: withSummary(preparation.customInstructions) };
  });
}
