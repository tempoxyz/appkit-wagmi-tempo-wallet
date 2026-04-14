import * as React from "react";
import { tempoModerato } from "@reown/appkit/networks";
import { type Address, isAddress, parseUnits, stringify } from "viem";
import { Actions, Addresses } from "viem/tempo";
import {
  useAccount,
  useChainId,
  useChains,
  useConnections,
  useDisconnect,
  useSendTransaction,
  useSignMessage,
  useSwitchChain,
  useWaitForTransactionReceipt,
} from "wagmi";
import { appKit, projectId } from "./appkit";

export function App() {
  React.useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const syncThemeMode = () => {
      appKit?.setThemeMode(mediaQuery.matches ? "dark" : "light");
    };
    syncThemeMode();
    mediaQuery.addEventListener("change", syncThemeMode);
    return () => {
      mediaQuery.removeEventListener("change", syncThemeMode);
    };
  }, []);

  if (!projectId)
    return (
      <main>
        <h1>AppKit + Wagmi + Tempo Wallet Example</h1>

        <section>
          <h2>Configuration</h2>
          <p>
            Add <code>VITE_REOWN_PROJECT_ID</code> to <code>.env</code> to enable the Reown modal
            and wallet connections.
          </p>
          <pre>
            <code>VITE_REOWN_PROJECT_ID=your_reown_project_id</code>
          </pre>
          <p>
            Create a project in the Reown dashboard, restart <code>pnpm dev</code>, and the wallet
            UI, including Tempo Wallet, will appear automatically.
          </p>
        </section>
      </main>
    );

  return (
    <main>
      <h1>AppKit + Wagmi + Tempo Wallet Example</h1>
      <p>
        Connect with Tempo Wallet, request testnet faucet funds, then send a Tempo token transfer.
      </p>

      <>
        <Connection />
        <Connect />
        <SwitchChain />
        <Faucet />
        <SignMessage />
        <SendTransaction />
        <Connections />
      </>
    </main>
  );
}

function Connection() {
  const connection = useAccount();
  const { disconnect } = useDisconnect();

  return (
    <div>
      <h2>Connection</h2>

      <div>
        account: {connection.address ?? "Not connected"}
        <br />
        chainId: {connection.chainId ?? "—"}
        <br />
        status: {connection.status}
      </div>

      {connection.status !== "disconnected" && (
        <button onClick={() => disconnect()} type="button">
          Disconnect
        </button>
      )}

      <hr />
    </div>
  );
}

function Connect() {
  return (
    <div>
      <h2>Connect</h2>
      <p>Open Reown AppKit to connect Tempo Wallet and manage the wallet session.</p>

      <button onClick={() => appKit?.open()} type="button">
        AppKit
      </button>

      <hr />
    </div>
  );
}

function SwitchChain() {
  const chainId = useChainId();
  const { switchChain, error } = useSwitchChain();
  const chains = useChains();

  return (
    <div>
      <h2>Switch Chain</h2>
      <p>Tempo Wallet supports both mainnet and Tempo Testnet.</p>

      {chains.map((chain) => (
        <button
          disabled={chainId === chain.id}
          key={chain.id}
          onClick={() => switchChain({ chainId: chain.id })}
          type="button"
        >
          {chain.id === tempoModerato.id ? "Tempo Testnet" : chain.name}
        </button>
      ))}

      {error && <p>{getErrorMessage(error)}</p>}

      <hr />
    </div>
  );
}

