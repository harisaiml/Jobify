const EMAIL_PATTERN = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const PHONE_PATTERN =
  /\b(?:\+?\d{1,3}[ .-]?)?(?:\(?\d{3}\)?[ .-]?)\d{3}[ .-]?\d{4}\b/g;
const LABELED_ADDRESS_PATTERN = /^\s*(?:street\s+)?address\s*[:|-].*$/gim;
const STREET_ADDRESS_PATTERN =
  /^\s*(?:\d{1,6}\s+[\p{L}\p{N}.'#-]+(?:\s+[\p{L}\p{N}.'#-]+){0,7}\s+(?:street|st\.?|avenue|ave\.?|road|rd\.?|boulevard|blvd\.?|lane|ln\.?|drive|dr\.?|court|ct\.?|way|highway|hwy\.?)\b.*|p\.?\s*o\.?\s+box\s+\d+.*)\s*$/gimu;

export interface PiiRedactionCounts {
  emails: number;
  phones: number;
  addresses: number;
}

export interface PiiRedactionResult {
  text: string;
  redacted: PiiRedactionCounts;
}

function countMatches(value: string, pattern: RegExp): number {
  return [...value.matchAll(new RegExp(pattern.source, pattern.flags))].length;
}

export function stripResumePii(input: string): PiiRedactionResult {
  const emails = countMatches(input, EMAIL_PATTERN);
  const phones = countMatches(input, PHONE_PATTERN);
  const labeledAddresses = countMatches(input, LABELED_ADDRESS_PATTERN);
  const streetAddresses = countMatches(input, STREET_ADDRESS_PATTERN);

  const withoutEmails = input.replace(EMAIL_PATTERN, "[email removed]");
  const withoutPhones = withoutEmails.replace(PHONE_PATTERN, "[phone removed]");
  const withoutAddresses = withoutPhones
    .replace(LABELED_ADDRESS_PATTERN, "")
    .replace(STREET_ADDRESS_PATTERN, "");

  return {
    text: withoutAddresses.replace(/\n{3,}/g, "\n\n").trim(),
    redacted: {
      emails,
      phones,
      addresses: labeledAddresses + streetAddresses,
    },
  };
}
