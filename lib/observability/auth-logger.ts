type LogLevel = "info" | "warn" | "error";

type AuthLogContext = Record<string, string | number | boolean | null | undefined>;

function stableHash(value: string) {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

function toRedactedIdentifier(value: string | null | undefined) {
  if (!value) return "unknown";
  return `id_${stableHash(value)}`;
}

function writeLog(level: LogLevel, event: string, context: AuthLogContext = {}) {
  const payload = {
    level,
    event,
    timestamp: new Date().toISOString(),
    ...context,
  };
  const serialized = JSON.stringify(payload);
  if (level === "error") {
    console.error(serialized);
    return;
  }
  if (level === "warn") {
    console.warn(serialized);
    return;
  }
  console.log(serialized);
}

export function getSafeClientId(value: string | null | undefined) {
  return toRedactedIdentifier(value);
}

export function logAuthInfo(event: string, context?: AuthLogContext) {
  writeLog("info", event, context);
}

export function logAuthWarning(event: string, context?: AuthLogContext) {
  writeLog("warn", event, context);
}

export function logAuthError(event: string, error: unknown, context?: AuthLogContext) {
  const message =
    error instanceof Error ? error.message : typeof error === "string" ? error : "unknown";
  writeLog("error", event, {
    ...context,
    errorMessage: message,
  });
}
