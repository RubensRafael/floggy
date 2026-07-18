"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { NoteResponseDto } from "@repo/shared";
import {
  createNote,
  deleteNote,
  listNotes,
} from "../data/services/notes.api";
import { logout } from "../data/services/auth.api";
import { useQuery } from "../hooks/use-query";
import { useMutation } from "../hooks/use-mutation";

export default function HomePage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [errors, setErrors] = useState<string[]>([]);

  const { data, isLoading, refetch, setData } = useQuery<NoteResponseDto[]>(
    async () => {
      const res = await listNotes();
      if (res.status === 401) {
        router.push("/login");
        return [];
      }
      return res.data ?? [];
    },
  );

  const create = useMutation(async () => {
    setErrors([]);
    const res = await createNote({ title, body });
    if (res.errors) {
      setErrors(res.errors);
      return;
    }
    setTitle("");
    setBody("");
    await refetch();
  });

  const remove = useMutation(async (id: string) => {
    await deleteNote(id);
    setData((data ?? []).filter((note) => note.id !== id));
  });

  return (
    <main>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h1>Notes</h1>
        <button
          className="secondary"
          onClick={async () => {
            await logout();
            router.push("/login");
          }}
        >
          Log out
        </button>
      </div>

      <form
        className="stack"
        onSubmit={(event) => {
          event.preventDefault();
          void create.mutate();
        }}
        style={{ marginBottom: "1.5rem" }}
      >
        <input
          placeholder="Title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
        <textarea
          placeholder="Body"
          rows={3}
          value={body}
          onChange={(event) => setBody(event.target.value)}
        />
        {errors.map((error) => (
          <p className="error" key={error}>
            {error}
          </p>
        ))}
        <button type="submit" disabled={create.isLoading}>
          {create.isLoading ? "Adding…" : "Add note"}
        </button>
      </form>

      {isLoading ? (
        <p className="muted">Loading…</p>
      ) : (data ?? []).length === 0 ? (
        <p className="muted">No notes yet.</p>
      ) : (
        (data ?? []).map((note) => (
          <div className="card" key={note.id}>
            <div className="row" style={{ justifyContent: "space-between" }}>
              <strong>{note.title}</strong>
              <button
                className="danger"
                onClick={() => void remove.mutate(note.id)}
              >
                Delete
              </button>
            </div>
            {note.body && <p className="muted">{note.body}</p>}
          </div>
        ))
      )}
    </main>
  );
}
