export { requestPersist } from "./persist";
export { acceptUpdate, dismissUpdate, useUpdateWaiting } from "./update-store";
export { requestBackgroundSync } from "./background-sync";
export { promptInstall } from "./install-store";
export { shouldHintInstall } from "./install-offer";
export type { InstallOffer } from "./install-offer";
export { isInAppBrowser, isIos, isStandalone } from "./platform";
export { useInstallOffer } from "./useInstallOffer";
