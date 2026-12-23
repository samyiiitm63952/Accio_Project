import "./globals.css";

export const metadata = {
  title: "Krikbuzz Live — Real-Time Cricket & AI Match Centre",
  description:
    "Mobile-first live cricket scoreboard, ball-by-ball AI commentary, over predictions, fan chat, and grounded match Q&A.",
  manifest: "/manifest.json",
  icons: {
    icon: "/icon.svg",
  },
};

export const viewport = {
  themeColor: "#b91c1c",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body
        suppressHydrationWarning
        className="min-h-full flex flex-col bg-[#f5f5f7] text-zinc-900"
      >
        {children}
      </body>
    </html>
  );
}
