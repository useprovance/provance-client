import { useState } from "react";
import { X, Wallet, CheckCircle2, Loader2, AlertCircle, ChevronRight } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { StellarWalletsKit } from "@creit.tech/stellar-wallets-kit/sdk";
import { defaultModules } from "@creit.tech/stellar-wallets-kit/modules/utils";
import { useQuery } from "@tanstack/react-query";
import { walletService, type SavedWallet } from "@/services/wallet.service";
import { stellarService } from "@/services/stellar.service";
import type { WorkflowNode } from "@/services/workflow.service";

const NETWORK_PASSPHRASE = "Test SDF Network ; September 2015";

function nodeTotal(node: WorkflowNode): { fee: number; capital: number } {
  const fee = node.action.payment?.amount ?? 0;
  const capitalFrom = node.action.payment?.capital_from;
  const params = node.config?.parameters as Record<string, unknown> | undefined;
  const capital = capitalFrom ? (parseFloat(String(params?.[capitalFrom] ?? 0)) || 0) : 0;
  return { fee, capital };
}

function calcCap(nodes: WorkflowNode[]): number {
  const total = nodes.reduce((sum, n) => {
    const { fee, capital } = nodeTotal(n);
    return sum + fee + capital;
  }, 0);
  // Approve 20 runs worth so they rarely need to re-approve
  return Math.max(total * 20, 10);
}

type Step = "pick" | "trustline" | "approve" | "done";

interface WorkflowRunModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  paidNodes: WorkflowNode[];
  onConfirm: (stellarAddress: string) => void;
}

