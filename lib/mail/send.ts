type MailAttachment = {
  filename: string
  content: Buffer
}

export async function sendMail(input: {
  to: string
  subject: string
  text: string
  html: string
  attachments?: MailAttachment[]
}) {
  const key = process.env.RESEND_API_KEY?.trim() ?? ""
  const to = input.to.trim().toLowerCase()
  if (!key || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return false
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Shopohit <noreply@shopohit.com>",
        to: [to],
        subject: input.subject,
        text: input.text,
        html: input.html,
        ...(input.attachments?.length
          ? {
              attachments: input.attachments.map((file) => ({
                filename: file.filename,
                content: file.content.toString("base64"),
              })),
            }
          : {}),
      }),
    })
    return response.ok
  } catch {
    return false
  }
}
