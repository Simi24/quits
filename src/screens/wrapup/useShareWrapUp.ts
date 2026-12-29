import { useEffect, useState } from "react";
import { useDevice } from "../../device";
import { drawWrapUp } from "./draw";
import { wrapUpText } from "./facts";
import type { WrapUpFacts } from "./facts";

const cancelled = (error: unknown) => error instanceof DOMException && error.name === "AbortError";

/**
 * Shares the picture; where files cannot be shared, the same facts as text. The picture is drawn ahead,
 * because a share sheet only opens straight after the tap.
 */
export function useShareWrapUp(facts: WrapUpFacts, notify: (text: string) => void) {
  const { t } = useDevice();
  const [image, setImage] = useState<{ file: File; url: string } | null>(null);
  const [manualText, setManualText] = useState<string | null>(null);
  const key = JSON.stringify(facts);

  useEffect(() => {
    let url: string | null = null;
    let live = true;
    void drawWrapUp(JSON.parse(key) as WrapUpFacts).then((blob) => {
      if (!live || !blob) return;
      url = URL.createObjectURL(blob);
      setImage({ file: new File([blob], "quits.png", { type: "image/png" }), url });
    });
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [key]);

  const share = async () => {
    const text = wrapUpText(facts);
    const data = image && navigator.canShare?.({ files: [image.file] }) ? { files: [image.file] } : { title: facts.name, text };
    if (typeof navigator.share === "function") {
      try {
        await navigator.share(data);
        return;
      } catch (error) {
        if (cancelled(error)) return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      notify(t.balances.summaryCopied);
    } catch {
      setManualText(text);
    }
  };

  return { image, share, manualText, closeManual: () => setManualText(null) };
}
