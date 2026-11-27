import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth/AuthForm";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <div className="container-page">
      <Suspense>
        <AuthForm mode="login" />
      </Suspense>
    </div>
  );
}
