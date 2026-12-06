import { chmodSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { TextDecoder } from "node:util";

try {
  const bytes = readFileSync(new URL("./line.txt", import.meta.url));
  const source = new TextDecoder("utf-8", {
    fatal: true,
    ignoreBOM: true,
  }).decode(bytes);
  const line = source.slice(0, -1);

  if (!source.endsWith("\n") || source.endsWith("\n\n")) {
    throw new Error("line.txt must end with exactly one LF.");
  }

  if (line.trim().length === 0) {
    throw new Error("line.txt must contain a non-whitespace prediction.");
  }

  const codePointCount = [...line].length;

  if (codePointCount > 180) {
    throw new Error(
      `line.txt contains ${codePointCount} Unicode code points; the maximum is 180.`,
    );
  }

  if (/[\p{Cc}\p{Cf}\u2028\u2029]/u.test(line)) {
    throw new Error(
      "line.txt must be a single line without control, formatting, or line-separator characters.",
    );
  }

  const outputDirectory = process.env.MAKEFUN_OUTPUT_DIR;

  if (outputDirectory !== undefined) {
    if (outputDirectory.length === 0) {
      throw new Error("MAKEFUN_OUTPUT_DIR is empty; supply an existing directory.");
    }

    if (!statSync(outputDirectory).isDirectory()) {
      throw new Error("MAKEFUN_OUTPUT_DIR must name an existing directory.");
    }

    const artifact = join(outputDirectory, "entry.txt");
    writeFileSync(artifact, bytes, { mode: 0o644 });
    chmodSync(artifact, 0o644);
  }

  process.stdout.write(bytes);
} catch (failure) {
  const detail = failure instanceof Error ? failure.message : String(failure);
  process.stderr.write(`Cannot produce entry.txt: ${detail}\n`);
  process.exitCode = 1;
}
