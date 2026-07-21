import { useState, type FormEvent } from "react";
import { Button } from "@advancedfrontend/ui";
import { login } from "./login";
import "./LoginForm.css";

export function LoginForm() {
    const [email, setEmail] = useState("admin@example.com");
    const [password, setPassword] = useState("password");
    const [error, setError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    async function handleSubmit(e: FormEvent) {
        e.preventDefault();
        setError(null);
        setSubmitting(true);
        try {
            // No onSuccess callback needed: App re-renders on its own once
            // useSession() picks up the new session (useSyncExternalStore).
            await login(email, password);
        } catch {
            setError("Invalid email or password");
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className="login-screen">
            <form className="login-form" onSubmit={handleSubmit}>
                <h1>Backoffice</h1>
                <label>
                    Email
                    <input
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        type="email"
                    />
                </label>
                <label>
                    Password
                    <input
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        type="password"
                    />
                </label>
                {error && <p className="login-error">{error}</p>}
                <Button type="submit" disabled={submitting}>
                    {submitting ? "Signing in…" : "Sign in"}
                </Button>
                <p className="login-hint">
                    Try admin@example.com / password (admin) or
                    viewer@example.com / password (viewer).
                </p>
            </form>
        </div>
    );
}
