import type {Metadata} from "next";
import PageContent from "@/components/new/layout/page-content";
import SettingsContent from "@/components/new/preferences/settings-content";

export const metadata: Metadata = {
    title: "Settings | Graveboards",
};

const Settings = () => (
    <PageContent>
        <SettingsContent/>
    </PageContent>
);

export default Settings;
