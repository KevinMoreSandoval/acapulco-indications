import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";


const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
});
export const metadata: Metadata = {
  title: "Centro de Salud Acapulco: Laboratorio clínico",
  description: "Revisa qué estudios realizamos, cómo prepararte y a qué hora llegar para tu toma de muestras.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${poppins.variable} ${poppins.variable}`}>
      <body>{children}</body>
    </html>
  );
}
