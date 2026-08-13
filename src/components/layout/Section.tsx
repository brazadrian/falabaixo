import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { motion } from "framer-motion";

interface Props {
  id: string;
  title: string;
  description?: string;
  icon?: LucideIcon;
  children: ReactNode;
}

export function Section({ id, title, description, icon: Icon, children }: Props) {
  return (
    <motion.section
      id={id}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      className="card scroll-mt-24 p-5"
    >
      <div className="flex items-start gap-3">
        {Icon && (
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-elevated text-muted">
            <Icon size={15} aria-hidden />
          </span>
        )}
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold text-text">{title}</h2>
          {description && (
            <p className="mt-0.5 max-w-prose text-sm leading-relaxed text-muted">{description}</p>
          )}
        </div>
      </div>
      <div className="mt-4">{children}</div>
    </motion.section>
  );
}
