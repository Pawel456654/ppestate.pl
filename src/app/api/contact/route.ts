import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const EMAIL_REGEX =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

function str(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function POST(request: Request) {
  const webhookUrl = process.env.CONTACT_WEBHOOK_URL;
  if (!webhookUrl) {
    return NextResponse.json(
      { ok: false, message: "Formularz nie jest skonfigurowany." },
      { status: 500 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, message: "Błędne dane." }, { status: 400 });
  }

  const payload = {
    name: str(body.name, 200),
    email: str(body.email, 254),
    phone: str(body.phone, 40),
    subject: str(body.subject, 200),
    message: str(body.message, 5000),
    privacyPolicyAccepted: body.privacyPolicyAccepted === true,
    submittedAt: new Date().toISOString(),
  };

  if (
    !payload.name ||
    !payload.phone ||
    !payload.message ||
    !EMAIL_REGEX.test(payload.email) ||
    !payload.privacyPolicyAccepted
  ) {
    return NextResponse.json(
      { ok: false, message: "Uzupełnij poprawnie wszystkie pola." },
      { status: 400 }
    );
  }

  try {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      console.error(`Contact webhook responded with HTTP ${res.status}`);
      return NextResponse.json(
        { ok: false, message: "Nie udało się wysłać wiadomości." },
        { status: 502 }
      );
    }
  } catch (err) {
    console.error("Contact webhook request failed", err);
    return NextResponse.json(
      { ok: false, message: "Nie udało się wysłać wiadomości." },
      { status: 502 }
    );
  }

  return NextResponse.json({ ok: true });
}
