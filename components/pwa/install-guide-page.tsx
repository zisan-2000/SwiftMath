"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Check, Smartphone, Settings } from "lucide-react";

import { trackPwaEvent } from "@/lib/pwa-analytics";
import { detectInstallPlatform } from "@/lib/pwa";
import { PlatformInstructions } from "@/components/pwa/install-guide-content";
import { InstallAppButton } from "@/components/pwa/install-app-button";
import { usePwaInstall } from "@/components/pwa/pwa-install-provider";
import { StudentDeviceArt } from "@/components/student/student-illustrations";
import { Button } from "@/components/ui/button";

interface InstallGuidePageProps {
  appName: string;
}

function InstallSteps({
  platform,
}: {
  platform: ReturnType<typeof detectInstallPlatform>;
}) {
  if (platform === "android") {
    return (
      <ol className="sv-install-steps">
        <li>Open the browser menu (⋮).</li>
        <li>
          Choose <strong>Install app</strong> or{" "}
          <strong>Add to Home screen</strong>.
        </li>
        <li>Confirm, then open the app from your home screen.</li>
      </ol>
    );
  }
  if (platform === "desktop") {
    return (
      <ol className="sv-install-steps">
        <li>Open this page in Chrome or Edge.</li>
        <li>
          Select the install icon in the address bar, or find{" "}
          <strong>Install app</strong> in the browser menu.
        </li>
        <li>Confirm to add the app to your computer.</li>
      </ol>
    );
  }
  return <PlatformInstructions platform={platform} />;
}

export function InstallGuidePage({ appName }: InstallGuidePageProps) {
  const { ready, installed, platform, canNativeInstall } = usePwaInstall();

  useEffect(() => {
    trackPwaEvent("pwa_help_opened", {
      platform: detectInstallPlatform(window.navigator.userAgent),
    });
  }, []);

  return (
    <div className="sv-install">
      <section className="sv-install-intro">
        <StudentDeviceArt />
        <div>
          <h2>Keep {appName} one tap away</h2>
          <p>
            Open practice directly from your home screen. Manage exam reminders
            from your account.
          </p>
          {ready && installed ? (
            <p className="sv-installed" role="status">
              <Check aria-hidden="true" /> App already installed
            </p>
          ) : ready && canNativeInstall ? (
            <InstallAppButton appName={appName} />
          ) : null}
        </div>
      </section>
      <section className="sv-install-guide">
        <h2>
          <Smartphone aria-hidden="true" /> Install on this device
        </h2>
        {ready && installed ? (
          <p>Open the app from your home screen or app launcher.</p>
        ) : (
          <InstallSteps platform={platform} />
        )}
        <details>
          <summary>Instructions for another device</summary>
          <div className="sv-install-platforms">
            <section>
              <h3>Android</h3>
              <InstallSteps platform="android" />
            </section>
            <section>
              <h3>iPhone or iPad</h3>
              <InstallSteps platform="ios-safari" />
            </section>
            <section>
              <h3>Desktop</h3>
              <InstallSteps platform="desktop" />
            </section>
          </div>
        </details>
        <Button asChild variant="outline">
          <Link href="/account">
            <Settings aria-hidden="true" />
            Account settings
          </Link>
        </Button>
      </section>
    </div>
  );
}
