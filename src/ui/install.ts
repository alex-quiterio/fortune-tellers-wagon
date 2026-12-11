/** Offline use: registers the service worker that stores the app, and offers to install it. */
import { $ } from "./dom.ts";

/** Chromium's install prompt event; not in the standard DOM types. */
interface InstallPrompt extends Event {
  prompt: () => Promise<unknown>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const installed = (): boolean =>
  matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

function howTo(): string {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua)) return "To install: tap Share, then \u201CAdd to Home Screen\u201D.";
  if (/Safari/.test(ua) && !/Chrome|Chromium|Edg/.test(ua)) return "To install: in the File menu, choose \u201CAdd to Dock\u201D.";
  if (/Firefox/.test(ua)) return "Firefox on a computer cannot install apps, but this page now opens here without internet.";
  return "To install: open the browser menu and choose \u201CInstall app\u201D or \u201CAdd to Home screen\u201D.";
}

function say(text: string): void {
  $("keepSay").textContent = text;
}

function showHow(): void {
  const how = $("keepHow");
  how.hidden = installed() || !$("install").hidden;
  how.textContent = howTo();
}

async function store(): Promise<void> {
  if (!("serviceWorker" in navigator)) {
    say("This browser cannot keep the cards for use without internet.");
    return;
  }
  say("Packing the wagon: storing all 78 cards on this device\u2026");
  /* A stored copy opened this page. When a newer one finishes downloading, offer it; never reload mid-reading. */
  if (navigator.serviceWorker.controller) {
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      $("fresh").hidden = false;
    });
  }
  try {
    await navigator.serviceWorker.register("sw.js");
    await navigator.serviceWorker.ready;
    say(
      installed()
        ? "Installed. Everything is stored on this device and opens without internet."
        : "Packed. Everything is stored on this device, so this page opens without internet.",
    );
    showHow();
  } catch {
    say("The cards could not be stored for use without internet. It needs a normal (not private) window, over https.");
  }
}

export function initInstall(): void {
  let prompt: InstallPrompt | null = null;
  const button = $("install");
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    prompt = e as InstallPrompt;
    button.hidden = false;
    showHow();
  });
  button.addEventListener("click", () => {
    if (!prompt) return;
    void prompt.prompt();
    void prompt.userChoice.then(() => {
      prompt = null;
      button.hidden = true;
      showHow();
    });
  });
  window.addEventListener("appinstalled", () => {
    button.hidden = true;
    $("keepHow").hidden = true;
    say("Installed. Everything is stored on this device and opens without internet.");
  });
  $("freshGo").addEventListener("click", () => location.reload());
  void store();
}
