// SPDX-License-Identifier: MIT
// Entry program for make.fun bounty boost-x-daily-20261221-2000,
// written for this edition on 22 December 2026.
//
// The scored artifact is POSTS.json: the addresses of four quote posts
// on X from @pumamentari, each quoting a different pool post of
// @makefunai and carrying the play code makefun-poppy-yodel-pasta.
// This program's only job is to validate that list's shape and copy it
// byte-for-byte into the output directory, so the grader reads exactly
// what was committed. Standard library only; no network, no clock, no
// randomness, so repeated runs produce identical bytes.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ENTRY_NAME = "boost-x-daily-20261221-2000";

const botDir: string = process.env.MAKEFUN_BOT_DIR ?? ".";
const outputDir: string = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

let raw: Buffer;
try {
  raw = readFileSync(join(botDir, "POSTS.json"));
} catch (cause) {
  throw new Error(
    `cannot read POSTS.json in bot directory ${botDir}: ${String(cause)}`,
  );
}

let parsed: unknown;
try {
  parsed = JSON.parse(raw.toString("utf8"));
} catch (cause) {
  throw new Error(`POSTS.json is not valid JSON: ${String(cause)}`);
}

const posts: unknown =
  parsed !== null && typeof parsed === "object"
    ? (parsed as { posts?: unknown }).posts
    : undefined;

if (!Array.isArray(posts) || posts.length < 1 || posts.length > 4) {
  throw new Error("POSTS.json must list between 1 and 4 post addresses");
}

const addressPattern =
  /^https:\/\/(www\.|mobile\.)?(x\.com|twitter\.com)\/[A-Za-z0-9_]+\/status\/[0-9]+$/;
const seenIds = new Set<string>();
let account: string | undefined;

for (const post of posts) {
  if (typeof post !== "string" || !addressPattern.test(post)) {
    throw new Error(`not an X post address: ${String(post)}`);
  }
  const id: string = post.slice(post.lastIndexOf("/") + 1);
  // X status ids are plain decimal snowflakes: no leading zero, and
  // far shorter than the address pattern alone would allow.
  if (id.length > 25 || (id.length > 1 && id.startsWith("0"))) {
    throw new Error(`implausible X status id in POSTS.json: ${id}`);
  }
  if (seenIds.has(id)) {
    throw new Error(`duplicate post id in POSTS.json: ${id}`);
  }
  seenIds.add(id);
  // All named posts must come from one X account; a mixed list would
  // be refused at the gate, so fail loudly here instead.
  const handle: string = post.split("/")[3].toLowerCase();
  if (account === undefined) {
    account = handle;
  } else if (handle !== account) {
    throw new Error(`POSTS.json mixes X accounts: ${account} and ${handle}`);
  }
}

mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, "POSTS.json"), raw);
console.log(`${ENTRY_NAME}: wrote ${posts.length} post addresses for @${account}`);
