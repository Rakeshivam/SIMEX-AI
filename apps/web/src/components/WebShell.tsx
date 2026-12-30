import type { LanguageCode } from "@simex/types";
import { SimexAppShell } from "./SimexAppShell";

export function WebShell({ language = "en" }: { language?: LanguageCode }) {
  return <SimexAppShell initialLanguage={language} />;
}
