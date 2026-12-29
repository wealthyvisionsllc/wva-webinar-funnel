export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function isTestEmail(email: string) {
  const normalized = normalizeEmail(email);
  return (
    normalized === "wealthwithabel@gmail.com" ||
    normalized === "wealthyvisionsllc@gmail.com" ||
    normalized.startsWith("wealthwithabel+") ||
    normalized.startsWith("wealthyvisionsllc+")
  );
}