export function WorkflowRunModal({ open, onOpenChange, paidNodes, onConfirm }: WorkflowRunModalProps) {
  const [step, setStep] = useState<Step>("pick");
  const [selected, setSelected] = useState<SavedWallet | null>(null);
  const [allowance, setAllowance] = useState<number | null>(null);
  const [trustlineXdr, setTrustlineXdr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cap = calcCap(paidNodes);
  const estimatedCost = paidNodes.reduce((s, n) => {
    const { fee, capital } = nodeTotal(n);
    return s + fee + capital;
  }, 0);

  const { data: wallets = [] } = useQuery({
    queryKey: ["wallets"],
    queryFn: () => walletService.list(),
    enabled: open,
  });

  const stellarWallets = wallets.filter(w => w.chain === "stellar");

  async function handleSelectWallet(wallet: SavedWallet) {
    const addr = wallet.address.toUpperCase();
    setSelected({ ...wallet, address: addr });
    setError(null);
    setLoading(true);
    try {
      // Check trustline first — SAC approve fails without it
      const { hasTrustline, xdr } = await stellarService.checkTrustline(addr);
      if (!hasTrustline) {
        setTrustlineXdr(xdr ?? null);
        setStep("trustline");
        return;
      }
      const current = await stellarService.getAllowance(addr);
      setAllowance(current);
      setStep(current >= estimatedCost ? "done" : "approve");
    } catch {
      setError("Could not check wallet. Try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleTrustline() {
    if (!selected || !trustlineXdr) return;
    setLoading(true);
    setError(null);
    try {
      StellarWalletsKit.init({ modules: defaultModules() });
      const { signedTxXdr } = await StellarWalletsKit.signTransaction(trustlineXdr, {
        networkPassphrase: NETWORK_PASSPHRASE,
        address: selected.address,
      });
      await stellarService.submitTx(signedTxXdr);
      // Now check allowance
      const current = await stellarService.getAllowance(selected.address);
      setAllowance(current);
      setStep(current >= estimatedCost ? "done" : "approve");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Trustline setup failed. Try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleApprove() {
    if (!selected) return;
    setLoading(true);
    setError(null);
    try {
      // Backend builds the unsigned approve transaction
      const xdr = await stellarService.buildApproveTx(selected.address, cap);

      // User signs it with their connected wallet
      StellarWalletsKit.init({ modules: defaultModules() });
      const { signedTxXdr } = await StellarWalletsKit.signTransaction(xdr, {
        networkPassphrase: NETWORK_PASSPHRASE,
        address: selected.address,
      });

      // Backend submits and confirms
      await stellarService.submitTx(signedTxXdr, {
        user_address: selected.address,
        amount: cap,
        token: "USDC",
      });
      setAllowance(cap);
      setStep("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Approval failed. Try again.");
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setStep("pick"); setSelected(null); setAllowance(null); setTrustlineXdr(null); setError(null);
  }

  function handleRun() {
    if (!selected) return;
    onOpenChange(false);
    onConfirm(selected.address);
    setTimeout(reset, 300);
  }

  function handleClose() {
    onOpenChange(false);
    setTimeout(reset, 300);
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent
        aria-describedby={undefined}
        className="bg-[#141414] border border-white/10 p-0 gap-0 flex flex-col sm:max-w-[460px] [&>button]:hidden"
      >
        <DialogTitle className="sr-only">Run workflow</DialogTitle>

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/8">
          <p className="text-[15px] font-semibold text-white font-manrope">Run workflow</p>
          <button
            onClick={handleClose}
            className="w-8 h-8 rounded-full bg-white/8 hover:bg-white/15 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X size={14} strokeWidth={2} className="text-white/70" />
          </button>
        </div>

        <div className="p-5 flex flex-col gap-4">
          {/* Cost summary */}
          <div className="bg-white/4 border border-white/8 px-4 py-3 rounded-lg">
            <p className="text-[12px] text-white/40 mb-1">Paid nodes in this run</p>
            <div className="flex flex-col gap-1">
              {paidNodes.map(n => {
                const { fee, capital } = nodeTotal(n);
                return (
                  <div key={n.id} className="flex items-center justify-between">
                    <span className="text-[13px] text-white/70">{n.label}</span>
                    <div className="text-right">
                      {capital > 0 ? (
                        <>
                          <span className="text-[11px] text-white/40 font-mono">${fee} fee + </span>
                          <span className="text-[12px] font-mono text-sand">${capital} {n.action.payment!.token}</span>
                        </>
                      ) : (
                        <span className="text-[12px] font-mono text-sand">${fee} {n.action.payment!.token}</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-2 pt-2 border-t border-white/8 flex items-center justify-between">
              <span className="text-[12px] text-white/40">Per run</span>
              <span className="text-[13px] font-mono font-semibold text-white">${estimatedCost.toFixed(4)}</span>
            </div>
          </div>

          {/* Step: pick wallet */}
          {step === "pick" && (
            <div className="flex flex-col gap-2">
              <p className="text-[13px] text-white/50">Choose which Stellar wallet pays for this run</p>

              {stellarWallets.length === 0 ? (
                <div className="flex items-start gap-3 bg-white/4 border border-white/8 rounded-lg px-4 py-3">
                  <AlertCircle size={16} className="text-sand mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[13px] text-white">No Stellar wallet linked</p>
                    <p className="text-[12px] text-white/40 mt-0.5">Go to Wallet settings and add a Stellar wallet first.</p>
                  </div>
                </div>
              ) : (
                stellarWallets.map(w => (
                  <button
                    key={w.id}
                    onClick={() => handleSelectWallet(w)}
                    disabled={loading}
                    className="flex items-center gap-3 w-full text-left px-4 py-3 rounded-lg border border-white/8 bg-white/3 hover:bg-white/6 hover:border-white/15 transition-all cursor-pointer disabled:opacity-50"
                  >
                    <div className="w-8 h-8 rounded-full bg-white/8 flex items-center justify-center shrink-0">
                      <Wallet size={14} className="text-white/60" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-mono text-white truncate">{w.address.slice(0, 6)}...{w.address.slice(-6)}</p>
                      {w.label && <p className="text-[11px] text-white/40">{w.label}</p>}
                    </div>
                    {loading && selected?.id === w.id
                      ? <Loader2 size={14} className="animate-spin text-white/40 shrink-0" />
                      : <ChevronRight size={14} className="text-white/30 shrink-0" />
                    }
                  </button>
                ))
              )}
            </div>
          )}

          {/* Step: trustline */}
          {step === "trustline" && selected && (
            <div className="flex flex-col gap-3">
              <div className="flex items-start gap-3 bg-white/4 border border-white/8 rounded-lg px-4 py-3">
                <AlertCircle size={16} className="text-sand mt-0.5 shrink-0" />
                <div>
                  <p className="text-[13px] text-white">USDC trustline needed</p>
                  <p className="text-[12px] text-white/40 mt-1">
                    Your wallet needs to trust USDC before it can hold or approve it. This is a one-time Stellar setup.
                  </p>
                </div>
              </div>

              {error && <p className="text-[12px] text-red-400">{error}</p>}

              <button
                onClick={handleTrustline}
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 bg-sand hover:bg-sand-light disabled:opacity-50 text-ink-dark text-[13px] font-bold px-5 py-2.5 transition-colors cursor-pointer disabled:cursor-not-allowed"
                style={{ clipPath: "polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)" }}
              >
                {loading ? <Loader2 size={14} className="animate-spin" /> : null}
                {loading ? "Setting up..." : "Add USDC trustline"}
              </button>

              <button onClick={() => { setStep("pick"); setSelected(null); }} className="text-[12px] text-white/40 hover:text-white/60 text-center cursor-pointer transition-colors">
                Choose a different wallet
              </button>
            </div>
          )}

          {/* Step: approve */}
          {step === "approve" && selected && (
            <div className="flex flex-col gap-3">
              <div className="flex items-start gap-3 bg-white/4 border border-white/8 rounded-lg px-4 py-3">
                <AlertCircle size={16} className="text-sand mt-0.5 shrink-0" />
                <div>
                  <p className="text-[13px] text-white">Spending approval needed</p>
                  <p className="text-[12px] text-white/40 mt-1">
                    Your wallet needs to authorize Provance to pull payments on your behalf.
                    Current allowance: <span className="text-white">${allowance?.toFixed(4) ?? "0"}</span>.
                    You need at least <span className="text-sand">${estimatedCost.toFixed(4)}</span>.
                  </p>
                </div>
              </div>

              <div className="bg-white/4 border border-white/8 rounded-lg px-4 py-3 text-[12px] text-white/40 flex items-center justify-between">
                <span>Approving for</span>
                <span className="text-white font-mono">${cap.toFixed(2)} USDC</span>
              </div>

              <p className="text-[11px] text-white/30">
                This sets a spending cap. Provance only charges per node run. You can remove access anytime.
              </p>

              {error && <p className="text-[12px] text-red-400">{error}</p>}

              <button
                onClick={handleApprove}
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 bg-sand hover:bg-sand-light disabled:opacity-50 text-ink-dark text-[13px] font-bold px-5 py-2.5 transition-colors cursor-pointer disabled:cursor-not-allowed"
                style={{ clipPath: "polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)" }}
              >
                {loading ? <Loader2 size={14} className="animate-spin" /> : null}
                {loading ? "Waiting for signature..." : `Approve $${cap.toFixed(2)} USDC`}
              </button>

              <button onClick={() => { setStep("pick"); setSelected(null); }} className="text-[12px] text-white/40 hover:text-white/60 text-center cursor-pointer transition-colors">
                Choose a different wallet
              </button>
            </div>
          )}

          {/* Step: ready */}
          {step === "done" && selected && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-3 bg-white/4 border border-white/8 rounded-lg px-4 py-3">
                <CheckCircle2 size={16} className="text-green-400 shrink-0" />
                <div>
                  <p className="text-[13px] text-white">Wallet ready</p>
                  <p className="text-[12px] text-white/40 mt-0.5 font-mono">{selected.address.slice(0, 8)}...{selected.address.slice(-8)}</p>
                </div>
              </div>

              {error && <p className="text-[12px] text-red-400">{error}</p>}

              <button
                onClick={handleRun}
                className="w-full flex items-center justify-center gap-2 bg-sand hover:bg-sand-light text-ink-dark text-[13px] font-bold px-5 py-2.5 transition-colors cursor-pointer"
                style={{ clipPath: "polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)" }}
              >
                Run workflow
              </button>

              <button onClick={() => { setStep("pick"); setSelected(null); }} className="text-[12px] text-white/40 hover:text-white/60 text-center cursor-pointer transition-colors">
                Choose a different wallet
              </button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
