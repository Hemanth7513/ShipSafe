import React from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import FaqSection from '@/components/FaqSection';

export default function FaqPage() {
  return (
    <div className="min-h-screen text-neutral-100 flex flex-col selection:bg-white selection:text-black relative overflow-x-hidden">
      <Header />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 md:py-14 z-10">
        <FaqSection />
      </main>

      <Footer subtitle="Documentation & FAQ" />
    </div>
  );
}
