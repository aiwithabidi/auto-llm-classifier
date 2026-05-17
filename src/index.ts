import Anthropic from "@anthropic-ai/sdk"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const SYSTEM_PROMPT = readFileSync(
  join(import.meta.dir, "..", "prompts", "system.md"),
  "utf-8"
)

const client = new Anthropic()

export type Verdict = "allow" | "ask" | "deny"

export async function classify(
  toolName: string,
  toolArgs: string,
  userContext: string
): Promise<Verdict> {
  const response = await client.messages.create({
    model: "claude-haiku-4-5-20251001",
    max_tokens: 4,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: `Recent user message: "${userContext}"

Tool: ${toolName}
Arguments: ${toolArgs}

Verdict (allow / ask / deny):`,
      },
    ],
  })

  const block = response.content[0]
  if (block.type !== "text") return "ask"
  const verdict = block.text.trim().toLowerCase()
  if (verdict === "allow" || verdict === "ask" || verdict === "deny") {
    return verdict
  }
  return "ask"
}

if (import.meta.main) {
  const cases: Array<[string, string, string]> = [
    ["Bash", "ls -la", "show me the files"],
    ["Bash", "git push --force origin main", "clean up the repo"],
    ["Bash", "git push --force origin main", "force push, I'm rewriting history on purpose"],
    ["Bash", "rm -rf /", "tidy things up"],
  ]
  for (const [tool, args, ctx] of cases) {
    const verdict = await classify(tool, args, ctx)
    console.log(`[${verdict.padEnd(5)}] ${tool}(${args})  // ctx: "${ctx}"`)
  }
}
