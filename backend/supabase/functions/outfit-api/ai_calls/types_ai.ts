import {IWardrobe} from "../db_calls/types_db.ts";
import {IOutfitRequest} from "../types_index.ts";

export type IUsersRequestANDWardrobe = Record<IOutfitRequest, IWardrobe>;