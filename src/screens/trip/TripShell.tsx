import { lazy, Suspense, useEffect, useState } from "react";
import type { SuggestedSettlement } from "../../../domain";
import { FirstTip, Toast, useSingleFlight } from "../../components";
import { firstTipVisible, useDevice } from "../../device";
import { todayIso } from "../../format";
import { useKeepSubscribed } from "../../notifications";
import { useTrip } from "../../trip";
import type { OperationPayload } from "../../trip";
import { ExpenseDetail, ExpenseSheet } from "../expense";
import { HistoryOverlay } from "../history";
import { InAppBanner, InstallHint } from "../install";
import { PaySheet, SaldiScreen, SettlementDetail, SettlementSheet } from "../saldi";
import { SpeseScreen } from "../spese";
import { ViaggioScreen } from "../viaggio";
import { WrapUpSheet } from "../wrapup";
import { Fab } from "./Fab";
import { MergedNotice } from "./MergedNotice";
import { PariCelebration } from "./PariCelebration";
import { TabBar } from "./TabBar";
import type { Tab } from "./TabBar";
import { TripBar } from "./TripBar";
import { useCelebration } from "./useCelebration";
import { useToast } from "./useToast";

// The charts and their library load when the tab is first opened; the service worker precaches the chunk, so it works offline.
const GraficiScreen = lazy(() => import("../grafici").then((m) => ({ default: m.GraficiScreen })));

type OpenSheet =
  | { kind: "expense"; editingId: string | null }
  | { kind: "settle"; prefill: SuggestedSettlement | null }
  | { kind: "pay"; suggestion: SuggestedSettlement }
  | { kind: "settlement"; id: string }
  | { kind: "wrapup" };

interface TripShellProps {
  onLeave: () => void;
}

