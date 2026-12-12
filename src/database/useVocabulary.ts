import { useCallback, useEffect, useRef, useState } from "react";
import { loadVocabulary, saveVocabulary, vocabularyKey, type StorageStatus, type VocabularyData } from "./db.ts";
import { readSharedCache, readSharedVocabulary, writeSharedCache, writeSharedVocabulary } from "./shared.ts";

interface Snapshot {
  data: VocabularyData;
  status: StorageStatus | "connecting" | "shared" | "shared-error";
  revision?: string;
  detail?: string;
}

const loopbackHosts = ["127.0.0.1", "localhost", "[::1]"];

export function useVocabulary() {
  const key = vocabularyKey(location.href);
  const cacheKey = `${key}:shared-cache`;
  const isLocal = loopbackHosts.includes(location.hostname);
  const [snapshot, setSnapshot] = useState<Snapshot>(() => {
    const previous = loadVocabulary(key);
    if (!isLocal) return previous;
    const cached = readSharedCache(cacheKey);
    return cached ? { ...cached, status: "connecting" } : { data: previous.data, status: "connecting" };
  });
  const [listVersion, setListVersion] = useState(0);
  const current = useRef(snapshot);
  const writes = useRef(Promise.resolve());
  const writeVersion = useRef(0);
  const writing = useRef(false);

  const apply = useCallback((next: Snapshot) => {
    if (JSON.stringify(next.data.words) !== JSON.stringify(current.current.data.words)) {
      setListVersion(value => value + 1);
    }
    current.current = next;
    setSnapshot(next);
  }, []);

  useEffect(() => {
    let closed = false;
    let reading = false;
    let supported = isLocal;

    async function refresh() {
      if (!supported || reading || writing.current) return;
      reading = true;
      const cycle = writeVersion.current;
      try {
        const shared = await readSharedVocabulary(current.current.revision);
        if (closed || cycle !== writeVersion.current) return;
        if (shared === "unchanged") {
          if (current.current.status !== "shared") apply({ ...current.current, status: "shared", detail: undefined });
        } else if (shared) {
          writeSharedCache(cacheKey, shared);
          apply({ ...shared, status: "shared" });
        } else if (!current.current.revision) {
          supported = false;
          apply(loadVocabulary(key));
        } else {
          apply({ ...current.current, status: "shared-error", detail: "本机词表服务暂不可用。" });
        }
      } catch (error) {
        if (!closed && cycle === writeVersion.current) {
          const detail = error instanceof Error ? error.message : "本机词表服务暂不可用。";
          apply({ ...current.current, status: "shared-error", detail });
        }
      } finally {
        reading = false;
      }
    }

    function onStorage(event: StorageEvent) {
      if (!supported && (event.key === key || event.key === null)) apply(loadVocabulary(key));
    }

    void refresh();
    const timer = isLocal ? window.setInterval(refresh, 1000) : undefined;
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", onStorage);
    return () => {
      closed = true;
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("storage", onStorage);
    };
  }, [apply, cacheKey, isLocal, key]);

  function change(update: (data: VocabularyData) => VocabularyData): Promise<void> {
    const write = writes.current.then(async () => {
      const latest = current.current;
      if (latest.status === "connecting" || latest.status === "shared-error") {
        throw new Error(latest.detail ?? "请等待共享词表连接后再保存。");
      }
      const data = update(latest.data);
      if (data === latest.data) return;
      if (latest.status === "shared" && latest.revision) {
        writing.current = true;
        writeVersion.current += 1;
        try {
          const written = await writeSharedVocabulary(data, latest.revision);
          writeSharedCache(cacheKey, written);
          apply({ ...written, status: "shared" });
        } finally {
          writing.current = false;
        }
      } else {
        apply({ data, status: saveVocabulary(key, data) });
      }
    });
    writes.current = write.catch(() => {});
    return write;
  }

  return { snapshot, listVersion, change };
}
