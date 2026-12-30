import terms from "../content/terms-of-service.md?raw";
import { LegalDocument } from "./legalMarkdown";
import { LegalPage } from "./LegalPage";

export function TermsOfService() {
  return (
    <LegalPage title="Terms of Service · Brain Expo">
      <LegalDocument markdown={terms} />
    </LegalPage>
  );
}
