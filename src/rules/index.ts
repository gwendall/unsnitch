import type { UnsnitchRule } from "../types.js";
import { openaiChatGptMacRule } from "./openai-chatgpt-mac.js";

export const ALL_RULES: readonly UnsnitchRule[] = [openaiChatGptMacRule];
