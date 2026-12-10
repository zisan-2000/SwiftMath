"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Bell, Check, Download, EllipsisVertical, Home, Monitor, Plus, Share, Smartphone, Zap } from "lucide-react";
import { trackPwaEvent } from "@/lib/pwa-analytics";
import { detectInstallPlatform } from "@/lib/pwa";
import { usePwaInstall } from "@/components/pwa/pwa-install-provider";
import { Button } from "@/components/ui/button";
import "./personal.css";

const guides = {
  Android: [
    { title: "Open the browser menu", text: "In Chrome, tap the three dots in the browser toolbar.", Icon: EllipsisVertical },
    { title: "Choose Install app", text: "Look for Install app or Add to Home screen.", Icon: Download },
    { title: "Confirm and open", text: "Confirm the prompt, then find the app on your home screen.", Icon: Home },
  ],
  "iPhone or iPad": [
    { title: "Open this page in Safari", text: "If you opened it inside another app, use Open in Safari first.", Icon: Smartphone },
    { title: "Open the Share menu", text: "In the Safari toolbar, tap Share.", Icon: Share },
    { title: "Add to Home Screen", text: "Choose Add to Home Screen, then tap Add. Open the new icon from your home screen.", Icon: Plus },
  ],
  Desktop: [
    { title: "Open Chrome or Edge", text: "Use a browser that supports installing web apps.", Icon: Monitor },
    { title: "Find the install option", text: "Look near the address bar or under Apps in the browser menu.", Icon: Download },
    { title: "Confirm and launch", text: "Confirm, then open the app from your computer’s app launcher.", Icon: Check },
  ],
} as const;
type Device = keyof typeof guides;
type PromptStatus = "idle" | "working" | "accepted" | "dismissed" | "unavailable";

export function StudentInstallation({ appName, icon }: { appName: string; icon: ReactNode }) {
  const { ready, platform, installationConfirmed, canNativeInstall, promptInstall } = usePwaInstall();
  const [chosen, setChosen] = useState<Device | null>(null);
  const [step, setStep] = useState(0);
  const [promptStatus, setPromptStatus] = useState<PromptStatus>("idle");
  const detected = platform === "android" ? "Android" : platform.startsWith("ios-") ? "iPhone or iPad" : "Desktop";
  const device = chosen ?? detected;
  const steps = guides[device];
  const current = steps[step];
  const inApp = platform === "ios-in-app" || platform === "ios-non-safari";

  useEffect(() => {
    trackPwaEvent("pwa_help_opened", { platform: detectInstallPlatform(window.navigator.userAgent) });
  }, []);

  async function install() {
    if (!canNativeInstall || promptStatus === "working" || installationConfirmed) return;
    setPromptStatus("working");
    trackPwaEvent("pwa_install_clicked", { platform, source: "install_button", native: true });
    const outcome = await promptInstall();
    setPromptStatus(outcome);
    if (outcome !== "unavailable") trackPwaEvent(outcome === "accepted" ? "pwa_install_accepted" : "pwa_install_declined", { platform });
  }

  return (
    <div className="student-v6 v6-personal v6-install">
      <section className="v6-install-hero" aria-labelledby="v6-install-title">
        <div>
          <h2 id="v6-install-title">Learning, one tap away</h2>
          <p>Keep {appName} on your home screen for quick access to practice and homework.</p>
          {installationConfirmed ? (
            <p className="v6-install-status" data-state="success" role="status"><Check aria-hidden="true" /> Installation confirmed</p>
          ) : ready && (canNativeInstall || promptStatus === "working") ? (
            <Button type="button" disabled={promptStatus === "working"} onClick={() => void install()}>
              <Download aria-hidden="true" />{promptStatus === "working" ? "Opening…" : "Install app"}
            </Button>
          ) : (
            <a className="v6-personal-link" href="#v6-install-guide">View installation steps <ArrowRight aria-hidden="true" /></a>
          )}
          {!installationConfirmed && promptStatus !== "idle" && promptStatus !== "working" && (
            <p className="v6-install-status" role="status">
              {promptStatus === "accepted" ? "Request accepted. Check your app launcher for the new icon." :
                promptStatus === "dismissed" ? "Installation was dismissed. You can use the steps below when you’re ready." :
                  "The browser could not open the install prompt. Try the steps below."}
            </p>
          )}
        </div>
        <div className="v6-install-device" aria-hidden="true">
          <span>{icon}</span>
          <i /><i /><i />
        </div>
      </section>
      {installationConfirmed && <p className="v6-install-confirm">Open the app from your home screen or app launcher. <Link href="/student">Back to learning</Link></p>}
      <section className="v6-install-guide" id="v6-install-guide" aria-labelledby="v6-install-steps">
        <h2 id="v6-install-steps">Installation guide</h2>
        <div className="v6-segments" role="group" aria-label="Device">
          {(Object.keys(guides) as Device[]).map(option => (
            <button key={option} type="button" aria-pressed={device === option} onClick={() => { setChosen(option); setStep(0); }}>
              {option}
            </button>
          ))}
        </div>
        {ready && (inApp || platform === "unknown") && <p>Try opening this page in the browser shown in the guide.</p>}
        <div className="v6-install-step" aria-live="polite">
          <div className="v6-browser-sketch" aria-hidden="true"><span /><current.Icon /><i /><i /></div>
          <div>
            <p>Step {step + 1} of {steps.length}</p>
            <h3>{current.title}</h3>
            <p>{current.text}</p>
          </div>
        </div>
        <div className="v6-install-controls">
          <Button type="button" variant="outline" disabled={step === 0} onClick={() => setStep(step - 1)}><ArrowLeft aria-hidden="true" /> Previous</Button>
          <progress value={step + 1} max={steps.length} aria-label="Guide progress" />
          <Button type="button" disabled={step === steps.length - 1} onClick={() => setStep(step + 1)}>Next <ArrowRight aria-hidden="true" /></Button>
        </div>
        <p className="v6-guide-note">Menu labels may vary by browser and device.</p>
      </section>
      <section className="v6-install-perks" aria-label="App benefits">
        <p><Zap aria-hidden="true" /> Quick access from your home screen</p>
        <p><Bell aria-hidden="true" /> Reminders on supported devices</p>
      </section>
      <details className="v6-settings-disclosure">
        <summary>Having trouble installing?</summary>
        <div>
          <p>Check that you’re online and reopen the guide in a supported browser. If the icon already exists, open it from your home screen or app launcher.</p>
          <p>If notifications are blocked, check your device or browser permissions, then <Link href="/account#browser-push">open notification settings</Link>.</p>
        </div>
      </details>
    </div>
  );
}
