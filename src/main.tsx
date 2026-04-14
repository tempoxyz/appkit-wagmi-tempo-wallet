import { QueryClient } from "@tanstack/react-query";
import React from "react";
import ReactDOM from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { WagmiProvider } from "wagmi";
import { App } from "./App";
import { ensureAppKit, wagmiAdapter } from "./appkit";
import "./styles.css";

const queryClient = new QueryClient();

ensureAppKit();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    {wagmiAdapter ? (
      <WagmiProvider config={wagmiAdapter.wagmiConfig}>
        <QueryClientProvider client={queryClient}>
          <App />
        </QueryClientProvider>
      </WagmiProvider>
    ) : (
      <App />
    )}
  </React.StrictMode>,
);
