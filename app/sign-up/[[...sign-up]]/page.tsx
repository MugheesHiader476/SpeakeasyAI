import { SignUp } from "@clerk/nextjs";

import { AuthShell } from "@/components/auth/auth-shell";

export default function SignUpPage() {
  return (
    <AuthShell
      eyebrow="Create your workspace"
      title="Give your spoken ideas somewhere to grow."
      description="Create your SpeakEasy account and turn the recordings you already make into writing worth sharing."
    >
      <SignUp />
    </AuthShell>
  );
}
