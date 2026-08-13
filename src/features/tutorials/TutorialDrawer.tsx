import { useMemo, useState } from "react";
import {
  BookOpen,
  ChevronDown,
  Bell,
  SlidersHorizontal,
  ShieldCheck,
  MonitorCog,
  Lightbulb,
  Search,
  CheckCircle2,
} from "lucide-react";
import { getDictionary } from "@/core/i18n";
import type { TutorialCategory } from "@/core/i18n/pt-BR";
import { OS_LABEL, usePlatform } from "@/core/hooks/usePlatform";

const TAB_ORDER: TutorialCategory[] = ["general", "alerts", "tuning", "os", "privacy"];

const TAB_ICON: Record<TutorialCategory, typeof BookOpen> = {
  general: BookOpen,
  alerts: Bell,
  tuning: SlidersHorizontal,
  os: MonitorCog,
  privacy: ShieldCheck,
};

/** Tutoriais interativos e explicativos com busca, passos detalhados e dicas práticas. */
export function TutorialDrawer() {
  const t = getDictionary("pt-BR");
  const os = usePlatform();
  const [tab, setTab] = useState<TutorialCategory>("general");
  const [openTitle, setOpenTitle] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const cards = useMemo(() => {
    return t.tutorials.filter((c) => {
      const matchCategory = searchQuery.trim() ? true : c.category === tab;
      const matchOs = !c.os || c.os === os;
      const matchSearch =
        !searchQuery.trim() ||
        c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.body.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.steps?.some((s) => s.toLowerCase().includes(searchQuery.toLowerCase())) ||
        c.tip?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.badge?.toLowerCase().includes(searchQuery.toLowerCase());

      return matchCategory && matchOs && matchSearch;
    });
  }, [t.tutorials, tab, os, searchQuery]);

  return (
    <div className="flex flex-col gap-5">
      {/* Campo de Busca Rápida */}
      <div className="relative">
        <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Buscar tutoriais, dicas ou dúvidas (ex: microfone, jogo, atalho, ruído)..."
          className="input w-full pl-9 text-xs"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted hover:text-text"
          >
            Limpar
          </button>
        )}
      </div>

      {/* Abas por Categoria */}
      {!searchQuery && (
        <div role="tablist" aria-label="Categorias de tutorial" className="flex flex-wrap gap-1.5">
          {TAB_ORDER.map((id) => {
            const Icon = TAB_ICON[id];
            const active = tab === id;
            return (
              <button
                key={id}
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setTab(id);
                  setOpenTitle(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                  active
                    ? "bg-accent text-[#0F1113] shadow-sm font-bold"
                    : "bg-elevated/40 text-muted hover:bg-elevated hover:text-text border border-border/60"
                }`}
              >
                <Icon size={14} strokeWidth={2.2} aria-hidden />
                {id === "os" ? `${t.tutorialTabs.os} (${OS_LABEL[os]})` : t.tutorialTabs[id]}
              </button>
            );
          })}
        </div>
      )}

      {/* Lista de Cards de Tutorial */}
      <div className="flex flex-col gap-3">
        {cards.map((card) => {
          const open = openTitle === card.title || Boolean(searchQuery.trim());
          return (
            <div
              key={card.title}
              className={`overflow-hidden rounded-2xl border transition-all ${
                open
                  ? "border-accent/40 bg-elevated/40 shadow-sm"
                  : "border-border/70 bg-surface/70 hover:border-borderStrong hover:bg-elevated/20"
              }`}
            >
              <button
                type="button"
                onClick={() => setOpenTitle(open && !searchQuery.trim() ? null : card.title)}
                aria-expanded={open}
                className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-sm font-semibold text-text"
              >
                <div className="flex items-center gap-2.5 flex-wrap">
                  {card.badge && (
                    <span className="rounded-md bg-accent/15 px-2 py-0.5 text-[10px] font-bold text-accent">
                      {card.badge}
                    </span>
                  )}
                  <span>{card.title}</span>
                </div>
                <ChevronDown
                  size={16}
                  aria-hidden
                  className={`shrink-0 text-muted transition-transform duration-200 ${
                    open ? "rotate-180 text-accent" : ""
                  }`}
                />
              </button>

              {open && (
                <div className="flex flex-col gap-3 border-t border-border/50 px-4 py-3.5 text-xs leading-relaxed">
                  <p className="text-muted leading-relaxed">{card.body}</p>

                  {/* Passos detalhados */}
                  {card.steps && card.steps.length > 0 && (
                    <div className="flex flex-col gap-1.5 rounded-xl border border-border/60 bg-elevated/30 p-3">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-faint">
                        Instruções passo a passo:
                      </span>
                      <div className="flex flex-col gap-1.5 mt-0.5">
                        {card.steps.map((step, idx) => (
                          <div key={idx} className="flex items-start gap-2 text-text/90">
                            <CheckCircle2 size={13} className="shrink-0 text-accent mt-0.5" />
                            <span>{step}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Dica em destaque */}
                  {card.tip && (
                    <div className="flex items-start gap-2 rounded-xl border border-accent/20 bg-accent/5 px-3 py-2.5 text-muted">
                      <Lightbulb size={14} className="shrink-0 text-accent mt-0.5" />
                      <div>
                        <strong className="text-accent">Dica:</strong> {card.tip}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {cards.length === 0 && (
          <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border/80 p-8 text-center">
            <BookOpen size={24} className="text-faint" />
            <p className="text-sm font-semibold text-text">Nenhum tutorial encontrado</p>
            <p className="text-xs text-muted">
              Tente buscar por outro termo ou selecione uma categoria diferente.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
