import { MagicWand } from "@phosphor-icons/react";
import { useEffect, useId, useRef, useState } from "react";
import { Button } from "../../../components";
import { useDevice } from "../../../device";
import { useTrip } from "../../../trip";
import { createScene } from "./scene";
import type { GraphData } from "./types";

interface DebtGraphProps {
  data: GraphData;
}

/** Who owes whom as a graph that untangles into the suggested payments (SPEC.md §7.6 item 8). */
export const DebtGraph = ({ data }: DebtGraphProps) => {
  const { t } = useDevice();
  const { money } = useTrip();
  const [simplified, setSimplified] = useState(false);
  const svg = useRef<SVGSVGElement>(null);
  const scene = useRef<ReturnType<typeof createScene> | null>(null);
  const wanted = useRef(simplified);
  const id = `dg-arrow-${useId().replaceAll(":", "")}`;
  // The scene is rebuilt only when what it draws changes, not on every render of the trip.
  const signature = JSON.stringify(data);

  useEffect(() => {
    scene.current = createScene(svg.current!, JSON.parse(signature) as GraphData, id, wanted.current);
    return () => scene.current?.destroy();
  }, [signature, id]);
  useEffect(() => {
    wanted.current = simplified;
    scene.current?.setSimplified(simplified);
  }, [simplified]);

  const shown = simplified ? data.payments : data.debts;
  return (
    <section aria-labelledby={`${id}-title`} className="grid gap-2.5" data-testid="debt-graph">
      <h2 id={`${id}-title`} className="display mt-3.5 text-[calc(20px*var(--d-scale))]">
        {t.graph.title}
      </h2>
      <div className="debt-graph rounded-[14px] border-b-[1.5px] border-line bg-receipt p-1.5">
        <svg ref={svg} role="group" aria-label={t.graph.title} />
      </div>
      <p className="num text-center font-bold" aria-live="polite">
        {simplified ? t.graph.enough(data.payments.length) : t.graph.tangled(data.debts.length)}
      </p>
      <Button wide onClick={() => setSimplified(!simplified)}>
        <MagicWand size={20} weight="fill" aria-hidden="true" />
        {simplified ? t.graph.back : t.graph.magic}
      </Button>
      <ul className="sr-only">
        {shown.map((e) => (
          <li key={`${e.from}-${e.to}`}>{t.graph.owes(data.people[e.from]!.name, data.people[e.to]!.name, money(e.amount))}</li>
        ))}
      </ul>
    </section>
  );
};
