import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

export const useKeyboardShortcuts = () => {
    const navigate = useNavigate();

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            // Ignore if input focused
            if (["INPUT", "TEXTAREA", "SELECT"].includes((e.target as HTMLElement).tagName)) return;

            if (e.ctrlKey || e.metaKey) {
                if (e.key === "b" || e.key === "B") {
                    // Global Search (handled by CommandPalette, but maybe explicit shortcut?)
                }
            }

            // Single keys
            switch (e.key) {
                case "h":
                case "H":
                    navigate("/admin/dashboard");
                    break;
                case "p":
                case "P":
                    navigate("/admin/lenders"); // P for Prestamistas
                    break;
                case "c":
                case "C":
                    navigate("/admin/clients");
                    break;
                case "m":
                case "M":
                    navigate("/admin/map");
                    break;
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [navigate]);
};
