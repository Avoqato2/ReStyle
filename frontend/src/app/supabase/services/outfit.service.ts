import { Injectable, inject } from '@angular/core';

import { SUPABASE_CLIENT } from '../supabase.client';
import type { Enums, Tables, TablesInsert, TablesUpdate } from '../supabase.types';
import { namePattern } from './search';

// Dieser Typ beschreibt ein Outfit, wie es aus der Datenbank gelesen wird.
// is_complete ist ein berechnetes Feld und kommt mit select('*') nicht mit.
export type Outfit = Omit<Tables<'outfits'>, 'is_complete'>;

// Outfit inkl. berechnetem Status. Die Types führen is_complete als nullable, die Funktion liefert nie null.
export type OutfitWithStatus = Outfit & { is_complete: boolean };

// Filter für getAll. Leere Arrays, favorite false und leerer Suchtext filtern nicht, ohne status = alle.
export type OutfitFilter = {
  seasons?: Enums<'garment_season'>[];
  status?: 'complete' | 'incomplete';
  favorite?: boolean;
  search?: string;
};

// Dieser Typ beschreibt eine Kleidungsstück-Zuordnung innerhalb eines Outfits.
export type OutfitItem = Tables<'outfit_items'>;

// Dieser Typ beschreibt die Daten, die beim Anlegen eines Outfits erlaubt sind.
type OutfitInsert = TablesInsert<'outfits'>;

// Dieser Typ beschreibt die Daten, die beim Ändern eines Outfits erlaubt sind.
type OutfitUpdate = TablesUpdate<'outfits'>;

// Beim Speichern werden nur Layer und Kleidungsstück an die Datenbankfunktion übergeben.
export type OutfitItemInput = {
  layer: OutfitItem['layer'];
  garment_id: OutfitItem['garment_id'];
};

export type OutfitPreviewItem = {
  layer: OutfitItem['layer'];
  garment: { id: string; image_path: string | null } | null; // ANNAHME: Spaltenname image_path
};

export type OutfitWithPreview = OutfitWithStatus & { outfit_items: OutfitPreviewItem[] };

@Injectable({
  providedIn: 'root',
})
export class OutfitService {
  // Auch die Outfit-Abfragen verwenden denselben zentralen Client.
  private readonly supabase = inject(SUPABASE_CLIENT);
  

  // Lädt die Outfits des aktuell berechtigten Benutzers inkl. is_complete, optional gefiltert (SCRUM-174).
  // Verschiedene Filter: UND. Mehrere Saisons: ODER.
  async getAll(filter: OutfitFilter = {}): Promise<OutfitWithPreview[]> {
    let query = this.supabase.from('outfits').select('*, is_complete, outfit_items(layer, garment:garments(id, image_path))');

    if (filter.seasons?.length) {
      query = query.in('season', filter.seasons);
    }
    if (filter.status) {
      query = query.eq('is_complete', filter.status === 'complete');
    }
    // Nur true filtert: ein UI-Default false soll keine Favoriten ausblenden.
    if (filter.favorite) {
      query = query.eq('favorite', true);
    }
    const pattern = namePattern(filter.search);
    if (pattern) {
      query = query.ilike('name', pattern);
    }

    const response = await query.order('favorite', { ascending: false }).order('created_at', { ascending: false });

    if (response.error) {
      throw response.error;
    }

    return response.data as unknown as OutfitWithPreview[];
  }

  
  

  // Lädt ein einzelnes Outfit über seine ID.
  async getById(id: string): Promise<Outfit | null> {
    const response = await this.supabase.from('outfits').select('*').eq('id', id).maybeSingle();

    if (response.error) {
      throw response.error;
    }

    return response.data;
  }

  // Lädt die Kleidungsstücke, die einem Outfit zugeordnet sind.
  async getItems(outfitId: string): Promise<OutfitItem[]> {
    const response = await this.supabase.from('outfit_items').select('*').eq('outfit_id', outfitId);

    if (response.error) {
      throw response.error;
    }

    return response.data;
  }

  // Legt ein neues Outfit an und gibt den erzeugten Datensatz zurück.
  async create(outfit: OutfitInsert): Promise<Outfit> {
    const response = await this.supabase.from('outfits').insert(outfit).select().single();

    if (response.error) {
      throw response.error;
    }

    return response.data;
  }

  // Markiert ein Outfit als Favorit oder entfernt die Markierung (Herz-Button).
  async setFavorite(id: string, favorite: boolean): Promise<Outfit> {
    return this.update(id, { favorite });
  }

  // Speichert alle Kleidungsstück-Zuordnungen eines Outfits atomar.
  async saveItems(outfitId: string, items: OutfitItemInput[]): Promise<void> {
    // Die Datenbankfunktion löscht zuerst die alten Zuordnungen und fügt
    // anschließend die neue Auswahl ein. RLS und Datenbank-Trigger prüfen
    // dabei automatisch Benutzer, Layer und full_body-Regeln.
    const response = await this.supabase.rpc('save_outfit', {
      p_outfit_id: outfitId,
      p_outfit_items: items,
    });

    if (response.error) {
      throw response.error;
    }
  }

  // Ändert ein Outfit und gibt den aktualisierten Datensatz zurück.
  async update(id: string, changes: OutfitUpdate): Promise<Outfit> {
    const response = await this.supabase.from('outfits').update(changes).eq('id', id).select().single();

    if (response.error) {
      throw response.error;
    }

    return response.data;
  }

  // Löscht ein Outfit anhand seiner ID.
  async delete(id: string): Promise<void> {
    const response = await this.supabase.from('outfits').delete().eq('id', id);

    if (response.error) {
      throw response.error;
    }
  }
}
