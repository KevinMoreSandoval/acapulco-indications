import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";


const poppins = localFont({
  src: [
    { path: "./fonts/Poppins-Regular.ttf", weight: "400", style: "normal" },
    { path: "./fonts/Poppins-Medium.ttf", weight: "500", style: "normal" },
    { path: "./fonts/Poppins-SemiBold.ttf", weight: "600", style: "normal" },
    { path: "./fonts/Poppins-Bold.ttf", weight: "700", style: "normal" },
  ],
  display: "swap",
  variable: "--font-poppins",
});
export const metadata: Metadata = {
  title: "Centro de Salud Acapulco: Laboratorio clínico",
  description: "Revisa qué estudios realizamos, cómo prepararte y a qué hora llegar para tu toma de muestras.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={poppins.variable}>
      <body>{children}</body>
    </html>
  );
}
