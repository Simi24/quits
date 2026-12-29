import { ShareNetwork } from "@phosphor-icons/react";
import { useMemo } from "react";
import { Button, Sheet } from "../../components";
import { useDevice } from "../../device";
import { useTrip } from "../../trip";
import { RecapSheet } from "../saldi/RecapSheet";
import { wrapUpFacts, wrapUpText } from "./facts";
import { useShareWrapUp } from "./useShareWrapUp";

interface WrapUpSheetProps {
  onClose: () => void;
  notify: (text: string) => void;
}

/** "Il viaggio in breve": the picture that gets shared is what is shown (SPEC.md §3.20). */
export const WrapUpSheet = ({ onClose, notify }: WrapUpSheetProps) => {
  const { t, lang } = useDevice();
  const { trip, money, nameOf } = useTrip();
  const facts = useMemo(() => wrapUpFacts({ trip, lang, t: t.wrapup, money, nameOf }), [trip, lang, t, money, nameOf]);
  const wrap = useShareWrapUp(facts, notify);

  return (
    <>
      <Sheet
        title={t.wrapup.title}
        onClose={onClose}
        footer={
          <Button wide onClick={() => void wrap.share()}>
            <ShareNetwork size={20} weight="bold" aria-hidden="true" />
            {t.wrapup.share}
          </Button>
        }
      >
        <div className="px-4 pt-1 pb-5">
          {wrap.image ? <img src={wrap.image.url} alt={t.wrapup.alt} className="anim-print w-full rounded-[14px]" data-testid="wrapup-image" /> : null}
          <pre className="sr-only" data-testid="wrapup-text">
            {wrapUpText(facts)}
          </pre>
        </div>
      </Sheet>
      {wrap.manualText ? <RecapSheet text={wrap.manualText} onClose={wrap.closeManual} /> : null}
    </>
  );
};
