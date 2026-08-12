import { useState } from "react";
import { getDictionary } from "../../i18n";

export function TutorialDrawer() {
  const t = getDictionary("pt-BR");
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <div className="flex flex-col gap-2">
      {t.tutorials.map((card, i) => (
        <div key={card.title} className="rounded-md border border-border">
          <button
            onClick={() => setOpenIndex(openIndex === i ? null : i)}
            className="flex w-full items-center justify-between px-3 py-2 text-left text-sm"
            aria-expanded={openIndex === i}
          >
            <span>{card.title}</span>
            <span className="text-muted">{openIndex === i ? "−" : "+"}</span>
          </button>
          {openIndex === i && (
            <p className="border-t border-border px-3 py-2 text-sm text-muted">{card.body}</p>
          )}
        </div>
      ))}
    </div>
  );
}
