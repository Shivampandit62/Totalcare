import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Professional Dashboard',
};

export default function ProviderLayout({ children }: { children: React.ReactNode }) {
  return children;
}
