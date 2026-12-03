import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AuthService } from './services/auth/auth.service';
import { SUPABASE_CLIENT } from './supabase.client';
import { environment } from '../../environments/environment';
import { GarmentService } from './services/garment.service';
import { OutfitService } from './services/outfit.service';
import { ProfileService } from './services/profile.service';

describe.skipIf(process.env['CI'])('Supabase integration', () => {
  let authService: AuthService;
  let garmentService: GarmentService;
  let outfitService: OutfitService;

  // Für jeden Testlauf wird eine neue E-Mail-Adresse verwendet.
  const testUser = {
    email: `integration-${Date.now()}@test.local`,
    password: 'password123',
  };
  // Offizielles hCaptcha-Testtoken. Gilt nur, wenn lokal SUPABASE_AUTH_CAPTCHA_SECRET
  // das Test-Secret 0x0000000000000000000000000000000000000000 ist (danach supabase stop && start).
  const CAPTCHA_TOKEN = '10000000-aaaa-bbbb-cccc-000000000001';
  const passwordPlaceholder = '<password>';
  // Lokales Testpostfach der Supabase-CLI
  const MAILPIT_URL = 'http://127.0.0.1:54324';

  // Diese IDs werden während der Testvorbereitung erzeugt und danach verwendet.
  let testGarmentId: string;
  let testOutfitId: string;

  beforeAll(async () => {
    // TestBed erstellt die Services wie Angular sie auch in der App
    // per Dependency Injection erstellen würde.
    // signOut() navigiert zum Login; die Route fängt das ab, bis es die Auth-Screens gibt.
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: '**', children: [] }])] });
    authService = TestBed.inject(AuthService);
    garmentService = TestBed.inject(GarmentService);
    outfitService = TestBed.inject(OutfitService);

    // Der Test startet mit einem echten neuen Benutzer statt mit einem
    // fest im seed.sql angelegten Benutzer.
    const registration = await authService.signUp(testUser.email, testUser.password, CAPTCHA_TOKEN);
    logCall('AuthService.signUp', { email: testUser.email, password: passwordPlaceholder }, registration);

    if (!registration.ok) {
      throw new Error(`Testbenutzer konnte nicht registriert werden: ${registration.error.message}`);
    }

    // Mit aktiver E-Mail-Bestätigung bestätigt loginAsTestUser() die Adresse
    // vorher über das lokale Testpostfach.
    await loginAsTestUser();

    // Für die Lese- und Update-Tests werden eigene Testdaten angelegt.
    const garment = await garmentService.create({
      image_path: 'integration-test/garment.png',
      layer: 'top',
      category: 't_shirt',
      colors: ['blue'],
      seasons: ['summer'],
      name: 'Integration Test Garment',
    });
    testGarmentId = garment.id;
    logCall('GarmentService.create', { table: 'garments', data: garment }, garment);

    const outfit = await outfitService.create({
      name: 'Integration Test Outfit',
      season: 'summer',
    });
    testOutfitId = outfit.id;
    logCall('OutfitService.create', { table: 'outfits', data: outfit }, outfit);

    await outfitService.saveItems(testOutfitId, [
      {
        layer: 'top',
        garment_id: testGarmentId,
      },
    ]);
    logCall(
      'OutfitService.saveItems / RPC save_outfit',
      {
        function: 'save_outfit',
        outfitId: testOutfitId,
        items: [{ layer: 'top', garment_id: testGarmentId }],
      },
      { success: true },
    );

    await logout();
  });

  afterAll(async () => {
    // Die Testdaten werden wieder entfernt, damit keine Garments oder Outfits
    // aus dem Testlauf in der lokalen Datenbank liegen bleiben.
    await loginAsTestUser();

    if (testOutfitId) {
      await outfitService.delete(testOutfitId);
      logCall('OutfitService.delete', { table: 'outfits', id: testOutfitId }, { success: true });
    }

    if (testGarmentId) {
      await garmentService.delete(testGarmentId, { deleteOutfits: true });
      logCall('GarmentService.delete', { table: 'garments', id: testGarmentId }, { success: true });
    }

    await logout();
  });

  beforeEach(async () => {
    // Jeder Test meldet den Testbenutzer erneut an, damit Tests unabhängig
    // voneinander bleiben, auch wenn ein vorheriger Test logout aufruft.
    await loginAsTestUser();
  });

  afterEach(async () => {
    await logout();
  });

  async function loginAsTestUser(): Promise<void> {
    const request = {
      email: testUser.email,
      password: passwordPlaceholder,
    };
    let result = await authService.signIn(testUser.email, testUser.password, CAPTCHA_TOKEN);
    logCall('AuthService.signIn', request, result);

    if (!result.ok && result.error.code === 'email_not_confirmed') {
      await confirmEmailViaMailpit(testUser.email);
      result = await authService.signIn(testUser.email, testUser.password, CAPTCHA_TOKEN);
      logCall('AuthService.signIn', request, result);
    }

    if (!result.ok) {
      throw new Error(`Testbenutzer konnte nicht angemeldet werden: ${result.error.message}`);
    }
  }

  // Öffnet den Bestätigungslink aus dem lokalen Testpostfach (Mailpit, `[local_smtp]`
  // in config.toml). Der Verify-Endpoint bestätigt die Adresse schon beim Aufruf;
  // die Weiterleitung auf restyle://… wird nicht verfolgt.
  async function confirmEmailViaMailpit(email: string): Promise<void> {
    const search = await fetch(`${MAILPIT_URL}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`);
    const { messages } = (await search.json()) as { messages: { ID: string }[] };
    if (!messages.length) {
      throw new Error(`Keine Bestätigungsmail für ${email} in Mailpit gefunden`);
    }

    const message = (await (await fetch(`${MAILPIT_URL}/api/v1/message/${messages[0].ID}`)).json()) as {
      HTML: string;
      Text: string;
    };
    const link = `${message.HTML} ${message.Text}`.match(/https?:\/\/[^\s"'<>]+\/auth\/v1\/verify[^\s"'<>]*/)?.[0];
    if (!link) {
      throw new Error('Kein Bestätigungslink in der Mail gefunden');
    }

    await fetch(link.replaceAll('&amp;', '&'), { redirect: 'manual' });
    logCall('Mailpit: Bestätigungslink öffnen', { email }, { confirmed: true });
  }

  async function logout(): Promise<void> {
    await authService.signOut();
    logCall('AuthService.signOut', undefined, { success: true });
  }

  function logCall(operation: string, request?: unknown, result?: unknown): void {
    // Die Überschrift erklärt die fachliche Aktion. Darunter stehen die
    // Anfrage und das Ergebnis gemeinsam, damit der Ablauf nachvollziehbar ist.
    const taskTitles: Record<string, string> = {
      'AuthService.signIn': 'Melde Testbenutzer an',
      'AuthService.signOut': 'Melde Testbenutzer ab',
      'AuthService.status': 'Prüfe aktuelle Session',
      'AuthService.signUp': 'Registriere neuen Testbenutzer',
      'GarmentService.getAll': 'Lade alle Test-Garments',
      'GarmentService.getById': 'Lade ein Test-Garment',
      'GarmentService.getById (Löschkontrolle)': 'Prüfe gelöschtes Test-Garment',
      'GarmentService.create': 'Erstelle Test-Garment',
      'GarmentService.update': 'Update bestehendes Test-Garment',
      'GarmentService.delete': 'Lösche Test-Garment',
      'OutfitService.getAll': 'Lade alle Test-Outfits',
      'OutfitService.getItems': 'Lade Outfit-Zuordnungen',
      'OutfitService.getAll + OutfitService.getItems': 'Lade Test-Outfit und Zuordnungen',
      'OutfitService.getById': 'Lade ein Test-Outfit',
      'OutfitService.getById (Löschkontrolle)': 'Prüfe gelöschtes Test-Outfit',
      'OutfitService.create': 'Erstelle Test-Outfit',
      'OutfitService.update': 'Update bestehendes Test-Outfit',
      'OutfitService.saveItems / RPC save_outfit': 'Speichere Outfit-Zuordnungen',
      'OutfitService.delete': 'Lösche Test-Outfit',
    };

    console.log(`[SUPABASE] Task: ${taskTitles[operation] ?? 'Führe Supabase-Operation aus'}:`);
    console.log(operation, {
      request: request ?? {},
      result: result ?? {},
    });
  }

  describe('AuthService', () => {
    it('registers a new user and reads the session', async () => {
      // Der neue Benutzer wurde in beforeAll registriert. Hier wird geprüft,
      // ob Supabase die Session für diesen Benutzer bereitstellt.
      const { data } = await TestBed.inject(SUPABASE_CLIENT).auth.getSession();
      logCall('AuthService.status', undefined, {
        status: authService.status(),
        user: authService.user(),
        hasAccessToken: Boolean(data.session?.access_token),
      });

      expect(authService.status()).toBe('authenticated');
      expect(authService.user()?.email).toBe(testUser.email);
      expect(data.session?.user.email).toBe(testUser.email);
    });

    it('logs out and removes the local session', async () => {
      await authService.signOut();
      const { data } = await TestBed.inject(SUPABASE_CLIENT).auth.getSession();
      logCall('AuthService.signOut + getSession', undefined, data.session);

      expect(authService.status()).toBe('unauthenticated');
      expect(authService.signOutReason()).toBe('user');
      expect(data.session).toBeNull();
    });

    it('rejects invalid login data', async () => {
      await authService.signOut();
      const result = await authService.signIn(testUser.email, 'wrong-password', CAPTCHA_TOKEN);
      logCall(
        'AuthService.signIn',
        { email: testUser.email, password: passwordPlaceholder },
        result,
      );
      expect(result.ok).toBe(false);
    });

    it('does not reveal whether the email already exists', async () => {
      const result = await authService.signUp(testUser.email, testUser.password, CAPTCHA_TOKEN);
      logCall(
        'AuthService.signUp',
        { email: testUser.email, password: passwordPlaceholder },
        result,
      );
      expect(result.ok).toBe(true);
    });
  });

  describe('GarmentService', () => {
    it('loads the new user garments', async () => {
      const garments = await garmentService.getAll();
      logCall('GarmentService.getAll', { table: 'garments', user: testUser.email }, {
        count: garments.length,
        garments,
      });

      expect(garments.some((garment) => garment.id === testGarmentId)).toBe(true);
    });

    it('loads one garment by id', async () => {
      const garment = await garmentService.getById(testGarmentId);
      logCall('GarmentService.getById', { table: 'garments', id: testGarmentId }, garment);

      expect(garment?.id).toBe(testGarmentId);
      expect(garment?.name).toBe('Integration Test Garment');
    });

    it('creates, updates and deletes a garment', async () => {
      let createdId: string | undefined;

      try {
        const created = await garmentService.create({
          image_path: 'integration-test/temporary-garment.png',
          layer: 'top',
          category: 't_shirt',
          colors: ['blue'],
          seasons: ['summer'],
          name: 'Temporary Integration Garment',
        });
        createdId = created.id;
        logCall('GarmentService.create', { table: 'garments', data: created }, created);

        const updated = await garmentService.update(createdId, {
          name: 'Updated Integration Test Garment',
        });
        logCall(
          'GarmentService.update',
          { table: 'garments', id: createdId, changes: { name: 'Updated Integration Test Garment' } },
          updated,
        );

        expect(updated.name).toBe('Updated Integration Test Garment');
      } finally {
        if (createdId) {
          await garmentService.delete(createdId, { deleteOutfits: false });
          logCall('GarmentService.delete', { table: 'garments', id: createdId }, { success: true });
        }
      }

      const deletedGarment = await garmentService.getById(createdId as string);
      logCall('GarmentService.getById (Löschkontrolle)', { table: 'garments', id: createdId }, deletedGarment);
      expect(deletedGarment).toBeNull();
    });
  });

  describe('GarmentService filter (SCRUM-173)', () => {
    const garmentIds: string[] = [];
    let blueTop: string;
    let redBottom: string;

    beforeAll(async () => {
      await loginAsTestUser();
      const top = await garmentService.create({
        image_path: `integration-test/filter-top-${Date.now()}.png`,
        layer: 'top',
        category: 't_shirt',
        colors: ['blue', 'white'],
        seasons: ['summer'],
        name: 'Filter 50% Shirt',
      });
      const bottom = await garmentService.create({
        image_path: `integration-test/filter-bottom-${Date.now()}.png`,
        layer: 'bottom',
        category: 'jeans',
        colors: ['red'],
        seasons: ['winter'],
        name: 'Filter 500 Jeans',
      });
      blueTop = top.id;
      redBottom = bottom.id;
      garmentIds.push(top.id, bottom.id);
      await logout();
    });

    afterAll(async () => {
      await loginAsTestUser();
      for (const id of garmentIds) {
        await garmentService.delete(id, { deleteOutfits: true }).catch(() => undefined);
      }
      await logout();
    });

    it('combines filters with AND and values within a filter with OR', async () => {
      const ids = (await garmentService.getAll({ colors: ['blue', 'green'], layers: ['top', 'shoes'] })).map((g) => g.id);

      expect(ids).toContain(blueTop);
      expect(ids).not.toContain(redBottom);
    });

    it('finds by name and treats % literally', async () => {
      const ids = (await garmentService.getAll({ search: '50%' })).map((g) => g.id);

      expect(ids).toEqual([blueTop]);
    });
  });

  describe('OutfitService', () => {
    it('loads outfits and their outfit items', async () => {
      const outfits = await outfitService.getAll();
      const items = await outfitService.getItems(testOutfitId);
      logCall(
        'OutfitService.getAll + OutfitService.getItems',
        { tables: ['outfits', 'outfit_items'], outfitId: testOutfitId },
        { outfits, items },
      );

      expect(outfits.some((outfit) => outfit.id === testOutfitId)).toBe(true);
      expect(items).toHaveLength(1);
      expect(items[0].garment_id).toBe(testGarmentId);
    });

    it('loads one outfit by id', async () => {
      const outfit = await outfitService.getById(testOutfitId);
      logCall('OutfitService.getById', { table: 'outfits', id: testOutfitId }, outfit);

      expect(outfit?.id).toBe(testOutfitId);
      expect(outfit?.name).toBe('Integration Test Outfit');
    });

    it('creates, updates, saves items and deletes an outfit', async () => {
      let createdId: string | undefined;

      try {
        const created = await outfitService.create({
          name: 'Temporary Integration Outfit',
          season: 'summer',
        });
        createdId = created.id;
        logCall('OutfitService.create', { table: 'outfits', data: created }, created);

        const updated = await outfitService.update(createdId, {
          name: 'Updated Integration Test Outfit',
        });
        logCall(
          'OutfitService.update',
          { table: 'outfits', id: createdId, changes: { name: 'Updated Integration Test Outfit' } },
          updated,
        );

        const itemsToSave = [{ layer: 'top' as const, garment_id: testGarmentId }];
        await outfitService.saveItems(createdId, itemsToSave);
        logCall(
          'OutfitService.saveItems / RPC save_outfit',
          { function: 'save_outfit', outfitId: createdId, items: itemsToSave },
          { success: true },
        );

        const items = await outfitService.getItems(createdId);
        logCall('OutfitService.getItems', { table: 'outfit_items', outfitId: createdId }, items);

        expect(updated.name).toBe('Updated Integration Test Outfit');
        expect(items).toHaveLength(1);
        expect(items[0].garment_id).toBe(testGarmentId);
      } finally {
        if (createdId) {
          await outfitService.delete(createdId);
          logCall('OutfitService.delete', { table: 'outfits', id: createdId }, { success: true });
        }
      }

      const deletedOutfit = await outfitService.getById(createdId as string);
      logCall('OutfitService.getById (Löschkontrolle)', { table: 'outfits', id: createdId }, deletedOutfit);
      expect(deletedOutfit).toBeNull();
    });
  });

  describe('GarmentService delete (SCRUM-124)', () => {
    const garmentIds: string[] = [];
    const outfitIds: string[] = [];

    async function createGarment(layer: 'top' | 'bottom'): Promise<string> {
      const garment = await garmentService.create({
        image_path: `integration-test/${layer}-${Date.now()}.png`,
        layer,
        category: layer === 'top' ? 't_shirt' : 'jeans',
        colors: ['blue'],
        seasons: ['summer'],
      });
      garmentIds.push(garment.id);
      return garment.id;
    }

    async function createOutfit(items: { layer: 'top' | 'bottom'; garment_id: string }[]): Promise<string> {
      const outfit = await outfitService.create({ name: 'Delete Test Outfit', season: 'summer' });
      outfitIds.push(outfit.id);
      await outfitService.saveItems(outfit.id, items);
      return outfit.id;
    }

    afterAll(async () => {
      // Übrig gebliebene Testdaten entfernen; bereits gelöschte Einträge sind kein Fehler.
      for (const id of outfitIds) {
        await outfitService.delete(id).catch(() => undefined);
      }
      for (const id of garmentIds) {
        await garmentService.delete(id, { deleteOutfits: true }).catch(() => undefined);
      }
    });

    it('lists affected outfits before deleting', async () => {
      const top = await createGarment('top');
      const outfitId = await createOutfit([{ layer: 'top', garment_id: top }]);

      const affected = await garmentService.getAffectedOutfitIds(top);
      logCall('GarmentService.getAffectedOutfitIds', { garmentId: top }, affected);

      expect(affected).toEqual([outfitId]);
    });

    it('deleteOutfits: false removes only the item and keeps the outfit', async () => {
      const top = await createGarment('top');
      const bottom = await createGarment('bottom');
      const outfitId = await createOutfit([
        { layer: 'top', garment_id: top },
        { layer: 'bottom', garment_id: bottom },
      ]);

      await garmentService.delete(top, { deleteOutfits: false });
      const items = await outfitService.getItems(outfitId);
      logCall('GarmentService.delete', { id: top, deleteOutfits: false }, { items });

      expect(await outfitService.getById(outfitId)).not.toBeNull();
      expect(items.map((item) => item.garment_id)).toEqual([bottom]);
    });

    it('deleteOutfits: false deletes outfits that would become empty', async () => {
      const top = await createGarment('top');
      const outfitId = await createOutfit([{ layer: 'top', garment_id: top }]);

      await garmentService.delete(top, { deleteOutfits: false });

      expect(await outfitService.getById(outfitId)).toBeNull();
    });

    it('deleteOutfits: true deletes all outfits containing the garment', async () => {
      const top = await createGarment('top');
      const bottom = await createGarment('bottom');
      const outfitId = await createOutfit([
        { layer: 'top', garment_id: top },
        { layer: 'bottom', garment_id: bottom },
      ]);

      await garmentService.delete(top, { deleteOutfits: true });

      expect(await outfitService.getById(outfitId)).toBeNull();
      expect(await garmentService.getById(top)).toBeNull();
      expect(await garmentService.getById(bottom)).not.toBeNull();
    });

    it('rejects an unknown garment id', async () => {
      await expect(garmentService.delete(crypto.randomUUID(), { deleteOutfits: true })).rejects.toBeTruthy();
    });
  });

  describe('GarmentService favorite (SCRUM-155)', () => {
    let favoriteId: string | undefined;

    afterAll(async () => {
      if (favoriteId) {
        await garmentService.delete(favoriteId, { deleteOutfits: true }).catch(() => undefined);
      }
    });

    it('is false by default and lists favorites first', async () => {
      // Neuestes Garment, aber zuerst kein Favorit: steht trotzdem nicht vor bestehenden Favoriten.
      const created = await garmentService.create({
        image_path: `integration-test/favorite-${Date.now()}.png`,
        layer: 'top',
        category: 't_shirt',
        colors: ['red'],
        seasons: ['summer'],
      });
      favoriteId = created.id;
      expect(created.favorite).toBe(false);

      const updated = await garmentService.setFavorite(created.id, true);
      const garments = await garmentService.getAll();
      logCall('GarmentService.setFavorite + getAll', { id: created.id }, garments.map((g) => [g.id, g.favorite]));

      expect(updated.favorite).toBe(true);
      const firstNonFavorite = garments.findIndex((g) => !g.favorite);
      const lastFavorite = garments.map((g) => g.favorite).lastIndexOf(true);
      expect(garments.some((g) => g.id === created.id && g.favorite)).toBe(true);
      expect(firstNonFavorite === -1 || lastFavorite < firstNonFavorite).toBe(true);
    });

    it('removes the favorite again', async () => {
      const updated = await garmentService.setFavorite(favoriteId as string, false);

      expect(updated.favorite).toBe(false);
    });
  });

  describe('Outfit season + is_complete (SCRUM-172)', () => {
    type Layer = 'top' | 'bottom' | 'shoes' | 'full_body';
    const CATEGORY = { top: 't_shirt', bottom: 'jeans', shoes: 'sneakers', full_body: 'dress' } as const;
    const garmentIds: string[] = [];
    const outfitIds: string[] = [];

    async function createGarment(layer: Layer): Promise<string> {
      const garment = await garmentService.create({
        image_path: `integration-test/status-${layer}-${Date.now()}.png`,
        layer,
        category: CATEGORY[layer],
        colors: ['blue'],
        seasons: ['summer'],
      });
      garmentIds.push(garment.id);
      return garment.id;
    }

    // Legt ein Outfit mit je einem neuen Garment pro Layer an.
    async function createOutfit(layers: Layer[]): Promise<{ outfitId: string; items: Record<string, string> }> {
      const items: Record<string, string> = {};
      for (const layer of layers) {
        items[layer] = await createGarment(layer);
      }
      const outfit = await outfitService.create({ name: 'Status Test Outfit', season: 'summer' });
      outfitIds.push(outfit.id);
      await outfitService.saveItems(
        outfit.id,
        layers.map((layer) => ({ layer, garment_id: items[layer] })),
      );
      return { outfitId: outfit.id, items };
    }

    async function isComplete(outfitId: string): Promise<boolean | undefined> {
      const { data, error } = await TestBed.inject(SUPABASE_CLIENT)
        .from('outfits')
        .select('id, is_complete')
        .eq('id', outfitId)
        .single();
      if (error) {
        throw error;
      }
      return (data as unknown as { is_complete: boolean }).is_complete;
    }

    afterAll(async () => {
      // afterEach hat bereits abgemeldet: zum Aufräumen erneut anmelden.
      await loginAsTestUser();
      for (const id of outfitIds) {
        await outfitService.delete(id).catch(() => undefined);
      }
      for (const id of garmentIds) {
        await garmentService.delete(id, { deleteOutfits: true }).catch(() => undefined);
      }
      await logout();
    });

    it('rejects an outfit without season', async () => {
      const { error } = await TestBed.inject(SUPABASE_CLIENT)
        .from('outfits')
        .insert({ name: 'No Season' } as never)
        .select()
        .single();

      expect(error?.code).toBe('23502');
    });

    it('stores the season of a new outfit', async () => {
      const { outfitId } = await createOutfit(['top']);

      expect((await outfitService.getById(outfitId))?.season).toBe('summer');
    });

    it('is complete with top, bottom and shoes', async () => {
      const { outfitId } = await createOutfit(['top', 'bottom', 'shoes']);

      expect(await isComplete(outfitId)).toBe(true);
    });

    it('is complete with full_body and shoes', async () => {
      const { outfitId } = await createOutfit(['full_body', 'shoes']);

      expect(await isComplete(outfitId)).toBe(true);
    });

    it('is incomplete without shoes', async () => {
      const { outfitId } = await createOutfit(['top', 'bottom']);

      expect(await isComplete(outfitId)).toBe(false);
    });

    it('is incomplete with top and shoes but no bottom', async () => {
      const { outfitId } = await createOutfit(['top', 'shoes']);

      expect(await isComplete(outfitId)).toBe(false);
    });

    it('denies anon calling is_complete', async () => {
      // Ohne Authorization-Header läuft der Request lokal als anon, unabhängig vom Key in environment.ts.
      const response = await fetch(`${environment.supabaseUrl}/rest/v1/rpc/is_complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ o: { id: crypto.randomUUID() } }),
      });

      expect((await response.json()).code).toBe('42501');
    });

    it('filters outfits by status and season (SCRUM-174)', async () => {
      const complete = (await createOutfit(['top', 'bottom', 'shoes'])).outfitId;
      const incomplete = (await createOutfit(['top'])).outfitId;

      const all = await outfitService.getAll();
      const incompleteIds = (await outfitService.getAll({ status: 'incomplete' })).map((o) => o.id);
      const winterIds = (await outfitService.getAll({ seasons: ['winter'] })).map((o) => o.id);
      const summerIds = (await outfitService.getAll({ seasons: ['winter', 'summer'] })).map((o) => o.id);

      expect(all.find((o) => o.id === complete)?.is_complete).toBe(true);
      expect(incompleteIds).toContain(incomplete);
      expect(incompleteIds).not.toContain(complete);
      expect(winterIds).not.toContain(complete);
      expect(winterIds).not.toContain(incomplete);
      expect(summerIds).toEqual(expect.arrayContaining([complete, incomplete]));
    });

    it('becomes incomplete after the shoes are deleted', async () => {
      const { outfitId, items } = await createOutfit(['top', 'bottom', 'shoes']);

      await garmentService.delete(items['shoes'], { deleteOutfits: false });

      expect(await isComplete(outfitId)).toBe(false);
    });
  });

  describe('Signup-Trigger', () => {
    it('registers a user whose display name exceeds 50 characters', async () => {
      // Google liefert Namen ungekürzt; der Trigger muss auf 50 Zeichen kürzen, sonst scheitert der Signup.
      const { error } = await TestBed.inject(SUPABASE_CLIENT).auth.signUp({
        email: `long-name-${Date.now()}@test.local`,
        password: testUser.password,
        options: { data: { display_name: 'A'.repeat(51) }, captchaToken: CAPTCHA_TOKEN },
      });
      logCall('AuthService.signUp', { display_name: '51 Zeichen' }, { error });

      expect(error).toBeNull();
    });
  });

  describe('ProfileService', () => {
    it('updates the clothing preference', async () => {
      const profileService = TestBed.inject(ProfileService);
      const updated = await profileService.update({ clothing_preference: 'unisex' });
      logCall('ProfileService.update', { clothing_preference: 'unisex' }, updated);

      expect(updated.clothing_preference).toBe('unisex');
    });

    it('uploads, replaces and removes the avatar', async () => {
      const profileService = TestBed.inject(ProfileService);
      const supabase = TestBed.inject(SUPABASE_CLIENT);
      const image = () => new Blob([new Uint8Array([137, 80, 78, 71])], { type: 'image/png' });

      const first = await profileService.uploadAvatar(image());
      logCall('ProfileService.uploadAvatar', { type: 'image/png' }, first);
      expect(first.avatar_path).toMatch(new RegExp(`^${first.id}/`));

      const url = await profileService.getAvatarUrl(first.avatar_path as string);
      expect((await fetch(url)).ok).toBe(true);

      const second = await profileService.uploadAvatar(image());
      logCall('ProfileService.uploadAvatar', { type: 'image/png' }, second);
      expect(second.avatar_path).not.toBe(first.avatar_path);
      const oldFile = await supabase.storage.from('avatars').download(first.avatar_path as string);
      expect(oldFile.error).not.toBeNull();

      const removed = await profileService.removeAvatar();
      logCall('ProfileService.removeAvatar', undefined, removed);
      expect(removed.avatar_path).toBeNull();
      const files = await supabase.storage.from('avatars').list(first.id);
      expect(files.data).toEqual([]);
    });
  });
});
