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
  // Forgot / change password and Google's finish step (team decision 7 Dec 2026). Supabase is only reached by the server.
  forgotPassword: (email) => request("POST", "/api/password/forgot", { email }),
  resetPassword: (access_token, password) => request("POST", "/api/password/reset", { access_token, password }),
  changePassword: (currentPassword, newPassword) => request("POST", "/api/password/change", { currentPassword, newPassword }),
  googleFinish: (details) => request("POST", "/api/auth/google/finish", details),

  // Prompt 2-C screens. Routes from TRD §10; /api/logs, /api/moods, /api/settings and
  // /api/daily-prompt/dismiss are built in prompt 2-B, quest skip in 4-A.
  petName: (name) => request("POST", "/api/pet/name", { name }),
  log: (entry) => request("POST", "/api/logs", entry),
  mood: (checkIn) => request("POST", "/api/moods", checkIn),
  settings: (patch) => request("PATCH", "/api/settings", patch),
  skipQuest: (id) => request("POST", `/api/quests/${encodeURIComponent(id)}/skip`, {}),
  unskipQuest: (id) => request("POST", `/api/quests/${encodeURIComponent(id)}/unskip`, {}),
  dismissDailyPrompt: () => request("POST", "/api/daily-prompt/dismiss", {}),

  // Prompt 2-D. Demo Controls: the server refuses these (403) for real accounts. Each returns /api/me.
  demoStress: (value) => request("POST", "/api/demo/stress", { value }),
  demoFastForward: (jump) => request("POST", "/api/demo/fast-forward", jump), // { days } | { hours } | { to: "quiet_end" }
  demoReset: () => request("POST", "/api/demo/reset", {}),
  loadDemoWeek: () => request("POST", "/api/demo/load-week", {}),

  // Prompt 3-B. Chat (TRD §6.2): one checked reply per message, no streaming.
  chat: (text, last_try = false) => request("POST", "/api/chat", { text, last_try }),
  chatWarmup: () => request("POST", "/api/chat/warmup", {}),

  // Prompt 3-C. Memories (own only) and Ask BOBO (answers only from saved memories).
  memories: (path) => request("GET", path), // path from memory_rules.memoriesPath()
  memory: (id) => request("GET", `/api/memories/${encodeURIComponent(id)}`),
  saveMemory: (memory) => request("POST", "/api/memories", memory),
  updateMemory: (id, patch) => request("PATCH", `/api/memories/${encodeURIComponent(id)}`, patch),
  deleteMemory: (id) => request("DELETE", `/api/memories/${encodeURIComponent(id)}`, {}), // JSON body: state change
  ask: (text) => request("POST", "/api/ask", { text }),

  // Prompt 4-A. Reminder replies (S7 / S15): done | not_yet | later (minutes 15 / 30 / 60) | chat.
  respondReminder: (type, reply, minutes) =>
    request("POST", `/api/reminders/${encodeURIComponent(type)}/respond`, minutes ? { reply, minutes } : { reply }),
  // Watch "Send hug" on a friend nudge (TRD §8 POST /api/nudges; the Care Circle routes come in 4-D).
  sendHug: (to) => request("POST", "/api/nudges", { to, type: "hug" }),

  // Prompt 4-B. Body tab (own data; default = today) and the 1-tap stress check.
  body: (date) => request("GET", date ? `/api/body?date=${encodeURIComponent(date)}` : "/api/body"),
  report: (range = "week", date = null) => request("GET", `/api/report?range=${encodeURIComponent(range)}${date ? `&date=${encodeURIComponent(date)}` : ""}`),
  stressCheck: (answer) => request("POST", "/api/stress-check", { answer }),

  // Prompt 4-C. Faint / revive / new BOBO / Memorial / flowers (TRD §10); rest mode (built in 2-A).
  revive: () => request("POST", "/api/pet/revive", {}),
  newPet: (name, colour) => request("POST", "/api/pet/new", colour ? { name, colour } : { name }),
  restMode: (body) => request("POST", "/api/rest-mode", body),
  memorials: (user) => request("GET", user ? `/api/memorials?user=${encodeURIComponent(user)}` : "/api/memorials"),
  memorial: (id) => request("GET", `/api/memorials/${encodeURIComponent(id)}`),
  sendFlowers: (id) => request("POST", `/api/memorials/${encodeURIComponent(id)}/flowers`, {}),

  // Prompt 4-D. Care Circle (TRD §8): exact username search, requests, hugs / talk / hard-day, polling.
  searchUser: (username) => request("GET", `/api/users/search?username=${encodeURIComponent(username)}`),
  friends: () => request("GET", "/api/friends"),
  friendRequest: (username) => request("POST", "/api/friends/request", { username }),
  friendAccept: (id) => request("POST", "/api/friends/accept", { id }),
  friendDecline: (id) => request("POST", "/api/friends/decline", { id }),
  sendNudge: (to, type) => request("POST", "/api/nudges", { to, type }),
  hardDay: (usernames) => request("POST", "/api/nudges", { to: usernames, type: "hard_day" }), // only the ticked friends
  nudges: (since) => request("GET", since ? `/api/nudges?since=${encodeURIComponent(since)}` : "/api/nudges"),
  readNudge: (id) => request("POST", `/api/nudges/${encodeURIComponent(id)}/read`, {}),

  // Prompt 4-E. Life Replay (own data; default = the last 7 days) and the eye toggles per week.
  replay: (week) => request("GET", week ? `/api/replay?week=${encodeURIComponent(week)}` : "/api/replay"),
  replayHidden: (week, hidden) => request("PATCH", "/api/replay/hidden", { week, hidden }),

  // Prompt 5-A. Safety mode (no AI call) and the delete controls.
  safetyStart: () => request("POST", "/api/safety/start", {}),
  safetyResume: () => request("POST", "/api/safety/resume", {}),
  deleteData: (scope) => request("DELETE", `/api/data?scope=${encodeURIComponent(scope)}`, {}),

  // UI/UX sync (3 Dec, TRD §10 "Added 3 Dec").
  undoLog: (id) => request("DELETE", `/api/logs/${encodeURIComponent(id)}`, {}),
  bodyRange: (range, date) =>
    request("GET", `/api/body?range=${encodeURIComponent(range)}${date ? `&date=${encodeURIComponent(date)}` : ""}`),
  agenda: (date) => request("GET", `/api/agenda?date=${encodeURIComponent(date)}`), // Body → Month's selected day
  detected: () => request("GET", "/api/detected"),
  actOnDetected: (id, action) => request("POST", `/api/detected/${encodeURIComponent(id)}`, { action }),
  devices: () => request("GET", "/api/devices"),
  patchDevices: (data) => request("PATCH", "/api/devices", { data }),
  connectDevices: () => request("PATCH", "/api/devices", { connected: true }),
  disconnectDevices: () => request("POST", "/api/devices/disconnect", {}),
  watchToken: () => request("POST", "/api/devices/watch-token", {}),
  watch: () => request("GET", "/api/watch"),
  profile: () => request("GET", "/api/profile"),
  patchProfile: (patch) => request("PATCH", "/api/profile", patch),
  newFriendCode: () => request("POST", "/api/me/friend-code", {}),
  friendByCode: (code) => request("POST", "/api/friends/request", { code }),
  friendGarden: (username) => request("GET", `/api/friends/${encodeURIComponent(username)}/garden`),
  removeFriend: (username) => request("DELETE", `/api/friends/${encodeURIComponent(username)}`, {}), // Remove friend (7 Dec); JSON body: state change
  friendSettings: (username, patch) => request("PATCH", `/api/friends/${encodeURIComponent(username)}/settings`, patch), // "⋯" sheet (7 Dec)
  // Friend chat (4 Dec): only the two friends read it.
  friendMessages: (username) => request("GET", `/api/friends/${encodeURIComponent(username)}/messages`),
  sendFriendMessage: (username, text) => request("POST", `/api/friends/${encodeURIComponent(username)}/messages`, { text }),
  memorialGarden: (user) =>
    request("GET", user ? `/api/memorials/garden?user=${encodeURIComponent(user)}` : "/api/memorials/garden"),
  setFeatured: (featured_id) => request("PATCH", "/api/memorials/garden", { featured_id }),
  recap: (week) => request("GET", week ? `/api/recap?week=${encodeURIComponent(week)}` : "/api/recap"),
  reminders: () => request("GET", "/api/reminders"),
  patchReminder: (type, patch) => request("PATCH", `/api/reminders/${encodeURIComponent(type)}`, patch),
  addReminder: (label, date, time) => request("POST", "/api/reminders", { label, date, time }), // one-time (5 Dec)
  deleteCustomReminder: (id) => request("DELETE", `/api/reminders/custom/${encodeURIComponent(id)}`, {}),
  respondCustom: (id, reply, minutes) => request("POST", `/api/reminders/custom/${encodeURIComponent(id)}/respond`, minutes ? { reply, minutes } : { reply }),
};
