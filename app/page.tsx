"use client";
import React, { useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";
import { Home, Wallet, Plus, MoreHorizontal, ArrowLeft, Trash2 } from "lucide-react";
import WalletTab from "./WalletTab";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function HussApp() {
  const [tab, setTab] = useState<"feed" | "wallet">("feed");
  const [selected, setSelected] = useState<any>(null);
  const [lobbies, setLobbies] = useState<any[]>([]);
  const [roster, setRoster] = useState<any[]>([]);
  const [txs, setTxs] = useState<any[]>([]);
  const [profile, setProfile] = useState<any>(null);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [showPost, setShowPost] = useState(false);
  const [title, setTitle] = useState("");
  const [stake, setStake] = useState("2000");

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    const { data: l } = await supabase
      .from("lobbies")
      .select("*, profiles(username, display_name, rank_badge, wins, losses)")
      .eq("status", "open")
      .order("created_at", { ascending: false });
    if (l) setLobbies(l);

    const { data: auth } = await supabase.auth.getUser();
    if (auth?.user) {
      const { data: p } = await supabase.from("profiles").select("*").eq("id", auth.user.id).single();
      if (p) setProfile(p);
      const { data: t } = await supabase.from("wallet_transactions").select("*").eq("user_id", auth.user.id).order("created_at", { ascending: false });
      if (t) setTxs(t);
    }
  }

  async function openThread(lobby: any) {
    setSelected(lobby);
    const { data } = await supabase
      .from("lobby_roster")
      .select("*, profiles(username, display_name, rank_badge, wins, losses)")
      .eq("lobby_id", lobby.id);
    setRoster(data || []);
  }

  async function deleteLobby(lobbyId: string) {
    await fetch("/api/lobbies/refund", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lobbyId, reason: "Host Deleted Lobby" }),
    });
    setMenuId(null);
    setSelected(null);
    loadData();
  }

  async function createLobby(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return alert("Sign in first");
    const amt = Number(stake);
    const { data: nl } = await supabase
      .from("lobbies")
      .insert({ host_id: profile.id, title, game_mode: "1v1", stake_amount: amt, max_players: 2 })
      .select()
      .single();
    if (nl) {
      await supabase.from("lobby_roster").insert({ lobby_id: nl.id, user_id: profile.id, stake_paid: amt, is_locked: true });
      setTitle("");
      setShowPost(false);
      loadData();
    }
  }

  return (
    <div className="min-h-screen bg-black text-white max-w-xl mx-auto border-x border-[#2F3336] pb-20">
      <header className="sticky top-0 bg-black/80 backdrop-blur border-b border-[#2F3336] px-4 py-3 flex justify-between items-center">
        <div className="flex items-center gap-3">
          {selected && (
            <button onClick={() => setSelected(null)}><ArrowLeft className="w-5 h-5" /></button>
          )}
          <h1 className="text-xl font-black">{selected ? "Joined Roster" : tab === "wallet" ? "Wallet" : "Huss"}</h1>
        </div>
        <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#16181C] text-emerald-400">
          ₦{Number(profile?.wallet_balance || 0).toLocaleString()}
        </span>
      </header>

      {selected ? (
        <div>
          <div className="p-4 border-b border-[#2F3336]">
            <div className="flex justify-between">
              <p className="font-bold">{selected.profiles?.display_name} <span className="text-xs text-amber-400">[{selected.profiles?.rank_badge}]</span></p>
              {profile?.id === selected.host_id && (
                <button onClick={() => deleteLobby(selected.id)} className="text-xs text-red-500 font-bold flex items-center gap-1">
                  <Trash2 className="w-4 h-4" /> Delete & Refund
                </button>
              )}
            </div>
            <p className="mt-2 text-lg">{selected.title}</p>
            <p className="mt-2 text-xs text-emerald-400 font-bold">Stake: ₦{Number(selected.stake_amount).toLocaleString()} • 20h Auto-Refund</p>
          </div>
          <div className="divide-y divide-[#2F3336]">
            {roster.map((r) => (
              <div key={r.id} className="p-4 flex justify-between items-center">
                <div>
                  <p className="font-bold text-sm">{r.profiles?.display_name} <span className="text-amber-400 text-xs">{r.profiles?.rank_badge}</span></p>
                  <p className="text-xs text-zinc-400">{r.profiles?.wins}W - {r.profiles?.losses}L</p>
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-400">Locked ✓</span>
              </div>
            ))}
          </div>
        </div>
      ) : tab === "feed" ? (
        <div className="divide-y divide-[#2F3336]">
          {lobbies.map((l) => (
            <div key={l.id} onClick={() => openThread(l)} className="p-4 hover:bg-[#16181C] cursor-pointer">
              <div className="flex justify-between">
                <p className="font-bold text-sm">{l.profiles?.display_name} <span className="text-zinc-500">@{l.profiles?.username}</span></p>
                {profile?.id === l.host_id && (
                  <button onClick={(e) => { e.stopPropagation(); setMenuId(menuId === l.id ? null : l.id); }}>
                    <MoreHorizontal className="w-5 h-5 text-zinc-500" />
                  </button>
                )}
              </div>
              {menuId === l.id && (
                <button onClick={(e) => { e.stopPropagation(); deleteLobby(l.id); }} className="mt-2 px-3 py-1.5 rounded-lg bg-red-950 text-red-400 text-xs font-bold">
                  Delete & Refund Lobby
                </button>
              )}
              <p className="mt-1">{l.title}</p>
              <p className="mt-2 text-xs text-emerald-400 font-bold">₦{Number(l.stake_amount).toLocaleString()} Stake</p>
            </div>
          ))}
        </div>
      ) : (
        <WalletTab profile={profile} transactions={txs} onRefresh={loadData} />
      )}

      <nav className="fixed bottom-0 inset-x-0 max-w-xl mx-auto bg-black border-t border-[#2F3336] flex justify-around py-3">
        <button onClick={() => { setTab("feed"); setSelected(null); }}><Home className="w-6 h-6" /></button>
        <button onClick={() => setShowPost(true)} className="p-2 rounded-full bg-[#1D9BF0]"><Plus className="w-5 h-5" /></button>
        <button onClick={() => { setTab("wallet"); setSelected(null); }} className="relative">
          <Wallet className="w-6 h-6" />
          {(profile?.unread_wallet_alerts || 0) > 0 && (
            <span className="absolute -top-1 -right-2 bg-red-600 text-[10px] font-bold px-1.5 rounded-full">{profile.unread_wallet_alerts}</span>
          )}
        </button>
      </nav>

      {showPost && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4">
          <form onSubmit={createLobby} className="w-full max-w-sm bg-black border border-[#2F3336] rounded-2xl p-4 space-y-3">
            <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Match title..." className="w-full bg-transparent border-b border-[#2F3336] py-2 outline-none" />
            <input required type="number" value={stake} onChange={(e) => setStake(e.target.value)} placeholder="Stake (₦)" className="w-full bg-[#16181C] px-3 py-2 rounded-xl" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowPost(false)} className="px-4 py-1.5 text-sm text-zinc-400">Cancel</button>
              <button type="submit" className="px-4 py-1.5 rounded-full bg-[#1D9BF0] font-bold text-sm">Post</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
    }
              
