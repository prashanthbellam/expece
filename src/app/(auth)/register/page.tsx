import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";
import { register } from "@/lib/actions/auth";

export const metadata: Metadata = { title: "Register" };

export default function RegisterPage() {
  return <AuthForm mode="register" action={register} />;
}
