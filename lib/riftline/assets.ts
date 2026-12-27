declare const RIFT_FILES: Record<string, string> | undefined

export function asset(name: string) {
  return typeof RIFT_FILES === "undefined" ? "./"+name : RIFT_FILES[name]
}
