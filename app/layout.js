import "./globals.css";

export const metadata = { title: "Préstamo de equipos" };

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
