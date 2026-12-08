import { Suspense } from "react";
import LoginForm from "./LoginForm";

export const metadata = { title: "Sign in — Project EL" };

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-md px-5 py-12">
      <Suspense>
        <LoginForm />
      </Suspense>
    </div>
  );
}
