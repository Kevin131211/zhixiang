/**
 * 用 fetch 发起 POST SSE 请求并解析 event: / data: 行。
 * EventSource 不支持自定义请求体，所以手写。
 */

export interface SSEHandlers {
  onEvent: (event: string, data: any) => void;
  signal?: AbortSignal;
}

export async function postSSE(
  url: string,
  body: unknown,
  handlers: SSEHandlers
): Promise<void> {
  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
    },
    body: JSON.stringify(body),
    signal: handlers.signal,
  });

  if (!resp.ok || !resp.body) {
    let detail = `HTTP ${resp.status}`;
    try {
      const txt = await resp.text();
      if (txt) detail += `: ${txt}`;
    } catch {
      /* ignore */
    }
    throw new Error(detail);
  }

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      let idx: number;
      // 处理以 \n\n 分隔的事件块
      while ((idx = buffer.indexOf('\n\n')) >= 0) {
        const rawEvent = buffer.slice(0, idx);
        buffer = buffer.slice(idx + 2);

        let eventName = 'message';
        const dataLines: string[] = [];
        for (const line of rawEvent.split('\n')) {
          if (line.startsWith(':')) continue; // comment / heartbeat
          if (line.startsWith('event:')) {
            eventName = line.slice(6).trim();
          } else if (line.startsWith('data:')) {
            dataLines.push(line.slice(5).trim());
          }
        }
        if (dataLines.length === 0) continue;
        const raw = dataLines.join('\n');
        let parsed: any = raw;
        try {
          parsed = JSON.parse(raw);
        } catch {
          /* keep raw */
        }
        handlers.onEvent(eventName, parsed);
      }
    }
  } finally {
    reader.releaseLock();
  }
}
