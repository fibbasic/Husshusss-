import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: Request) {
  const body = await req.json();
  const { action, userId, email, amountNGN, accountNumber, bankCode } = body;

  // 1. Initialize Naira Deposit
  if (action === 'deposit') {
    const res = await fetch('https://paystack.co', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email,
        amount: Math.round(Number(amountNGN) * 100), // Convert Naira to Kobo
        currency: 'NGN',
        metadata: { user_id: userId },
      }),
    });
    const data = await res.json();
    return NextResponse.json(data);
  }

  // 2. Instant Nigerian Bank Withdrawal
  if (action === 'withdraw') {
    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('wallet_balance')
      .eq('id', userId)
      .single();

    if (!profile || Number(profile.wallet_balance) < Number(amountNGN)) {
      return NextResponse.json({ error: 'Insufficient wallet balance' }, { status: 400 });
    }

    // Create Paystack Transfer Recipient
    const recipientRes = await fetch('https://paystack.co', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        type: 'nuban',
        name: email,
        account_number: accountNumber,
        bank_code: bankCode,
        currency: 'NGN',
      }),
    });
    const recipientData = await recipientRes.json();
    if (!recipientData.status) {
      return NextResponse.json({ error: recipientData.message }, { status: 400 });
    }

    // Deduct balance & send Naira transfer
    await supabaseAdmin
      .from('profiles')
      .update({ wallet_balance: Number(profile.wallet_balance) - Number(amountNGN) })
      .eq('id', userId);

    const transferRes = await fetch('https://paystack.co', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        source: 'balance',
        amount: Math.round(Number(amountNGN) * 100),
        recipient: recipientData.data.recipient_code,
        reason: 'Huss Arena Naira Withdrawal',
      }),
    });
    const transferData = await transferRes.json();

    await supabaseAdmin.from('wallet_transactions').insert({
      user_id: userId,
      type: 'withdrawal',
      amount: -Number(amountNGN),
      description: `Bank Withdrawal (${accountNumber})`,
      reference: transferData.data?.reference || `wd_${Date.now()}`,
      is_read: true,
    });

    return NextResponse.json({ success: true, transfer: transferData });
  }

  return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
                                 }
