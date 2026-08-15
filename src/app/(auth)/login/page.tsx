import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";
import { login } from "@/lib/actions/auth";

export const metadata: Metadata = { title: "Sign In" };

export default function LoginPage() {
  return <AuthForm mode="login" action={login} />;
}
