import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: Request) {
  const update = await req.json();
  const message = update.message;

  if (message?.text?.startsWith('/start')) {
    const parts = message.text.trim().split(' ');
    const username = parts[1]?.replace('@', '');
    const chatId = String(message.chat.id);

    if (username) {
      await supabaseAdmin
        .from('profiles')
        .update({ telegram_chat_id: chatId })
        .eq('username', username);

      await fetch(`https://telegram.org{process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: `✅ Linked to Huss (@${username})! You will now receive instant DM alerts here whenever a lobby expires or is refunded.`,
        }),
      });
    } else {
      await fetch(`https://telegram.org{process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: `👋 Welcome to Huss! Send "/start your_huss_username" to link your wallet refund alerts.`,
        }),
      });
    }
  }

  return NextResponse.json({ ok: true });
}
