export const API_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "http://localhost:4000";

export const API_V1 = `${API_URL}/api/v1`;
export const API_V2 = `${API_URL}/api/v2`;
