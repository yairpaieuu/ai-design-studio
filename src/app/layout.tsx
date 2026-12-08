import type { Metadata } from 'next';
import {
  DM_Serif_Display,
  JetBrains_Mono,
  Noto_Sans_Myanmar,
  Noto_Serif_Myanmar,
  Playfair_Display,
  Plus_Jakarta_Sans,
  Space_Grotesk,
  Syne,
} from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-plus-jakarta',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-playfair',
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-space-grotesk',
});

const syne = Syne({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--font-syne',
});

const dmSerif = DM_Serif_Display({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-dm-serif',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-jetbrains-mono',
});

const notoSansMyanmar = Noto_Sans_Myanmar({
  subsets: ['myanmar'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-noto-sans-myanmar',
});

const notoSerifMyanmar = Noto_Serif_Myanmar({
  subsets: ['myanmar'],
  weight: ['400', '600', '700'],
  variable: '--font-noto-serif-myanmar',
});

export const metadata: Metadata = {
  title: 'AI Design Studio — Trainable Social Media Graphic Designer',
  description:
    'Human-like social media graphic designer powered by OpenAI API with trainable design knowledge, visual reference DNA, font specimen intelligence, and Vision critique.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${playfair.variable} ${spaceGrotesk.variable} ${syne.variable} ${dmSerif.variable} ${jetbrainsMono.variable} ${notoSansMyanmar.variable} ${notoSerifMyanmar.variable} dark h-full antialiased`}
    >
      <body className="min-h-full bg-zinc-950 text-zinc-100 font-sans">{children}</body>
    </html>
  );
}
