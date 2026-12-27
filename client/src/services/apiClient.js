import { config } from "../utils/config";

export class ApiError extends Error {
  constructor(message, status, errors = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

export async function apiRequest(path, { method = "GET", body, params, headers = {} } = {}) {
  let url = `${config.apiBaseUrl}${path}`;

  if (params) {
    const searchParams = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== "") {
        searchParams.set(key, String(value));
      }
    }
    const queryString = searchParams.toString();
    if (queryString) {
      url += `${url.includes("?") ? "&" : "?"}${queryString}`;
    }
  }

  // Files are sent as they are, everything else as JSON
  const isFile = body instanceof Blob;
  const requestOptions = {
    method,
    credentials: "include",
    headers: {
      ...(body !== undefined ? { "Content-Type": isFile ? body.type : "application/json" } : {}),
      ...headers,
    },
    ...(body !== undefined ? { body: isFile ? body : JSON.stringify(body) } : {}),
  };

  const response = await fetch(url, requestOptions);
  let data;

  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message =
      data?.message ||
      (response.status === 429
        ? "Too many requests, please try again later."
        : "An unexpected error occurred.");
    const fieldErrors = Array.isArray(data?.errors) ? data.errors : [];
    throw new ApiError(message, response.status, fieldErrors);
  }

  return data;
}
