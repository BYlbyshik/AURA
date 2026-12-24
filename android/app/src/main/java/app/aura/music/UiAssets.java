package app.aura.music;

import java.util.Arrays;
import java.util.Collections;
import java.util.HashSet;
import java.util.Set;

/** Bundled UI files served by the offline WebView. Media has separate routes. */
final class UiAssets {
    private static final Set<String> ALLOWED = Collections.unmodifiableSet(new HashSet<>(Arrays.asList(
        "index.html", "style.css", "app.js", "visualizer.js", "experience.js", "experience.css",
        "logo.svg", "locales.js", "i18n.js", "onboarding.css", "import-settings.js", "server-ui.js", "visual-response.js", "updates.js", "storage.js", "library-sort.js", "telegram.js", "components.js"
    )));

    private UiAssets() {}

    static boolean allows(String name) {
        return ALLOWED.contains(name);
    }
}
