import type { Dictionary } from "../dictionary";
import { balances } from "./balances";
import { charts } from "./charts";
import { create } from "./create";
import { expenses } from "./expenses";
import { history } from "./history";
import { manage } from "./manage";
import { removal } from "./removal";
import { wrapup } from "./wrapup";
import { onboarding } from "./onboarding";
import { privacy } from "./privacy";
import { payment } from "./payment";
import { pwa } from "./pwa";
import { settings } from "./settings";
import { shell } from "./shell";
import { sync } from "./sync";
import { totals } from "./totals";

export const en: Dictionary = { shell, create, expenses, balances, charts, settings, manage, removal, wrapup, totals, sync, history, privacy, onboarding, pwa, payment };
