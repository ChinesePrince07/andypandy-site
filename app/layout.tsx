import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import Header from "@/components/header";
import Footer from "@/components/footer";
import Rail from "@/components/rail";
import BroadsheetFx from "@/components/broadsheet-fx";

// Latin Modern, the LaTeX default face, self-hosted from app/fonts (GUST Font License).
const lmRoman = localFont({
  src: [
    { path: "./fonts/lmroman10-regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/lmroman10-italic.woff2", weight: "400", style: "italic" },
    { path: "./fonts/lmroman10-bold.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-lm-roman",
  display: "swap",
});

const lmMono = localFont({
  src: "./fonts/lmmono10-regular.woff2",
  variable: "--font-lm-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Andy Zhang",
    template: "%s | Andy Zhang",
  },
  description: "Personal site & blog",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${lmRoman.variable} ${lmMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <link
          rel="EditURI"
          type="application/rsd+xml"
          title="RSD"
          href="/xmlrpc.php?rsd"
        />
        <link rel="https://api.w.org/" href="/wp-json/" />
        <link rel="micropub" href="/api/micropub" />
        <link rel="authorization_endpoint" href="/api/auth" />
        <link rel="token_endpoint" href="/api/token" />
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("theme");if(t==="dark"||(!t&&matchMedia("(prefers-color-scheme:dark)").matches))document.documentElement.classList.add("dark")}catch(e){}`,
          }}
        />
      </head>
      <body className="relative min-h-screen bg-paper text-ink antialiased">
        <div className="relative z-[2] flex min-h-screen flex-col">
          <Header />
          <div className="flex flex-1 items-stretch">
            <Rail />
            <main className="min-w-0 flex-1">{children}</main>
          </div>
          <Footer />
        </div>

        <BroadsheetFx />
      </body>
    </html>
  );
}
