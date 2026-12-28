import Script from 'next/script';

export const metadata = {
  title: 'PulseTrade AI | US & JSE Buy/Sell Signal Scanner',
  description: 'Automated RSI and EMA Crossover Buy/Sell signal scanner for US and JSE stocks.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="dark">
      <head>
        <Script src="https://tailwindcss.com" strategy="beforeInteractive" />
      </head>
      <body className="bg-slate-950 text-slate-100 antialiased min-h-screen">
        {children}
      </body>
    </html>
  );
}