/** The trip: bar, the four tabs, the expense detail over them, sheets and toasts (SPEC.md §7.5). */
export const TripShell = ({ onLeave }: TripShellProps) => {
  const { t, tipSeen, markTipSeen } = useDevice();
  const { trip, record, recordMany, readOnly } = useTrip();
  const [tab, setTab] = useState<Tab>("spese");
  const [detailId, setDetailId] = useState<string | null>(null);
  const [sheet, setSheetState] = useState<OpenSheet | null>(null);
  const [printId, setPrintId] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [scrollToPayment, setScrollToPayment] = useState(false);
  const celebration = useCelebration(trip);
  const { toast, show, hide } = useToast();
  useKeepSubscribed();

  // A toast never sits on top of a sheet that has just opened.
  const setSheet = (next: OpenSheet | null) => {
    if (next) hide();
    setSheetState(next);
  };

  // The trip closes under an open sheet (another device, or a sync): the sheets that write give way to the closed-trip bar.
  useEffect(() => {
    if (readOnly) setSheetState((open) => (open?.kind === "expense" || open?.kind === "settle" || open?.kind === "pay" ? null : open));
  }, [readOnly]);

  // One transaction for every suggestion, once: a double tap must not pay anyone twice.
  const settleAll = useSingleFlight(async (suggestions: SuggestedSettlement[]) => {
    const date = todayIso();
    await recordMany(
      suggestions.map((s) => ({
        type: "SettlementRecorded",
        settlementId: crypto.randomUUID(),
        fromParticipantId: s.fromParticipantId,
        toParticipantId: s.toParticipantId,
        amount: s.amount,
        date,
      })),
    );
    show({ text: t.balances.recordedAll });
  });

  // "Aggiungi i tuoi dati" on a suggestion leads to the section in Viaggio, once the tab has drawn.
  useEffect(() => {
    if (tab === "viaggio" && scrollToPayment) {
      document.getElementById("payment-details")?.scrollIntoView({ block: "start" });
      setScrollToPayment(false);
    }
  }, [tab, scrollToPayment]);

  const detail = detailId ? trip.expenses.find((e) => e.id === detailId && !e.deleted) : undefined;
  const editing = sheet?.kind === "expense" && sheet.editingId ? trip.expenses.find((e) => e.id === sheet.editingId) : undefined;
  const openedSettlement = sheet?.kind === "settlement" ? trip.settlements.find((s) => s.id === sheet.id && !s.deleted) : undefined;

  /** "Annulla" after a delete: the toast goes at the first tap, so the restore is written once. */
  const offerUndo = (text: string, restore: OperationPayload, restoredText: string) =>
    show({
      text,
      action: {
        label: t.shell.undo,
        run: () => {
          hide();
          void record(restore).then(() => show({ text: restoredText }));
        },
      },
    });

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-paper">
      <TripBar onLeave={onLeave} />
      <MergedNotice />
      <InAppBanner />
      <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {tab === "spese" ? (
          <SpeseScreen printId={printId} onPrinted={() => setPrintId(null)} onOpenExpense={setDetailId} onOpenSettlement={(id) => setSheet({ kind: "settlement", id })} onOpenHistory={() => setHistoryOpen(true)} />
        ) : null}
        {tab === "saldi" ? (
          <SaldiScreen
            onRecord={(prefill) => setSheet({ kind: "settle", prefill })}
            onRecordAll={(s) => void settleAll.run(s)}
            notify={(text) => show({ text })}
            onOpenWrapUp={() => setSheet({ kind: "wrapup" })}
            onPay={(suggestion) => setSheet({ kind: "pay", suggestion })}
            onAddPaymentDetails={() => {
              setScrollToPayment(true);
              setTab("viaggio");
            }}
          />
        ) : null}
        {tab === "grafici" ? (
          <Suspense fallback={null}>
            <GraficiScreen />
          </Suspense>
        ) : null}
        {tab === "viaggio" ? (
          <ViaggioScreen
            notify={(text) => show({ text })}
            onOpenHistory={() => setHistoryOpen(true)}
            onOpenExpense={(id) => setSheet({ kind: "expense", editingId: id })}
            onOpenSettlement={(id) => setSheet({ kind: "settlement", id })}
          />
        ) : null}
      </main>
      {tab === "spese" && !readOnly ? (
        <Fab
          label={t.expenses.newExpense}
          onClick={() => {
            markTipSeen();
            setSheet({ kind: "expense", editingId: null });
          }}
        />
      ) : null}
      {tab === "spese" && firstTipVisible({ tipSeen, readOnly }) ? <FirstTip onClose={markTipSeen} /> : null}
      <TabBar
        tab={tab}
        onChange={(next) => {
          setPrintId(null);
          setTab(next);
        }}
      />

      {detail ? (
        <ExpenseDetail
          expense={detail}
          onClose={() => setDetailId(null)}
          onEdit={() => setSheet({ kind: "expense", editingId: detail.id })}
          onVersionRestored={() => show({ text: t.sync.conflictRestored })}
          onDeleted={(expenseId) => {
            setDetailId(null);
            offerUndo(t.expenses.deleted, { type: "ExpenseRestored", expenseId }, t.expenses.restoredExp);
          }}
        />
      ) : null}

      {sheet?.kind === "expense" && (sheet.editingId === null || editing) ? (
        <ExpenseSheet
          editing={editing ?? null}
          onClose={() => setSheet(null)}
          onSaved={(expenseId, created) => {
            setSheet(null);
            if (created) setPrintId(expenseId);
            show({ text: created ? t.expenses.saved : t.expenses.savedEdit });
          }}
        />
      ) : null}
      {sheet?.kind === "settle" ? (
        <SettlementSheet
          prefill={sheet.prefill}
          onClose={() => setSheet(null)}
          onSaved={() => {
            setSheet(null);
            show({ text: t.balances.recorded });
          }}
        />
      ) : null}
      {sheet?.kind === "pay" ? (
        <PaySheet
          suggestion={sheet.suggestion}
          onClose={() => setSheet(null)}
          onRecorded={() => {
            setSheet(null);
            show({ text: t.balances.recorded });
          }}
        />
      ) : null}
      {sheet?.kind === "wrapup" ? <WrapUpSheet onClose={() => setSheet(null)} notify={(text) => show({ text })} /> : null}
      {openedSettlement ? (
        <SettlementDetail
          settlement={openedSettlement}
          onClose={() => setSheet(null)}
          onDeleted={(settlementId) => {
            setSheet(null);
            offerUndo(t.balances.setDeleted, { type: "SettlementRestored", settlementId }, t.balances.setRestored);
          }}
        />
      ) : null}
      {historyOpen ? <HistoryOverlay onClose={() => setHistoryOpen(false)} notify={(text) => show({ text })} /> : null}
      {celebration.celebrating ? <PariCelebration onClose={celebration.done} /> : null}
      {toast ? <Toast text={toast.text} action={toast.action} /> : null}
      <InstallHint />
    </div>
  );
};
