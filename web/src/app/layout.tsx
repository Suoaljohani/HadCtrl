import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import "./globals.css";
import { PrefsProvider } from "@/lib/i18n";
import { LANG_COOKIE, THEME_COOKIE, parseLang, parseTheme } from "@/lib/prefs";

export const metadata: Metadata = {
  title: { default: "HadCtrl · حدكنترول", template: "%s · HadCtrl" },
  description: "منصة متابعة الأداء والتنفيذ لمستشفى الحديثة العام — الأقسام والأهداف والمؤشرات والمهام والتقارير في مكان واحد.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2f6f7" },
    { media: "(prefers-color-scheme: dark)", color: "#0d181c" },
  ],
};

// Resolves "system" before first paint so there is no light flash in dark mode.
const themeScript = `(function(){try{var m=document.cookie.match(/(?:^|; )hc_theme=([^;]+)/);var t=m?m[1]:"system";if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const store = await cookies();
  const lang = parseLang(store.get(LANG_COOKIE)?.value);
  const theme = parseTheme(store.get(THEME_COOKIE)?.value);
  return (
    <html lang={lang} dir={lang === "ar" ? "rtl" : "ltr"} data-theme={theme === "system" ? undefined : theme} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <PrefsProvider initialLang={lang} initialTheme={theme}>{children}</PrefsProvider>
      </body>
    </html>
  );
}
