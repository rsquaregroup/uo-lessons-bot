import './globals.css';

export const metadata = {
  title: 'Lessons Learned Bot — Oxford PMO',
  description: 'Ask about lessons learned from past University of Oxford projects',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
