'use client';
import { Menu, X } from 'lucide-react';
import { useState } from 'react';

const LINKS = [['#story', 'Story'], ['#compare', 'Compare'], ['#problems', 'Problems'], ['#filings', 'Filings']] as const;

export function Header() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-page" onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
      <div className="wrap flex h-16 items-center justify-between">
        <a href="#story" className="py-2 text-[17px] font-semibold">FileSure</a>
        <button type="button" className="-mr-3 grid size-11 place-items-center md:hidden" aria-expanded={open} aria-controls="menu" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>
          {open ? <X size={22} aria-hidden /> : <Menu size={22} aria-hidden />}
        </button>
        <nav id="menu" aria-label="Page sections" className={`${open ? 'block' : 'hidden'} absolute inset-x-0 top-16 border-b border-line bg-page px-5 pb-3 md:static md:block md:border-0 md:p-0`}>
          <ul className="md:flex md:gap-8">
            {LINKS.map(([href, label]) => (
              <li key={href}><a href={href} onClick={() => setOpen(false)} className="block py-3 text-[17px] hover:text-accent md:text-[15px]">{label}</a></li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
