type SupabaseEnv = {
  url: string;
  anonKey: string;
};

type AppRuntimeEnv = {
  siteUrl: string;
  supabase: SupabaseEnv;
};

let cachedEnv: AppRuntimeEnv | null = null;

function readEnv(name: string) {
  return process.env[name]?.trim() ?? "";
}

function isPlaceholder(value: string) {
  return /^(YOUR_|CHANGE_ME|REPLACE_ME)/i.test(value);
}

function parseHttpsOrigin(value: string, name: string) {
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      throw new Error(`${name} must use http or https.`);
    }
    return parsed.origin;
  } catch {
    throw new Error(`${name} must be a valid absolute URL.`);
  }
}

function validateSupabaseUrl(value: string) {
  const origin = parseHttpsOrigin(value, "NEXT_PUBLIC_SUPABASE_URL");
  const hostname = new URL(origin).hostname;
  if (!hostname.endsWith(".supabase.co")) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL must point to your Supabase project host.");
  }
  return origin;
}

function validateAnonKey(value: string) {
  if (!value) {
    throw new Error("NEXT_PUBLIC_SUPABASE_ANON_KEY is required.");
  }
  if (isPlaceholder(value) || value.length < 20) {
    throw new Error("NEXT_PUBLIC_SUPABASE_ANON_KEY appears invalid. Use your real anon key.");
  }
  return value;
}

function loadRuntimeEnv(): AppRuntimeEnv {
  const siteUrlRaw = readEnv("NEXT_PUBLIC_SITE_URL");
  const supabaseUrlRaw = readEnv("NEXT_PUBLIC_SUPABASE_URL");
  const supabaseAnonRaw = readEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY");

  if (!siteUrlRaw) {
    throw new Error("NEXT_PUBLIC_SITE_URL is required.");
  }
  if (!supabaseUrlRaw) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL is required.");
  }

  return {
    siteUrl: parseHttpsOrigin(siteUrlRaw, "NEXT_PUBLIC_SITE_URL"),
    supabase: {
      url: validateSupabaseUrl(supabaseUrlRaw),
      anonKey: validateAnonKey(supabaseAnonRaw),
    },
  };
}

export function getAppRuntimeEnv(): AppRuntimeEnv {
  if (!cachedEnv) {
    cachedEnv = loadRuntimeEnv();
  }
  return cachedEnv;
}

export function getSupabaseEnv(): SupabaseEnv {
  return getAppRuntimeEnv().supabase;
}

export function getSiteUrl() {
  return getAppRuntimeEnv().siteUrl;
}

export function __resetEnvCacheForTests() {
  cachedEnv = null;
}
