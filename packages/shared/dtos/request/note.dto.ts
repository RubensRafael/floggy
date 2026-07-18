import { z } from "zod";

export const CreateNoteSchema = z.object({
  title: z.string().min(1, "Title is required"),
  body: z.string().default(""),
});

export type CreateNoteDto = z.infer<typeof CreateNoteSchema>;

export const UpdateNoteSchema = z
  .object({
    title: z.string().min(1, "Title is required"),
    body: z.string(),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided",
  });

export type UpdateNoteDto = z.infer<typeof UpdateNoteSchema>;
