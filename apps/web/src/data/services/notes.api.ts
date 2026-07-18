"use server";

import type { CreateNoteDto, NoteResponseDto, UpdateNoteDto } from "@repo/shared";
import { responseHandler } from "../helpers/responseHandler";

export async function listNotes() {
  return responseHandler<NoteResponseDto[]>("/notes", { method: "GET" });
}

export async function createNote(dto: CreateNoteDto) {
  return responseHandler<NoteResponseDto>("/notes", {
    method: "POST",
    body: dto,
  });
}

export async function updateNote(id: string, dto: UpdateNoteDto) {
  return responseHandler<NoteResponseDto>(`/notes/${id}`, {
    method: "PATCH",
    body: dto,
  });
}

export async function deleteNote(id: string) {
  return responseHandler<{ id: string }>(`/notes/${id}`, { method: "DELETE" });
}
