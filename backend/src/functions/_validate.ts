export function validateRequired(event: any, fields: string[]): string | null {
  for (const field of fields) {
    if (event[field] === undefined || event[field] === null) return `${field} is required`;
  }
  return null;
}
