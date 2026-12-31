package ph.twoc.shell;

/** The few words the app itself shows. The drivers' and riders' apps are in Tagalog, like their pages. */
final class T {
    private static String t(String en, String tl) { return BuildConfig.TAGALOG ? tl : en; }

    static final String UPDATE_TITLE = t("New update", "May bagong update");
    static final String UPDATE_TEXT = t("Version %1$s of %2$s is ready (%3$s). Install it now? Your log-in stays.",
            "Handa na ang version %1$s ng %2$s (%3$s). I-install na ngayon? Mananatili ang log-in ninyo.");
    static final String UPDATE_NOW = t("Install update", "I-install ang update");
    static final String LATER = t("Later", "Mamaya");
    static final String GETTING = t("Downloading the update…", "Dina-download ang update…");
    static final String CANCEL = t("Cancel", "Kanselahin");
    static final String FAILED = t("The update could not be downloaded. Check the internet and try again.",
            "Hindi na-download ang update. Tingnan ang internet at subukan muli.");
    static final String ALLOW_TITLE = t("One permission first", "Isang pahintulot muna");
    static final String ALLOW_TEXT = t("On the next screen, turn on \"Allow from this source\" for %s, then go back here.",
            "Sa susunod na screen, i-on ang \"Allow from this source\" para sa %s, tapos bumalik dito.");
    static final String GO_ON = t("Continue", "Ituloy");
    static final String AGAIN = t("Try again", "Subukan muli");
    static final String NO_SIGNAL = t("%s could not open.\nCheck the internet connection.", "Hindi mabuksan ang %s.\nTingnan ang internet.");
    static final String SAVED = t("Saved in Downloads", "Na-save sa Downloads");
    static final String OPEN = t("Open", "Buksan");
    static final String OK = "OK";
    static final String SAVE_FAILED = t("The file could not be saved.", "Hindi na-save ang file.");
    static final String CHOOSE = t("Choose a file", "Pumili ng file");
    static final String CHANNEL = t("Notifications of 2C", "Mga abiso ng 2C");
    static final String RADIO = t("2C radio", "Radyo ng 2C");
    static final String RADIO_ON = t("Heard also while the phone is locked", "Maririnig kahit naka-lock ang phone");
    static final String NO_APP = t("No app on this phone can open this.", "Walang app sa phone na makakabukas nito.");

    private T() { }
}
