import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

export const AUTO_CONTINUE_CUSTOM_TYPE = "pi-error-auto:resume";

export function isAutoContinueMarker(message: unknown): boolean {
  if (!message || typeof message !== "object") return false;
  const candidate = message as { role?: unknown; customType?: unknown };
  return candidate.role === "custom" && candidate.customType === AUTO_CONTINUE_CUSTOM_TYPE;
}

export function registerInvisibleContinuation(pi: ExtensionAPI): void {
  pi.on("context", (event) => {
    // Keep every marker at its original index and never mutate message objects in place
    // (Pi-Bolt 1.4.9 read-only messages contract). Already-empty markers return undefined so
    // Pi keeps exact message identities and skips restoreSystemMessages().
    let next: typeof event.messages | undefined;
    for (let i = 0; i < event.messages.length; i++) {
      const message = event.messages[i];
      if (!isAutoContinueMarker(message) || message.role !== "custom") continue;
      if (Array.isArray(message.content) && message.content.length === 0) continue;
      next ??= event.messages.slice();
      next[i] = { ...message, content: [] };
    }
    return next ? { messages: next } : undefined;
  });
}

export function sendInvisibleContinue(pi: Pick<ExtensionAPI, "sendMessage">): void {
  pi.sendMessage(
    {
      customType: AUTO_CONTINUE_CUSTOM_TYPE,
      content: [],
      display: false,
      details: undefined,
    },
    {
      triggerTurn: true,
      deliverAs: "followUp",
    },
  );
}
