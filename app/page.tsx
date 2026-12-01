"use client";
import React, { useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";
import {
Home,
Wallet,
Plus,
MoreHorizontal,
ArrowLeft,
Clock,
Trash2,
Send,
ShieldCheck,
} from "lucide-react";
const supabase = createClient(
process.env.NEXT_PUBLIC_SUPABASE_URL!,
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);
export default function HussApp() {
const [activeTab, setActiveTab] = useState<"feed" | "wallet">("feed");
const [selectedLobby, setSelectedLobby] = useState(null);
const [lobbies, setLobbies] = useState<any[]>([]);
const [roster, setRoster] = useState<any[]>([]);
const [transactions, setTransactions] = useState<any[]>([]);
const [profile, setProfile] = useState(null);
const [openMenuId, setOpenMenuId] = useState<string | null>(null);
const [showCreateModal, setShowCreateModal] = useState(false);
const [title, setTitle] = useState("");
const [gameMode, setGameMode] = useState("1v1 Match");
const [stakeAmount, setStakeAmount] = useState("2000");
const [ngnAmount, setNgnAmount] = useState("5000");
const [accountNumber, setAccountNumber] = useState("");
const [bankCode, setBankCode] = useState("058");
const [loading, setLoading] = useState(false);
useEffect(() => {
loadFeed();
}, []);
async function loadFeed() {
const { data: lobbyData } = await supabase
.from("lobbies")
.select("*, profiles(username, display_name, rank_badge, wins, losses)")
.eq("status", "open")
.order("created_at", { ascending: false });
if (lobbyData) setLobbies(lobbyData);
const { data: authData } = await supabase.auth.getUser();
const user = authData?.user;
if (user) {
const { data: prof } = await supabase
.from("profiles")
.select("*")
.eq("id", user.id)
.single();
if (prof) setProfile(prof);
const { data: txs } = await supabase
.from("wallet_transactions")
.select("*")
.eq("user_id", user.id)
.order("created_at", { ascending: false });
if (txs) setTransactions(txs);
}
}
async function openLobbyThread(lobby: any) {
setSelectedLobby(lobby);
const { data } = await supabase
.from("lobby_roster")
.select("*, profiles(username, display_name, rank_badge, wins, losses)")
.eq("lobby_id", lobby.id)
.order("joined_at", { ascending: true });
setRoster(data || []);
}
async function openWalletTab() {
setActiveTab("wallet");
setSelectedLobby(null);
if (profile && profile.unread_wallet_alerts > 0) {
await supabase
.from("profiles")
.update({ unread_wallet_alerts: 0 })
.eq("id", profile.id);
setProfile({ ...profile, unread_wallet_alerts: 0 });
}
}
async function handleDeleteAndRefund(lobbyId: string) {
setLoading(true);
await fetch("/api/lobbies/refund", {
method: "POST",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({ lobbyId, reason: "Host Deleted Lobby" }),
});
setOpenMenuId(null);
setSelectedLobby(null);
await loadFeed();
setLoading(false);
}
async function handleCreateLobby(e: React.FormEvent) {
e.preventDefault();
if (!profile) return alert("Please sign in first.");
const stake = Number(stakeAmount);
if (profile.wallet_balance < stake) return alert("Insufficient Naira balance.");
setLoading(true);
const { data: newLobby, error } = await supabase
.from("lobbies")
.insert({
host_id: profile.id,
title,
game_mode: gameMode,
stake_amount: stake,
max_players: 2,
})
.select()
.single();
if (!error && newLobby) {
await supabase
.from("profiles")
.update({ wallet_balance: profile.wallet_balance - stake })
.eq("id", profile.id);
await supabase.from("lobby_roster").insert({
lobby_id: newLobby.id,
user_id: profile.id,
stake_paid: stake,
is_locked: true,
});
await supabase.from("wallet_transactions").insert({
user_id: profile.id,
type: "stake_lock",
amount: -stake,
description: "Staked in Lobby: " + title,
is_read: true,
});
setTitle("");
setShowCreateModal(false);
await loadFeed();
}
setLoading(false);
}
async function handlePaystackDeposit() {
if (!profile) return;
setLoading(true);
const res = await fetch("/api/paystack", {
method: "POST",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({
action: "deposit",
userId: profile.id,
email: profile.username + "@huss.app",
amountNGN: Number(ngnAmount),
}),
});
const data = await res.json();
setLoading(false);
if (data?.data?.authorization_url) {
window.location.href = data.data.authorization_url;
}
}
async function handlePaystackWithdraw() {
if (!profile) return;
setLoading(true);
const res = await fetch("/api/paystack", {
method: "POST",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({
action: "withdraw",
userId: profile.id,
email: profile.display_name,
amountNGN: Number(ngnAmount),
accountNumber,
bankCode,
}),
});
const data = await res.json();
setLoading(false);
if (data.success) {
alert("Withdrawal sent to your bank!");
loadFeed();
} else {
alert(data.error || "Withdrawal failed");
}
}
function getHoursLeft(expiresAt: string) {
const diff = new Date(expiresAt).getTime() - Date.now();
return Math.max(0, Math.ceil(diff / 3600000));
}
function getInitial(name?: string) {
return (name || "H").charAt(0).toUpperCase();
}
return (





Huss
<button
onClick={() => {
setActiveTab("feed");
setSelectedLobby(null);
}}
className={
"flex items-center gap-4 w-full px-4 py-3 rounded-full text-lg transition hover:bg-[#16181C] " +
(activeTab === "feed" ? "font-bold text-white" : "text-zinc-400")
}
>

Home
<button
onClick={openWalletTab}
className={
"flex items-center gap-4 w-full px-4 py-3 rounded-full text-lg transition hover:bg-[#16181C] relative " +
(activeTab === "wallet" ? "font-bold text-white" : "text-zinc-400")
}
>


{(profile?.unread_wallet_alerts || 0) > 0 && (

{profile.unread_wallet_alerts}

)}

Wallet

<button
onClick={() => setShowCreateModal(true)}
className="w-full py-3.5 rounded-full bg-[#1D9BF0] hover:bg-[#1A8CD8] text-white font-bold text-base transition"
>
Post Lobby

@Husshusss_bot Alerts
Message /start {profile?.username || "your_username"} on Telegram for instant refund DMs.
{selectedLobby && (
<button
onClick={() => setSelectedLobby(null)}
className="p-2 rounded-full hover:bg-[#16181C]"
>


)}

{selectedLobby
? "Lobby Roster"
: activeTab === "wallet"
? "Wallet"
: "Huss"}

{profile && (

₦{Number(profile.wallet_balance).toLocaleString()}

)}
{selectedLobby ? (





{getInitial(selectedLobby.profiles?.display_name)}




{selectedLobby.profiles?.display_name}


{selectedLobby.profiles?.rank_badge}

@{selectedLobby.profiles?.username}
{profile?.id === selectedLobby.host_id && (

<button
onClick={() =>
setOpenMenuId(
openMenuId === selectedLobby.id ? null : selectedLobby.id
)
}
className="p-2 rounded-full hover:bg-[#16181C] text-zinc-400"
>


{openMenuId === selectedLobby.id && (

<button
disabled={loading}
onClick={() => handleDeleteAndRefund(selectedLobby.id)}
className="w-full flex items-center gap-2.5 px-4 py-3 text-sm font-bold text-[#F4212E] hover:bg-[#16181C] text-left"
>

Delete & Refund Lobby


)}

)}
{selectedLobby.title}
Stake: ₦{Number(selectedLobby.stake_amount).toLocaleString()}


{selectedLobby.game_mode}



{getHoursLeft(selectedLobby.expires_at)}h left before auto-refund


Joined Roster ({roster.length}/{selectedLobby.max_players})

100% Escrow Protected
{roster.map((player) => (



{getInitial(player.profiles?.display_name)}




{player.profiles?.display_name}


{player.profiles?.rank_badge}

@{player.profiles?.username} •{" "}
{" "}
-{" "}
Locked ✓


))}


) : activeTab === "feed" ? (

{lobbies.length === 0 && (

No open lobbies yet. Tap Post Lobby to start a match!

)}
{lobbies.map((lobby) => (
<article
key={lobby.id}
onClick={() => openLobbyThread(lobby)}
className="p-4 hover:bg-[#16181C]/50 transition cursor-pointer relative"
>


{getInitial(lobby.profiles?.display_name)}
{lobby.profiles?.display_name}


{lobby.profiles?.rank_badge}


@{lobby.profiles?.username}

{profile?.id === lobby.host_id && (
<div
className="relative"
onClick={(e) => e.stopPropagation()}
>
<button
onClick={() =>
setOpenMenuId(
openMenuId === lobby.id ? null : lobby.id
)
}
className="p-1.5 rounded-full hover:bg-[#1D9BF0]/10 hover:text-[#1D9BF0] text-zinc-500"
>


{openMenuId === lobby.id && (

<button
onClick={() => handleDeleteAndRefund(lobby.id)}
className="w-full flex items-center gap-2.5 px-4 py-3 text-sm font-bold text-[#F4212E] hover:bg-[#16181C] text-left"
>

Delete & Refund Lobby


)}

)}
{lobby.title}
₦{Number(lobby.stake_amount).toLocaleString()} Stake

{lobby.game_mode}


{getHoursLeft(lobby.expires_at)}h left





))}

) : (

Available Naira Balance
₦{Number(profile?.wallet_balance || 0).toLocaleString()}
<input
type="number"
value={ngnAmount}
onChange={(e) => setNgnAmount(e.target.value)}
placeholder="Amount in NGN (₦)"
className="w-full px-4 py-2.5 rounded-xl bg-black border border-[#2F3336] text-white text-sm"
/>
Deposit (Paystack)


Withdraw to Bank

<input
type="text"
value={accountNumber}
onChange={(e) => setAccountNumber(e.target.value)}
placeholder="10-digit Account No."
className="px-3 py-2 rounded-xl bg-black border border-[#2F3336] text-xs"
/>
<input
type="text"
value={bankCode}
onChange={(e) => setBankCode(e.target.value)}
placeholder="Bank Code (e.g. 058)"
className="px-3 py-2 rounded-xl bg-black border border-[#2F3336] text-xs"
/>


Transaction History & Refund Alerts


{transactions.length === 0 && (
No transactions yet.
)}
{transactions.map((tx) => (

{tx.description}
{new Date(tx.created_at).toLocaleString()}
<span
className={
"text-sm font-bold " +
(Number(tx.amount) >= 0
? "text-emerald-400"
: "text-zinc-300")
}
>
{Number(tx.amount) >= 0 ? "+" : ""}₦
{Math.abs(Number(tx.amount)).toLocaleString()}


))}



)}

<button
onClick={() => {
setActiveTab("feed");
setSelectedLobby(null);
}}
className="p-2 text-white"
>

<button
onClick={() => setShowCreateModal(true)}
className="p-3 rounded-full bg-[#1D9BF0] text-white shadow-lg"
>

{(profile?.unread_wallet_alerts || 0) > 0 && (

{profile.unread_wallet_alerts}

)}

{showCreateModal && (



<button
type="button"
onClick={() => setShowCreateModal(false)}
className="text-sm text-zinc-400"
>
Cancel


{loading ? "Posting..." : "Post Lobby"}

<textarea
required
rows={3}
value={title}
onChange={(e) => setTitle(e.target.value)}
placeholder="What's the match? (e.g. FIFA 25 1v1 Quick Match - Winner takes all)"
className="w-full bg-transparent text-white text-base outline-none resize-none"
/>
Stake (₦)
<input
type="number"
required
value={stakeAmount}
onChange={(e) => setStakeAmount(e.target.value)}
className="w-full mt-1 px-3 py-2 rounded-xl bg-[#16181C] border border-[#2F3336] text-sm"
/>

Format
<input
type="text"
required
value={gameMode}
onChange={(e) => setGameMode(e.target.value)}
className="w-full mt-1 px-3 py-2 rounded-xl bg-[#16181C] border border-[#2F3336] text-sm"
/>

Auto-expires in 20h with 100% Naira refund + @Husshusss_bot alert.
)}

);
  }
  
