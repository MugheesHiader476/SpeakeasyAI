import { SignIn } from "@clerk/nextjs";

import { AuthShell } from "@/components/auth/auth-shell";

export default function SignInPage() {
  return (
    <AuthShell
      eyebrow="Welcome back"
      title="Your next draft is waiting."
      description="Sign in to return to your recordings, drafts, and the ideas you are ready to shape."
    >
      <SignIn />
    </AuthShell>
  );
}
