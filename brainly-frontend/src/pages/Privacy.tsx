import privacy from "../content/privacy-policy.md?raw";
import { LegalDocument } from "./legalMarkdown";
import { LegalPage } from "./LegalPage";

export function PrivacyPolicy() {
  return (
    <LegalPage title="Privacy Policy · Brain Expo">
      <LegalDocument markdown={privacy} />
    </LegalPage>
  );
}
