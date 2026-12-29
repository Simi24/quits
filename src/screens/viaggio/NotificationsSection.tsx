import { Bell, BellSlash } from "@phosphor-icons/react";
import { useState } from "react";
import { Button, ErrorLine, useSingleFlight } from "../../components";
import { useDevice } from "../../device";
import { useNotifications } from "../../notifications";
import { Setting } from "./Setting";

interface NotificationsSectionProps {
  notify: (text: string) => void;
}

/** "Avvisami": asked only here, only on a tap (SPEC.md §3.21). Absent where it cannot work. */
export const NotificationsSection = ({ notify }: NotificationsSectionProps) => {
  const { t } = useDevice();
  const push = useNotifications();
  const [error, setError] = useState<string | null>(null);

  const toggle = useSingleFlight(async () => {
    setError(null);
    if (push.on) {
      if (!(await push.disable())) setError(t.alerts.failed);
      else notify(t.alerts.offNow);
      return;
    }
    const result = await push.enable();
    if (result === "on") notify(t.alerts.onNow);
    else setError(result === "denied" ? t.alerts.denied : t.alerts.failed);
  });

  if (!push.available) return null;
  return (
    <Setting title={t.alerts.title}>
      <p className="text-[13.5px] text-ink-2">{push.support === "needs_install" ? t.alerts.install : t.alerts.help}</p>
      {push.support === "ready" ? (
        <Button size="sm" variant={push.on ? "ghost" : "primary"} className="justify-self-start" disabled={toggle.busy} onClick={() => void toggle.run()}>
          {push.on ? <BellSlash size={18} weight="fill" aria-hidden="true" /> : <Bell size={18} weight="fill" aria-hidden="true" />}
          {push.on ? t.alerts.turnOff : t.alerts.turnOn}
        </Button>
      ) : null}
      {error ? <ErrorLine>{error}</ErrorLine> : null}
    </Setting>
  );
};
