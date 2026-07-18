import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? sourceFiles(path) : [path];
  });
}

describe("repository quality gates", () => {
  it("keeps React and hook modules focused enough to review safely", () => {
    const oversized = sourceFiles("app")
      .filter((file) => /\.(ts|tsx)$/.test(file))
      .map((file) => ({
        file,
        lines: readFileSync(file, "utf8").split(/\r?\n/).length,
      }))
      .filter(({ lines }) => lines > 350);

    expect(oversized).toEqual([]);
  });

  it("keeps the application shell free of role and media implementations", () => {
    const shell = readFileSync("app/one-venue-app.tsx", "utf8");

    expect(shell).not.toContain("getUserMedia");
    expect(shell).not.toContain("MediaRecorder");
    expect(shell).not.toContain("function FanSurface");
    expect(shell).not.toContain("LegacyAssistantPanel");
  });

  it("uses the native Vercel Next.js runtime without stale platform adapters", () => {
    const packageJson = readFileSync("package.json", "utf8");
    const nextConfig = readFileSync("next.config.ts", "utf8");

    expect(packageJson).toContain('"build": "next build"');
    expect(`${packageJson}\n${nextConfig}`).not.toMatch(
      /vinext|wrangler|@cloudflare/i,
    );
  });

  it("documents the evaluated challenge capabilities and safety boundary", () => {
    const readme = readFileSync("README.md", "utf8");
    const architecture = readFileSync("docs/ARCHITECTURE.md", "utf8");
    const evidence = `${readme}\n${architecture}`;

    for (const capability of [
      "navigation",
      "crowd management",
      "transportation",
      "accessibility",
      "multilingual",
      "operational intelligence",
      "real-time decision support",
      "GenAI",
      "human approvals",
      "sustainability",
    ]) {
      expect(evidence.toLowerCase()).toContain(capability.toLowerCase());
    }
  });
});
