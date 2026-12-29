export function invitationEmailSender(apiKey, sender) {
  if (!apiKey || !sender) return undefined;
  return async ({ id, email, token, organization, role }) => {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json', 'Idempotency-Key': `invitation/${id}` },
      body: JSON.stringify({
        from: sender, to: [email], subject: 'Lời mời kích hoạt tài khoản FlashStage',
        text: `Bạn được ${organization} mời tham gia FlashStage với vai trò ${role}. Mã kích hoạt có hiệu lực 24 giờ.\n\n${token}`,
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error('Email provider rejected the invitation');
  };
}
