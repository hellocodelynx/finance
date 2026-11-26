import "./globals.css";

export const metadata = {
  title: "Lumen | Expense & Budget",
  description: "Personal finance dashboard with budgets and predictive insights."
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
