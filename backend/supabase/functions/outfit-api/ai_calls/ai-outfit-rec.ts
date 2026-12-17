import {generateText, NoObjectGeneratedError, NoOutputGeneratedError, Output} from "ai";
import {model} from "./model.ts";
import {build_answer_schema, IUsersRequestANDWardrobe, timeout} from "./types_ai.ts";
import {SYSTEM_PROMPT} from "./prompts.ts";

export async function ai_api_request(request_and_wardrobe: IUsersRequestANDWardrobe) {
    // Ungültige Antwort (passt nicht zum Schema) → genau 1× neu versuchen
    for (let attempt = 1; ; attempt++) {
        try {
            const result = await generateText({
                model,
                maxRetries: 0, // kein automatischer Retry, z. B. bei 429
                abortSignal: timeout(),
                system: SYSTEM_PROMPT,
                prompt: JSON.stringify(request_and_wardrobe),
                output: Output.object({schema: build_answer_schema(request_and_wardrobe.wardrobe)}),
            });
            return result.output;
        } catch (error) {
            const invalid = NoObjectGeneratedError.isInstance(error) || NoOutputGeneratedError.isInstance(error);
            if (!invalid || attempt >= 2) throw error; // andere Fehler oder 2. Fehlversuch → nach oben
        }
    }
}