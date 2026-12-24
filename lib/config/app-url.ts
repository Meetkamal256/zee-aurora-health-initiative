import "server-only";

/**
 * Returns the public application URL.
 *
 * APP_URL should contain the application origin without a trailing slash.
 * Example: http://localhost:3000
 */
export function getAppUrl(): string {
  const appUrl = process.env.APP_URL?.trim();
  
  if (!appUrl) {
    throw new Error("APP_URL environment variable is not configured.");
  }
  
  try {
    const url = new URL(appUrl);
    
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      throw new Error("APP_URL must use HTTP or HTTPS.");
    }
    
    return url.origin;
  } catch {
    throw new Error("APP_URL must be a valid HTTP or HTTPS URL.");
  }
}
