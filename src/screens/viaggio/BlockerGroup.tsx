import { CaretRight } from "@phosphor-icons/react";

interface BlockerGroupProps {
  title: string;
  items: { id: string; label: string; amount: string }[];
  onOpen: (id: string) => void;
}

/** One reason the removal waits, and the expenses or settlements behind it. */
export const BlockerGroup = ({ title, items, onOpen }: BlockerGroupProps) =>
  items.length === 0 ? null : (
    <section className="grid gap-1">
      <h3 className="text-sm font-semibold">{title}</h3>
      <ul className="[&>li+li]:border-t-[1.5px] [&>li+li]:border-dashed [&>li+li]:border-line">
        {items.map((item) => (
          <li key={item.id}>
            <button type="button" className="flex min-h-[52px] w-full items-center gap-3 text-left" onClick={() => onOpen(item.id)}>
              <span className="min-w-0 grow truncate font-semibold">{item.label}</span>
              <span className="num">{item.amount}</span>
              <CaretRight size={18} weight="bold" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
