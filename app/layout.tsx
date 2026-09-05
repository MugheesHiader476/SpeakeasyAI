import { ClerkProvider } from "@clerk/nextjs";
import { shadcn } from "@clerk/ui/themes";
import type { Metadata } from "next";
import "./globals.css";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "SpeakEasy AI",
  description:
    "Transform videos and voice notes into structured, polished blog posts while keeping your voice intact.",
  keywords: [
    "AI writing",
    "video to blog",
    "voice note transcription",
    "content repurposing",
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={cn("h-full", "scroll-smooth", "font-sans", "antialiased")}
    >
      <body className="flex min-h-full flex-col">
        <ClerkProvider
          appearance={{
            theme: shadcn,
            variables: {
              colorPrimary: "#6d28d9",
              colorBackground: "#fdfcff",
              colorForeground: "#18131f",
              borderRadius: "0.875rem",
            },
          }}
        >
          {children}
        </ClerkProvider>
      </body>
    </html>
  );
}
