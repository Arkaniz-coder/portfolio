import { afterEach, describe, expect, it, vi } from "vitest";
import { jumpToTop } from "@/lib/scroll";

describe("retour en haut de page sans défilement doux", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("demande un retour « instant » au navigateur qui le connaît", () => {
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    jumpToTop();
    expect(scrollTo).toHaveBeenCalledTimes(1);
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: "instant" });
  });

  it("sur un navigateur ancien qui refuse « instant », remonte quand même au lieu de lever une erreur", () => {
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(((...args: unknown[]) => {
      const options = args[0] as ScrollToOptions | undefined;
      if (options && typeof options === "object" && (options.behavior as string) === "instant") {
        throw new TypeError("The provided value 'instant' is not a valid enum value of type ScrollBehavior.");
      }
    }) as typeof window.scrollTo);
    expect(() => jumpToTop()).not.toThrow();
    expect(scrollTo).toHaveBeenLastCalledWith(0, 0);
  });
});
