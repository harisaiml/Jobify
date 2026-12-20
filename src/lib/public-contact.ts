const EXAMPLE_EMAIL = "hello@example.com";

export function getPublicContactEmail(): string | null {
  const value = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim();
  if (!value || value.toLowerCase() === EXAMPLE_EMAIL) return null;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? value : null;
}
