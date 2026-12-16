import {generateText, Output} from "ai";

import {model} from "./model.ts";
import {build_answer_schema, IUsersRequestANDWardrobe, timeout} from "./types_ai.ts";
import {SYSTEM_PROMPT} from "./prompts.ts";

export async function ai_api_request(request_and_wardrobe: IUsersRequestANDWardrobe){
    const result = await generateText({
        model,
        abortSignal: timeout(),
        system: SYSTEM_PROMPT,
        prompt: JSON.stringify(request_and_wardrobe),
        output:Output.object({schema: build_answer_schema(request_and_wardrobe.wardrobe)})
    })
    const answer = result.output
    return answer;
}