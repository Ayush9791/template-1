import "./globals.css";

export const metadata = {
  title: "Pharmacy Website & Stock Manager",
  description: "A configurable pharmacy website and inventory management template."
};

export default function RootLayout({ children }) {
  return <html lang="en"><body>{children}</body></html>;
}
