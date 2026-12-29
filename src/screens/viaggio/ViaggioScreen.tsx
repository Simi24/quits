import { DevicePreferences } from "../../components";
import { useDevice } from "../../device";
import { useTrip } from "../../trip";
import { InstallCard } from "../install";
import { NotificationsSection } from "./NotificationsSection";
import { CategoriesSection } from "./CategoriesSection";
import { CurrencySection } from "./CurrencySection";
import { DefaultSplitSection } from "./DefaultSplitSection";
import { ExportSection } from "./ExportSection";
import { HistorySection } from "./HistorySection";
import { IdentitySection } from "./IdentitySection";
import { ParticipantsSection } from "./ParticipantsSection";
import { PaymentDetailsSection } from "./PaymentDetailsSection";
import { CloseSection } from "./CloseSection";
import { DeleteSection } from "./DeleteSection";
import { Setting } from "./Setting";
import { TripDetailsSection } from "./TripDetailsSection";
import { TripFooter } from "./TripFooter";
import { TripLinkSection } from "./TripLinkSection";

interface ViaggioScreenProps {
  notify: (text: string) => void;
  onOpenHistory: () => void;
  onOpenExpense: (id: string) => void;
  onOpenSettlement: (id: string) => void;
}

/** Viaggio: identity, the trip's name and dates, participants, default split, categories, currency, export, this device, the footer (SPEC.md §7.6 item 12). */
export const ViaggioScreen = ({ notify, onOpenHistory, onOpenExpense, onOpenSettlement }: ViaggioScreenProps) => {
  const { t } = useDevice();
  const { trip } = useTrip();
  return (
    <div className="px-4 pt-0.5 pb-8">
      <IdentitySection notify={notify} />
      <InstallCard />
      <NotificationsSection notify={notify} />
      {/* Keyed by what they show, so a change that arrives from elsewhere (a rename, a merge) resets the form. */}
      <TripDetailsSection key={`${trip.name}|${trip.from}|${trip.to}`} onSaved={() => notify(t.manage.tripSaved)} />
      <TripLinkSection notify={notify} />
      <ParticipantsSection notify={notify} onOpenExpense={onOpenExpense} onOpenSettlement={onOpenSettlement} />
      <PaymentDetailsSection notify={notify} />
      <DefaultSplitSection key={JSON.stringify(trip.defaultSplit)} onSaved={() => notify(t.expenses.savedEdit)} />
      <CategoriesSection notify={notify} />
      <CurrencySection onChanged={() => notify(t.manage.currencyChanged)} />
      <ExportSection notify={notify} />
      <Setting title={t.settings.device}>
        <DevicePreferences />
      </Setting>
      <HistorySection onOpen={onOpenHistory} />
      <CloseSection notify={notify} />
      <DeleteSection />
      <TripFooter />
    </div>
  );
};
