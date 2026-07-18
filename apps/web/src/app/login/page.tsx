"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { login, register } from "../../data/services/auth.api";
import { useMutation } from "../../hooks/use-mutation";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<string[]>([]);

  const submit = useMutation(async () => {
    setErrors([]);
    const action = mode === "login" ? login : register;
    const res = await action(email, password);
    if (res.errors) {
      setErrors(res.errors);
      return;
    }
    router.push("/");
  });

  return (
    <main>
      <h1>{mode === "login" ? "Log in" : "Create account"}</h1>
      <form
        className="stack"
        onSubmit={(event) => {
          event.preventDefault();
          void submit.mutate();
        }}
      >
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        {errors.map((error) => (
          <p className="error" key={error}>
            {error}
          </p>
        ))}
        <button type="submit" disabled={submit.isLoading}>
          {submit.isLoading ? "…" : mode === "login" ? "Log in" : "Sign up"}
        </button>
      </form>
      <p className="muted" style={{ marginTop: "1rem" }}>
        {mode === "login" ? "No account?" : "Already registered?"}{" "}
        <button
          type="button"
          className="secondary"
          onClick={() => setMode(mode === "login" ? "register" : "login")}
        >
          {mode === "login" ? "Create one" : "Log in"}
        </button>
      </p>
    </main>
  );
}
