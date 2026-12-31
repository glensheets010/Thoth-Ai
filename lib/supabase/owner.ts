export function isOwnerEmail(email: string | undefined): boolean {
  const ownerEmail = process.env.THOTH_OWNER_EMAIL?.trim().toLowerCase();
  return Boolean(ownerEmail && email?.trim().toLowerCase() === ownerEmail);
}
