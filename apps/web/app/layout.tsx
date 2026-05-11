import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pais en Datos | Explorador INEI",
  description: "Explorador educativo local para datos publicos INEI.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}

