import './globals.css';
export const metadata = { title: 'The Kickhouse KE', description: 'Online shoe store in Nairobi. Order on WhatsApp.' };
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' };
export default function Layout({ children }) {
  return <html lang="en"><head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&display=swap" /></head><body>{children}</body></html>;
}
