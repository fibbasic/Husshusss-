import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

async function sendTelegramAlert(chatId: string, lobbyTitle: string, amount: number, reason: string) {
  if (!chatId) return;
  const text = `💸 *Huss Arena Refund Alert*\n\nYour stake of *₦${Number(amount).toLocaleString()}* from lobby *"${lobbyTitle}"* has been 100% refunded to your wallet.\n\n*Reason:* ${reason}\nOpen your Wallet tab to view your updated balance.`;

  await fetch(`https://telegram.org{process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      parse_mode: 'Markdown',
    }),
  });
}

export async function POST(req: Request) {
  const { lobbyId, reason } = await req.json();

  const { data: refundedPlayers, error } = await supabaseAdmin.rpc('refund_and_close_lobby', {
    p_lobby_id: lobbyId,
    p_reason: reason || 'Host Deleted Lobby',
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  if (refundedPlayers?.length) {
    await Promise.all(
      refundedPlayers.map((p: any) =>
        sendTelegramAlert(p.telegram_chat_id, p.lobby_title, p.refund_amount, reason || 'Host Deleted Lobby')
      )
    );
  }

  return NextResponse.json({ success: true, refundedCount: refundedPlayers?.length || 0 });
}

export async function GET(req: Request) {
  if (req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  const { data: expiredLobbies } = await supabaseAdmin
    .from('lobbies')
    .select('id')
    .eq('status', 'open')
    .lte('expires_at', new Date().toISOString());

  for (const lobby of expiredLobbies || []) {
    const { data: refundedPlayers } = await supabaseAdmin.rpc('refund_and_close_lobby', {
      p_lobby_id: lobby.id,
      p_reason: '20-Hour Auto-Expiry',
    });

    if (refundedPlayers?.length) {
      await Promise.all(
        refundedPlayers.map((p: any) =>
          sendTelegramAlert(p.telegram_chat_id, p.lobby_title, p.refund_amount, '20-Hour Auto-Expiry')
        )
      );
    }
  }

  return NextResponse.json({ expiredProcessed: expiredLobbies?.length || 0 });
      }
    