function Faucet() {
  const { address, status } = useAccount();
  const chainId = useChainId();
  const { switchChain, error: switchError } = useSwitchChain();
  const [targetAddress, setTargetAddress] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [message, setMessage] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!targetAddress && address) {
      setTargetAddress(address);
    }
  }, [address, targetAddress]);

  return (
    <div>
      <h2>Faucet</h2>
      <p>
        Request Tempo Testnet funds with the documented <code>tempo_fundAddress</code> RPC on{" "}
        <code>{faucetRpcUrl}</code>. Each request sends 1M of pathUSD, AlphaUSD, BetaUSD, and
        ThetaUSD.
      </p>

      <form
        onSubmit={async (event) => {
          event.preventDefault();

          const normalizedAddress = targetAddress.trim().toLowerCase();

          if (!isAddress(normalizedAddress)) {
            setMessage(null);
            setError("Enter a valid wallet address before requesting faucet funds.");
            return;
          }

          setIsSubmitting(true);
          setMessage(null);
          setError(null);

          try {
            const response = await fetch(faucetRpcUrl, {
              body: JSON.stringify({
                id: Date.now(),
                jsonrpc: "2.0",
                method: "tempo_fundAddress",
                params: [normalizedAddress],
              }),
              headers: {
                "Content-Type": "application/json",
              },
              method: "POST",
            });

            const payload = (await response.json().catch(() => null)) as {
              error?: { message?: string };
            } | null;

            if (!response.ok || payload?.error?.message) {
              throw new Error(payload?.error?.message ?? "Faucet request failed.");
            }

            setMessage(
              `Faucet request accepted for ${normalizedAddress}. Refresh balances in Tempo Wallet if the funds do not appear right away.`,
            );
          } catch (requestError) {
            setError(getErrorMessage(requestError));
          } finally {
            setIsSubmitting(false);
          }
        }}
      >
        <label>
          Wallet address
          <br />
          <input
            onChange={(event) => setTargetAddress(event.target.value)}
            placeholder="0x..."
            value={targetAddress}
          />
        </label>

        <br />

        <button disabled={isSubmitting} type="submit">
          {isSubmitting ? "Requesting funds..." : "Request Faucet Funds"}
        </button>

        {address && (
          <button onClick={() => setTargetAddress(address)} type="button">
            Use Connected Address
          </button>
        )}

        {status !== "disconnected" && chainId !== tempoModerato.id && (
          <button onClick={() => switchChain({ chainId: tempoModerato.id })} type="button">
            Switch to Tempo Testnet
          </button>
        )}
      </form>

      <p>Tokens: {testTokens.map((token) => token.label).join(", ")}</p>

      {message && <p>{message}</p>}
      {error && <p>{error}</p>}
      {switchError && <p>{getErrorMessage(switchError)}</p>}

      <hr />
    </div>
  );
}

function SignMessage() {
  const signMessage = useSignMessage();

  return (
    <div>
      <h2>Sign Message</h2>
      <p>Quick sanity check that the connected wallet can sign.</p>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          const formData = new FormData(event.currentTarget);
          signMessage.signMessage({ message: formData.get("message") as string });
        }}
      >
        <label>
          Message
          <br />
          <input defaultValue="Hello from Tempo Wallet" name="message" />
        </label>

        <br />

        <button disabled={signMessage.isPending} type="submit">
          {signMessage.isPending ? "Waiting for signature..." : "Sign Message"}
        </button>
      </form>

      {signMessage.data && (
        <pre>
          <code>{signMessage.data}</code>
        </pre>
      )}

      {signMessage.error && <p>{getErrorMessage(signMessage.error)}</p>}

      <hr />
    </div>
  );
}

