import { z } from "zod";
import { FlagRuleSchema } from "./flag-rule.sdk.schema";

export const SetFlagSchema = z.object({
  applicationId: z.string().min(1),
  flagName: z.string().min(1),
  rule: FlagRuleSchema,
});

export type SetFlagInput = z.infer<typeof SetFlagSchema>;
