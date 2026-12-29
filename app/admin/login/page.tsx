"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminLoginPage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const response = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (!response.ok) {
      setError("Invalid credentials.");
      return;
    }
    router.push("/admin");
  }

  return (
    <main className="section wrap" style={{ maxWidth: 420 }}>
      <h1>Admin sign in</h1>
      <form onSubmit={onSubmit}>
        <label className="field">
          Password
          <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="cta" type="submit">
          Sign in
        </button>
      </form>
    </main>
  );
}