function SendTransaction() {
  const connection = useAccount();
  const chainId = useChainId();
  const sendTransaction = useSendTransaction();
  const receipt = useWaitForTransactionReceipt({ hash: sendTransaction.data });
  const [formError, setFormError] = React.useState<string | null>(null);
  const transactionHash = sendTransaction.data ?? getTransactionHash(receipt.data);

  return (
    <div>
      <h2>Send Transaction</h2>
      <p>
        Send a Tempo transaction that transfers faucet-funded TIP-20 test stablecoins. Tempo Wallet
        uses its configured fee token when the transfer is submitted.
      </p>

      <form
        onSubmit={async (event) => {
          event.preventDefault();
          setFormError(null);

          if (!connection.address) {
            setFormError("Connect Tempo Wallet before sending a transaction.");
            return;
          }

          const formData = new FormData(event.currentTarget);
          const recipient = formData.get("recipient");
          const token = formData.get("token");
          const amountValue = formData.get("amount");

          if (typeof recipient !== "string" || !isAddress(recipient)) {
            setFormError("Enter a valid recipient address.");
            return;
          }

          if (typeof token !== "string" || !isAddress(token)) {
            setFormError("Choose a valid Tempo test token.");
            return;
          }

          if (typeof amountValue !== "string" || !amountValue.trim()) {
            setFormError("Enter an amount to send.");
            return;
          }

          try {
            const amount = parseUnits(amountValue, 6);

            if (amount <= 0n) {
              setFormError("Amount must be greater than zero.");
              return;
            }

            const call = Actions.token.transfer.call({
              amount,
              to: recipient,
              token,
            });

            await sendTransaction.sendTransactionAsync({
              data: call.data,
              to: call.to,
            });
          } catch (transactionError) {
            setFormError(getErrorMessage(transactionError));
          }
        }}
      >
        <label>
          Recipient
          <br />
          <input name="recipient" placeholder="0x..." required />
        </label>

        <br />

        <label>
          Token
          <br />
          <select defaultValue={Addresses.pathUsd} name="token">
            {testTokens.map((token) => (
              <option key={token.address} value={token.address}>
                {token.label}
              </option>
            ))}
          </select>
        </label>

        <br />

        <label>
          Amount
          <br />
          <input defaultValue="1" inputMode="decimal" min="0" name="amount" step="0.000001" />
        </label>

        <br />

        <button
          disabled={connection.status === "disconnected" || sendTransaction.isPending}
          type="submit"
        >
          {sendTransaction.isPending ? "Confirm in wallet..." : "Send Transaction"}
        </button>
      </form>

      {chainId !== tempoModerato.id && (
        <p>
          Faucet funding is testnet-only, so switch to Tempo Testnet if you want to send the faucet
          tokens from this demo.
        </p>
      )}

      {transactionHash && (
        <p>
          Transaction sent:{" "}
          <a href={`${explorerBaseUrl}/tx/${transactionHash}`} rel="noreferrer" target="_blank">
            {transactionHash}
          </a>
        </p>
      )}

      {receipt.isLoading && <p>Waiting for transaction receipt...</p>}

      {receipt.data && (
        <pre>
          <code>{stringify(receipt.data)}</code>
        </pre>
      )}

      {formError && <p>{formError}</p>}
      {sendTransaction.error && <p>{getErrorMessage(sendTransaction.error)}</p>}

      <hr />
    </div>
  );
}

function Connections() {
  const connections = useConnections();

  return (
    <div>
      <h2>Connections</h2>

      {connections.map((connection) => (
        <div key={connection.connector.uid}>
          <div>connector {connection.connector.name}</div>
          <div>accounts: {stringify(connection.accounts)}</div>
          <div>chainId: {connection.chainId}</div>
        </div>
      ))}
    </div>
  );
}

const faucetRpcUrl = "https://rpc.moderato.tempo.xyz";
const explorerBaseUrl = "https://explore.tempo.xyz";
const testTokens = [
  { label: "pathUSD", address: Addresses.pathUsd },
  { label: "AlphaUSD", address: "0x20c0000000000000000000000000000000000001" },
  { label: "BetaUSD", address: "0x20c0000000000000000000000000000000000002" },
  { label: "ThetaUSD", address: "0x20c0000000000000000000000000000000000003" },
] as const satisfies readonly { label: string; address: Address }[];

function getErrorMessage(error: unknown) {
  if (
    typeof error === "object" &&
    error &&
    "shortMessage" in error &&
    typeof error.shortMessage === "string"
  ) {
    return error.shortMessage;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Something went wrong.";
}

function getTransactionHash(data: unknown) {
  if (
    typeof data === "object" &&
    data &&
    "transactionHash" in data &&
    typeof data.transactionHash === "string"
  ) {
    return data.transactionHash;
  }

  return undefined;
}
