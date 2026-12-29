export function formatEventTitle(title: string) {
  return title.replace(/^\[Mẫu\]\s*/u, "");
}

export function isSampleEvent(id: string, title: string) {
  return id.startsWith("sample-") || title.startsWith("[Mẫu]");
}
