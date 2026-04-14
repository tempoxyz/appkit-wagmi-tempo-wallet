import { createAppKit } from "@reown/appkit/react";
import { WagmiAdapter } from "@reown/appkit-adapter-wagmi";
import { tempo, tempoModerato } from "@reown/appkit/networks";
import { tempoWallet } from "accounts/wagmi";

export const projectId = import.meta.env.VITE_REOWN_PROJECT_ID?.trim();

const networks: [typeof tempo, typeof tempoModerato] = [tempo, tempoModerato];

export const wagmiAdapter = projectId
  ? new WagmiAdapter({
      connectors: [tempoWallet()],
      projectId,
      networks,
      ssr: false,
    })
  : null;

export let appKit: ReturnType<typeof createAppKit>;
let initialized = false;

export function ensureAppKit() {
  if (!projectId || !wagmiAdapter || initialized) return;

  appKit = createAppKit({
    adapters: [wagmiAdapter],
    projectId,
    metadata: {
      name: "AppKit + Wagmi + Tempo Wallet Example",
      description: "Minimal React example with Reown AppKit and wagmi.",
      url: "http://localhost:5173",
      icons: ["https://avatars.githubusercontent.com/u/37784886"],
    },
    networks,
    defaultNetwork: tempo,
    features: {
      analytics: false,
    },
  });

  initialized = true;
}
