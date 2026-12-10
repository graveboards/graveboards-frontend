import type {Metadata} from "next";
import PageContent from "@/components/new/layout/page-content";
import SettingsContent from "@/components/new/preferences/settings-content";

export const metadata: Metadata = {
    title: "Settings",
    robots: {index: false, follow: true},
};

const Settings = () => (
    <PageContent>
        <SettingsContent/>
    </PageContent>
);

export default Settings;
