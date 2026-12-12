import { createHash, randomUUID } from "node:crypto";
import { readFile, rename, rm, writeFile } from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import { dirname, join } from "node:path";
import type { Plugin } from "vite";
import { decodeVocabularyFile, encodeVocabularyFile, vocabularyEndpoint } from "../src/database/vocabularyFile.ts";
import { defaultColors, exampleWords } from "../src/models/vocabulary.ts";

const fileName = "vocabulary.json";
const loopback = /^(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?$/i;

class RequestError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

function etag(text: string): string {
  return `"${createHash("sha256").update(text).digest("hex")}"`;
}

function respond(res: ServerResponse, status: number, json?: string, revision?: string) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Tolef-Storage", "file");
  if (revision) res.setHeader("ETag", revision);
  if (json !== undefined) res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.writeHead(status).end(json);
}

async function readBody(req: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk);
  return Buffer.concat(chunks).toString("utf8");
}

export async function createVocabularyHandler(file: string) {
  try {
    await writeFile(file, encodeVocabularyFile({ words: exampleWords, colors: defaultColors }), { flag: "wx", mode: 0o600 });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
  }

  let writes = Promise.resolve();

  async function readCurrent() {
    try {
      const text = await readFile(file, "utf8");
      const data = decodeVocabularyFile(text);
      return { text: encodeVocabularyFile(data), revision: etag(text) };
    } catch (error) {
      const detail = error instanceof Error ? error.message : "";
      throw new RequestError(422, `无法读取 ${fileName}。 ${detail}`);
    }
  }

  async function save(text: string, expected: string | undefined) {
    let data;
    try {
      data = decodeVocabularyFile(text);
    } catch {
      throw new RequestError(422, "词表文件格式有误，保存已取消。");
    }
    const contents = encodeVocabularyFile(data);
    const temp = join(dirname(file), `.vocabulary-${randomUUID()}.tmp`);
    try {
      await writeFile(temp, contents, { flag: "wx", mode: 0o600 });
      const current = await readCurrent();
      if (current.revision !== expected) {
        throw new RequestError(412, "词表刚刚被修改，请核对最新内容后再保存。");
      }
      await rename(temp, file);
      return { text: contents, revision: etag(contents) };
    } finally {
      await rm(temp, { force: true });
    }
  }

  return async function handleVocabulary(req: IncomingMessage, res: ServerResponse) {
    try {
      const host = req.headers.host ?? "";
      if (!loopback.test(host) || (req.headers.origin && req.headers.origin !== `http://${host}`)) {
        throw new RequestError(403, "共享词表只接受本机应用的请求。");
      }
      if (req.method === "GET") {
        const current = await readCurrent();
        if (req.headers["if-none-match"] === current.revision) {
          respond(res, 304, undefined, current.revision);
        } else {
          respond(res, 200, current.text, current.revision);
        }
      } else if (req.method === "PUT") {
        if (!req.headers["content-type"]?.startsWith("application/json")) {
          throw new RequestError(415, "词表保存需要 JSON 数据。");
        }
        const text = await readBody(req);
        const written = writes.then(() => save(text, req.headers["if-match"]));
        writes = written.then(() => undefined, () => undefined);
        const current = await written;
        respond(res, 200, current.text, current.revision);
      } else {
        res.setHeader("Allow", "GET, PUT");
        throw new RequestError(405, "此词表接口只接受读取和保存。");
      }
    } catch (error) {
      const detail = error instanceof RequestError ? error : new RequestError(500, "词表文件暂时无法保存。");
      respond(res, detail.status, JSON.stringify({ message: detail.message }));
    }
  };
}

export function sharedVocabularyPlugin(): Plugin {
  return {
    name: "lexifill-shared-vocabulary",
    async configureServer(server) {
      const handler = await createVocabularyHandler(join(server.config.root, fileName));
      server.middlewares.use(vocabularyEndpoint, (req, res) => { void handler(req, res); });
    },
    async configurePreviewServer(server) {
      const handler = await createVocabularyHandler(join(server.config.root, fileName));
      server.middlewares.use(vocabularyEndpoint, (req, res) => { void handler(req, res); });
    },
  };
}
