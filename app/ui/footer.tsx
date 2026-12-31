import Link from "next/link";

const links = [
  { name: "GitHub", href: "https://github.com/tomroffe" },
  { name: "RSS", href: "/blog/feed.xml" },
];

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 text-sm text-slate-500 print:hidden dark:border-slate-800 dark:text-slate-400">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6">
        <Link href="/" className="hover:text-slate-900 dark:hover:text-white">
          Tom Roffe
        </Link>
        <ul className="flex gap-5">
          {links.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                className="hover:text-slate-900 dark:hover:text-white"
              >
                {link.name}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
