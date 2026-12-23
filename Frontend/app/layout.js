import "./globals.css";

export const metadata = {
  title: "Krikbuzz Live — Real-Time Cricket & AI Match Centre",
  description:
    "Mobile-first live cricket scoreboard, ball-by-ball AI commentary, over predictions, fan chat, and grounded match Q&A.",
  manifest: "/manifest.json",
};

export const viewport = {
  themeColor: "#09090b",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="h-full antialiased dark">
      <body
        suppressHydrationWarning
        className="min-h-full flex flex-col bg-zinc-950 text-zinc-100"
      >
        {children}
      </body>
    </html>
  );
}
