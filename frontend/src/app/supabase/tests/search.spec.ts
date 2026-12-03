import { namePattern } from '../services/search';

describe('namePattern', () => {
  it('liefert null ohne Suchtext', () => {
    expect(namePattern(undefined)).toBeNull();
    expect(namePattern('')).toBeNull();
    expect(namePattern('   ')).toBeNull();
  });

  it('trimmt und sucht als Teilstring', () => {
    expect(namePattern(' Jacke ')).toBe('%Jacke%');
  });

  it('escaped Platzhalter, damit sie wörtlich gesucht werden', () => {
    expect(namePattern('50%_off\\')).toBe('%50\\%\\_off\\\\%');
  });
});
