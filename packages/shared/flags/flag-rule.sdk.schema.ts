import { z } from "zod";

export const FlagRuleSchema = z.object({
  type: z.enum(["boolean", "percentage", "group"]),
  value: z.union([z.boolean(), z.number(), z.array(z.string())]),
  enabled: z.boolean(),
});

export type FlagRule = z.infer<typeof FlagRuleSchema>;
