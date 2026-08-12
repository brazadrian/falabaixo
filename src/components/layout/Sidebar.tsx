import { useEffect, useRef, useState } from "react";

export interface SidebarItem {
  id: string;
  label: string;
}

interface Props {
  items: SidebarItem[];
}

/** Âncoras da página única (GOAL §13.1): scrollIntoView + IntersectionObserver
 * marca a seção ativa. Não é roteamento — é uma página só. */
export function Sidebar({ items }: Props) {
  const [active, setActive] = useState(items[0]?.id);
  const observer = useRef<IntersectionObserver | null>(null);

  useEffect(() => {
    observer.current = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible.length > 0) {
          setActive(visible[0].target.id);
        }
      },
      { rootMargin: "-20% 0px -70% 0px" },
    );
    for (const item of items) {
      const el = document.getElementById(item.id);
      if (el) observer.current.observe(el);
    }
    return () => observer.current?.disconnect();
  }, [items]);

  function goTo(id: string) {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <nav aria-label="Seções" className="flex w-[200px] shrink-0 flex-col gap-1 p-4 text-sm">
      {items.map((item) => (
        <button
          key={item.id}
          onClick={() => goTo(item.id)}
          aria-current={active === item.id ? "true" : undefined}
          className={`rounded-md px-2 py-1.5 text-left hover:bg-surface ${
            active === item.id ? "bg-surface font-medium text-text" : "text-muted"
          }`}
        >
          {item.label}
        </button>
      ))}
    </nav>
  );
}
