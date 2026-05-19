import type { Metadata } from "next";
import { Source_Sans_3, Inter } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { QueryProvider } from "@/components/providers/query-provider";
import { AppErrorBoundary } from "@/components/providers/app-error-boundary";

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });

const sourceSans3 = Source_Sans_3({
  variable: "--font-source-sans-3",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "HFCL Admin",
  description: "HFCL Admin Dashboard Management.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={cn("h-full", "antialiased", sourceSans3.variable, "font-sans", inter.variable)}
    >
      <body className="min-h-full flex flex-col font-(family-name:--font-source-sans-3)">
        <QueryProvider>
          <TooltipProvider>
            <AppErrorBoundary title="The application encountered an unexpected error.">
              {children}
            </AppErrorBoundary>
            <Toaster richColors closeButton position="top-right" />
          </TooltipProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
