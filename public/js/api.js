export class ApiError extends Error {
  constructor(message, { field, status } = {}) {
    super(message);
    this.field = field;
    this.status = status;
  }
}

async function request(method, url, body) {
  let res;
  try {
    res = await fetch(url, {
      method,
      credentials: "same-origin",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError("Can't reach BOBO right now. Check your connection and try again.");
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(data.error || "Something went wrong. Please try again.", {
      field: data.field,
      status: res.status,
    });
  }
  return data;
}

export const api = {
  me: () => request("GET", "/api/me"),
  signUp: (details) => request("POST", "/api/signup", details),
  signIn: (details) => request("POST", "/api/signin", details),
  signOut: () => request("POST", "/api/signout", {}),
  demoLogin: (slot) => request("POST", "/api/demo-login", { slot }),
};
