"use client";
import React, { useState } from "react";

export default function WalletTab({ profile, transactions, onRefresh }: any) {
  const [ngnAmount, setNgnAmount] = useState("5000");
  const [accountNumber, setAccountNumber] = useState("");
  const [bankCode, setBankCode] = useState("058");
  const [loading, setLoading] = useState(false);

  async function handlePaystack(action: "deposit" | "withdraw") {
    if (!profile) return alert("Sign in first");
    setLoading(true);
    const res = await fetch("/api/paystack", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action,
        userId: profile.id,
        email: profile.username + "@huss.app",
        amountNGN: Number(ngnAmount),
        accountNumber,
        bankCode,
      }),
    });
    const data = await res.json();
    setLoading(false);
    if (action === "deposit" && data?.data?.authorization_url) {
      window.location.href = data.data.authorization_url;
    } else if (data.success) {
      alert("Withdrawal sent!");
      onRefresh();
    } else {
      alert(data.error || "Failed");
    }
  }

  return (
    <div className="p-4 space-y-5">
      <div className="p-5 rounded-2xl bg-[#16181C] border border-[#2F3336]">
        <p className="text-xs text-zinc-400">Available Naira Balance</p>
        <p className="text-3xl font-black text-white mt-1">
          ₦{Number(profile?.wallet_balance || 0).toLocaleString()}
        </p>
        <input
          type="number"
          value={ngnAmount}
          onChange={(e) => setNgnAmount(e.target.value)}
          placeholder="Amount (₦)"
          className="w-full mt-4 px-4 py-2.5 rounded-xl bg-black border border-[#2F3336] text-sm"
        />
        <div className="grid grid-cols-2 gap-2 mt-3">
          <button
            disabled={loading}
            onClick={() => handlePaystack("deposit")}
            className="py-2.5 rounded-full bg-[#1D9BF0] font-bold text-sm"
          >
            Deposit
          </button>
          <button
            disabled={loading}
            onClick={() => handlePaystack("withdraw")}
            className="py-2.5 rounded-full bg-zinc-800 font-bold text-sm"
          >
            Withdraw
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2 mt-2">
          <input
            value={accountNumber}
            onChange={(e) => setAccountNumber(e.target.value)}
            placeholder="Account Number"
            className="px-3 py-2 rounded-xl bg-black border border-[#2F3336] text-xs"
          />
          <input
            value={bankCode}
            onChange={(e) => setBankCode(e.target.value)}
            placeholder="Bank Code (058)"
            className="px-3 py-2 rounded-xl bg-black border border-[#2F3336] text-xs"
          />
        </div>
      </div>

      <div className="divide-y divide-[#2F3336] border border-[#2F3336] rounded-2xl overflow-hidden">
        {transactions.map((tx: any) => (
          <div key={tx.id} className="p-3.5 bg-[#16181C]/40 flex justify-between">
            <span className="text-sm">{tx.description}</span>
            <span className="text-sm font-bold text-emerald-400">
              ₦{Math.abs(Number(tx.amount)).toLocaleString()}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
