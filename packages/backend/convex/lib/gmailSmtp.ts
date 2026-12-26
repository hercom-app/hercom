"use node";

import tls from "node:tls";

const SMTP_HOST = "smtp.gmail.com";
const SMTP_PORT = 465;

export type MailAttachment = {
  filename: string;
  contentType: string;
  content: Uint8Array;
};

export function appPassword(raw: string | undefined): string {
  return (raw ?? "").replace(/\s/g, "");
}

function base64Lines(content: Uint8Array): string {
  return (Buffer.from(content).toString("base64").match(/.{1,76}/g) ?? []).join(
    "\r\n",
  );
}

function encodeHeader(value: string): string {
  return /^[\x20-\x7e]*$/.test(value)
    ? value
    : `=?UTF-8?B?${Buffer.from(value, "utf8").toString("base64")}?=`;
}

/** Cliente SMTP mínimo para Gmail (puerto 465). La clave es una contraseña de aplicación. */
export async function sendGmail(args: {
  user: string;
  pass: string;
  from: string;
  to: string;
  subject: string;
  text: string;
  html: string;
  attachments?: MailAttachment[];
}): Promise<void> {
  if (/[\r\n]/.test(args.to) || /[\r\n]/.test(args.subject)) {
    throw new Error("Destinatario o asunto inválido.");
  }

  const socket = tls.connect({
    host: SMTP_HOST,
    port: SMTP_PORT,
    servername: SMTP_HOST,
  });
  socket.setEncoding("utf8");

  const queue: string[] = [];
  const waiters: Array<(line: string) => void> = [];
  let pending = "";

  const failed = new Promise<never>((_, reject) => {
    socket.once("error", reject);
  });

  socket.on("data", (chunk: string) => {
    pending += chunk;
    let breakAt = pending.indexOf("\n");
    while (breakAt !== -1) {
      const line = pending.slice(0, breakAt).replace(/\r$/, "");
      pending = pending.slice(breakAt + 1);
      const waiter = waiters.shift();
      if (waiter !== undefined) waiter(line);
      else queue.push(line);
      breakAt = pending.indexOf("\n");
    }
  });

  const nextLine = (): Promise<string> => {
    const queued = queue.shift();
    if (queued !== undefined) return Promise.resolve(queued);
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("SMTP timeout")), 20_000);
      waiters.push((line) => {
        clearTimeout(timer);
        resolve(line);
      });
    });
  };

  const readReply = async (expected: number): Promise<void> => {
    let line = await Promise.race([nextLine(), failed]);
    while (line.length >= 4 && line[3] === "-") {
      line = await Promise.race([nextLine(), failed]);
    }
    const code = Number(line.slice(0, 3));
    if (code !== expected) {
      throw new Error(`SMTP ${line.slice(0, 180)}`);
    }
  };

  const write = (line: string) => {
    socket.write(`${line}\r\n`);
  };

  try {
    await readReply(220);
    write("EHLO hercom.pe");
    await readReply(250);
    write("AUTH LOGIN");
    await readReply(334);
    write(Buffer.from(args.user, "utf8").toString("base64"));
    await readReply(334);
    write(Buffer.from(args.pass, "utf8").toString("base64"));
    await readReply(235);
    write(`MAIL FROM:<${args.user}>`);
    await readReply(250);
    write(`RCPT TO:<${args.to}>`);
    await readReply(250);
    write("DATA");
    await readReply(354);
    const boundary = "hercom-quote-mail";
    const mixed = "hercom-quote-mixed";
    const attachments = args.attachments ?? [];
    const alternative = [
      `--${boundary}`,
      "Content-Type: text/plain; charset=UTF-8",
      "",
      args.text.replace(/^\./gm, ".."),
      `--${boundary}`,
      "Content-Type: text/html; charset=UTF-8",
      "",
      args.html.replace(/^\./gm, ".."),
      `--${boundary}--`,
    ];
    const headers = [
      `From: ${args.from}`,
      `To: ${args.to}`,
      `Subject: ${encodeHeader(args.subject)}`,
      "MIME-Version: 1.0",
    ];
    const payload = (
      attachments.length === 0
        ? [
            ...headers,
            `Content-Type: multipart/alternative; boundary="${boundary}"`,
            "",
            ...alternative,
          ]
        : [
            ...headers,
            `Content-Type: multipart/mixed; boundary="${mixed}"`,
            "",
            `--${mixed}`,
            `Content-Type: multipart/alternative; boundary="${boundary}"`,
            "",
            ...alternative,
            ...attachments.flatMap((file) => [
              `--${mixed}`,
              `Content-Type: ${file.contentType}; name="${file.filename}"`,
              "Content-Transfer-Encoding: base64",
              `Content-Disposition: attachment; filename="${file.filename}"`,
              "",
              base64Lines(file.content),
            ]),
            `--${mixed}--`,
          ]
    ).join("\r\n");
    socket.write(`${payload}\r\n.\r\n`);
    await readReply(250);
    write("QUIT");
    await readReply(221);
  } finally {
    socket.end();
  }
}
