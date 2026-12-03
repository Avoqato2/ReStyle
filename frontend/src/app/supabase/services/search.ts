// Baut aus einem Suchtext ein ilike-Muster für eine Teilstring-Suche.
// Leerer Suchtext → null (kein Filter). \, % und _ werden escaped, damit sie wörtlich gesucht werden.
// PostgREST wandelt * in % um: * wirkt deshalb weiterhin als Platzhalter.
export function namePattern(search: string | undefined): string | null {
  const term = search?.trim();
  if (!term) {
    return null;
  }
  return `%${term.replace(/[\\%_]/g, '\\$&')}%`;
}
