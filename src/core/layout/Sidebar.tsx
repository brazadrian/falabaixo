import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { Logo } from "@/core/brand/Logo";

export interface SidebarItem {
  id: string;
  label: string;
  icon?: LucideIcon;
  badge?: string | number;
  group?: "monitoring" | "alerts" | "automation" | "system";
}

export interface SidebarGroupConfig {
  id: "monitoring" | "alerts" | "automation" | "system";
  title: string;
}

const GROUPS: SidebarGroupConfig[] = [
  { id: "monitoring", title: "Monitoramento" },
  { id: "alerts", title: "Alertas & Efeitos" },
  { id: "automation", title: "Automação & Perfis" },
  { id: "system", title: "Sistema & Ajuda" },
];

interface Props {
  items: SidebarItem[];
  activeTab: string;
  onSelectTab: (id: string) => void;
}

/** Navegação categorizada com divisores visuais, física de mola e branding FalaBaixo. */
export function Sidebar({ items, activeTab, onSelectTab }: Props) {
  // Mapeamento automático de grupos caso não explicitado
  const itemGroupMap: Record<string, "monitoring" | "alerts" | "automation" | "system"> = {
    now: "monitoring",
    detection: "monitoring",
    visual: "alerts",
    sound: "alerts",
    profiles: "automation",
    schedule: "automation",
    permissions: "system",
    shortcuts: "system",
    appearance: "system",
    tutorials: "system",
    about: "system",
  };

  return (
    <nav
      aria-label="Navegação de Telas"
      className="sticky top-0 flex h-screen w-[222px] shrink-0 flex-col border-r border-border/80 bg-surface/70 backdrop-blur-md p-3 text-sm select-none"
    >
      {/* Topo do Menu com Logotipo Oficial */}
      <div className="mb-2 px-2 py-2 border-b border-border/60 pb-3">
        <Logo size="sm" showTagline={false} />
      </div>

      <div className="flex flex-1 flex-col gap-4 overflow-y-auto pr-1">
        {GROUPS.map((group) => {
          const groupItems = items.filter(
            (item) => (item.group || itemGroupMap[item.id]) === group.id,
          );
          if (groupItems.length === 0) return null;

          return (
            <div key={group.id} className="flex flex-col gap-1">
              <div className="px-2.5 pb-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-faint">
                  {group.title}
                </span>
              </div>

              <div className="flex flex-col gap-0.5">
                {groupItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectTab(item.id)}
                      aria-current={isActive ? "page" : undefined}
                      className={`group relative flex items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                        isActive
                          ? "text-text font-semibold shadow-sm"
                          : "text-muted hover:bg-elevated/40 hover:text-text"
                      }`}
                    >
                      {/* Fundo ativo animado deslizante */}
                      {isActive && (
                        <motion.div
                          layoutId="activeSidebarBackground"
                          className="absolute inset-0 rounded-xl bg-elevated shadow-sm ring-1 ring-border/70"
                          transition={{ type: "spring", stiffness: 500, damping: 35 }}
                        />
                      )}

                      <div className="relative z-10 flex items-center gap-2.5">
                        {Icon && (
                          <Icon
                            size={15}
                            aria-hidden
                            className={`transition-colors ${
                              isActive ? "text-accent" : "text-faint group-hover:text-muted"
                            }`}
                          />
                        )}
                        <span className="truncate">{item.label}</span>
                      </div>

                      {item.badge && (
                        <span className="relative z-10 rounded-full bg-accent/15 px-1.5 py-0.2 text-[9px] font-bold text-accent">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </nav>
  );
}
