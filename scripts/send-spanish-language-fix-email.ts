import 'dotenv/config';

import { render } from '@react-email/render';
import { and, asc, gte, lt } from 'drizzle-orm';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import * as React from 'react';

import { env } from '@/env';
import { sendResendEmail } from '@/server/clients/resend';
import { db, users } from '@/server/db';
import { SpanishLanguageFixEmail } from '@/server/emails/spanish-language-fix-email';

const SUBJECT = 'Gracias por probar AffProf — pequeña actualización';
const DEFAULT_DATE = '2026-05-05';
const DEFAULT_TIMEZONE = 'America/Toronto';
const DEFAULT_PREVIEW_DIR = '/private/tmp/affprof-email-previews';

type TargetUser = {
  id: string;
  email: string;
  name: string;
  language: string;
  createdAt: Date;
};

type Options = {
  date: string;
  timezone: string;
  send: boolean;
  testTo?: string;
  excludeEmails: Set<string>;
  delayMs: number;
  previewDir: string;
  appUrl: string;
};

function parseArgs(): Options {
  const options: Options = {
    date: DEFAULT_DATE,
    timezone: DEFAULT_TIMEZONE,
    send: false,
    excludeEmails: new Set(),
    delayMs: 350,
    previewDir: DEFAULT_PREVIEW_DIR,
    appUrl: env.NEXT_PUBLIC_APP_URL.replace(/\/$/, ''),
  };

  for (const arg of process.argv.slice(2)) {
    if (arg === '--send') {
      options.send = true;
    } else if (arg.startsWith('--date=')) {
      options.date = arg.slice('--date='.length);
    } else if (arg.startsWith('--timezone=')) {
      options.timezone = arg.slice('--timezone='.length);
    } else if (arg.startsWith('--test-to=')) {
      options.testTo = arg.slice('--test-to='.length);
    } else if (arg.startsWith('--exclude-email=')) {
      options.excludeEmails.add(arg.slice('--exclude-email='.length).toLowerCase());
    } else if (arg.startsWith('--delay-ms=')) {
      options.delayMs = Number(arg.slice('--delay-ms='.length));
    } else if (arg.startsWith('--preview-dir=')) {
      options.previewDir = arg.slice('--preview-dir='.length);
    } else if (arg.startsWith('--app-url=')) {
      options.appUrl = arg.slice('--app-url='.length).replace(/\/$/, '');
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(options.date)) {
    throw new Error('--date must use YYYY-MM-DD, for example --date=2026-05-05');
  }

  return options;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getTimeZoneOffsetMs(timezone: string, date: Date) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);

  const values = Object.fromEntries(
    parts
      .filter((part) => part.type !== 'literal')
      .map((part) => [part.type, Number(part.value)]),
  );

  const zonedAsUtc = Date.UTC(
    values.year,
    values.month - 1,
    values.day,
    values.hour,
    values.minute,
    values.second,
  );

  return zonedAsUtc - date.getTime();
}

function zonedDateTimeToUtc(date: string, time: '00:00:00', timezone: string) {
  const utcGuess = new Date(`${date}T${time}.000Z`);
  const offset = getTimeZoneOffsetMs(timezone, utcGuess);
  const firstPass = new Date(utcGuess.getTime() - offset);
  const correctedOffset = getTimeZoneOffsetMs(timezone, firstPass);
  return new Date(utcGuess.getTime() - correctedOffset);
}

function addDays(date: string, days: number) {
  const [year, month, day] = date.split('-').map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + days));
  return next.toISOString().slice(0, 10);
}

function formatDisplayName(name: string) {
  const normalized = name.trim().replace(/\s+/g, ' ');
  if (!normalized) return 'ahí';

  const lowerCaseParticles = new Set(['de', 'del', 'la', 'las', 'los', 'y']);

  return normalized
    .split(' ')
    .map((word, index) => {
      const lowerWord = word.toLocaleLowerCase('es');
      if (index > 0 && lowerCaseParticles.has(lowerWord)) {
        return lowerWord;
      }

      return word
        .split('-')
        .map((part) => {
          const lowerPart = part.toLocaleLowerCase('es');
          return lowerPart.charAt(0).toLocaleUpperCase('es') + lowerPart.slice(1);
        })
        .join('-');
    })
    .join(' ');
}

function buildTextEmail(userName: string, appUrl: string) {
  return `Hola ${userName},

Gracias por registrarte en AffProf. Me alegra mucho que estés probando la plataforma.

Soy Carlos, fundador de AffProf, y quería escribirte personalmente por una pequeña actualización: por un ajuste de idioma que ya corregí, tu cuenta quedó inicialmente en inglés en vez de español. Por eso recibiste el correo de bienvenida en inglés y puede que el panel todavía te aparezca en inglés.

Ya actualicé tu cuenta a español, así que los próximos correos de AffProf te llegarán en español.

Para cambiar el idioma del dashboard, puedes usar el selector de idioma en la esquina superior derecha, o entrar a Perfil / Configuración y cambiar el idioma a Español.

También quería hacerte una pregunta rápida: ¿qué te trajo a AffProf?

¿Estás manejando enlaces para tu negocio, códigos QR, links como creator o coach, campañas de marketing, enlaces de afiliado, o algo distinto?

Estoy construyendo AffProf escuchando a usuarios reales, y tu respuesta me ayudaría mucho a mejorar el producto.

Si tienes cualquier duda, sugerencia, o algo no funciona como esperabas, puedes responder directamente a este correo. Yo lo leo personalmente.

Si quieres avanzar rápido, puedes crear tu primer enlace aquí: ${appUrl}/links
También puedes leer la guía de primeros pasos: ${appUrl}/help/getting-started

Gracias de nuevo por probar AffProf desde el inicio.

Un saludo,
Carlos
Fundador de AffProf

AffProf: ${appUrl}`;
}

function emailComponent(user: Pick<TargetUser, 'name'>, appUrl: string) {
  return React.createElement(SpanishLanguageFixEmail, {
    userName: formatDisplayName(user.name),
    appUrl,
  });
}

async function loadTargets(options: Options) {
  const start = zonedDateTimeToUtc(options.date, '00:00:00', options.timezone);
  const end = zonedDateTimeToUtc(addDays(options.date, 1), '00:00:00', options.timezone);

  const rows = await db.query.users.findMany({
    where: and(gte(users.createdAt, start), lt(users.createdAt, end)),
    orderBy: [asc(users.createdAt)],
    columns: {
      id: true,
      email: true,
      name: true,
      language: true,
      createdAt: true,
    },
  });

  return {
    start,
    end,
    users: rows.filter((user) => !options.excludeEmails.has(user.email.toLowerCase())),
    excludedUsers: rows.filter((user) => options.excludeEmails.has(user.email.toLowerCase())),
  };
}

async function writePreview(targets: TargetUser[], options: Options) {
  const sample = targets[0] ?? {
    id: 'preview',
    email: 'preview@example.com',
    name: 'Carlos',
    language: 'en',
    createdAt: new Date(),
  };
  const html = await render(emailComponent(sample, options.appUrl));
  const text = buildTextEmail(formatDisplayName(sample.name), options.appUrl);

  await mkdir(options.previewDir, { recursive: true });

  const basePath = path.join(options.previewDir, `spanish-language-fix-${options.date}`);
  await writeFile(`${basePath}.html`, html, 'utf8');
  await writeFile(`${basePath}.txt`, text, 'utf8');

  return {
    htmlPath: `${basePath}.html`,
    textPath: `${basePath}.txt`,
  };
}

async function sendToTargets(targets: TargetUser[], options: Options) {
  const recipients = options.testTo
    ? targets.slice(0, 1).map((target) => ({ ...target, email: options.testTo! }))
    : targets;

  if (!env.RESEND_API_KEY || !env.RESEND_FROM_EMAIL) {
    throw new Error('RESEND_API_KEY and RESEND_FROM_EMAIL are required to send emails');
  }

  if (!options.testTo) {
    await db
      .update(users)
      .set({ language: 'es' })
      .where(and(gte(users.createdAt, zonedDateTimeToUtc(options.date, '00:00:00', options.timezone)), lt(users.createdAt, zonedDateTimeToUtc(addDays(options.date, 1), '00:00:00', options.timezone))));
  }

  for (const target of recipients) {
    const userName = formatDisplayName(target.name);
    const result = await sendResendEmail({
      from: env.RESEND_FROM_EMAIL,
      to: [target.email],
      subject: SUBJECT,
      react: emailComponent(target, options.appUrl),
      text: buildTextEmail(userName, options.appUrl),
    });

    console.log(`sent ${target.email} (${target.id}) resendId=${result.id}`);

    if (options.delayMs > 0) {
      await sleep(options.delayMs);
    }
  }

  return recipients.length;
}

async function main() {
  const options = parseArgs();
  const result = await loadTargets(options);
  const preview = await writePreview(result.users, options);

  console.log(`Subject: ${SUBJECT}`);
  console.log(`Date range (${options.timezone}): ${options.date} 00:00:00 -> ${addDays(options.date, 1)} 00:00:00`);
  console.log(`UTC range: ${result.start.toISOString()} -> ${result.end.toISOString()}`);
  console.log(`Targets found: ${result.users.length}`);
  if (result.excludedUsers.length > 0) {
    console.log(`Excluded: ${result.excludedUsers.length}`);
    for (const user of result.excludedUsers) {
      console.log(`x ${user.email} | ${user.name} | language=${user.language} | createdAt=${user.createdAt.toISOString()}`);
    }
  }
  console.log(`App URL: ${options.appUrl}`);
  console.log(`Preview HTML: ${preview.htmlPath}`);
  console.log(`Preview text: ${preview.textPath}`);

  for (const user of result.users) {
    console.log(`- ${user.email} | ${user.name} | language=${user.language} | createdAt=${user.createdAt.toISOString()}`);
  }

  if (options.testTo) {
    console.log(`Test mode: email will be sent only to ${options.testTo}`);
  }

  if (!options.send) {
    console.log('');
    console.log('Dry run only. Add --send to update language to es and send to the listed users.');
    console.log(`Example: npm run email:spanish-language-fix -- --date=${options.date} --send`);
    console.log(`Test send: npm run email:spanish-language-fix -- --date=${options.date} --test-to=you@example.com --send`);
    return;
  }

  if (result.users.length === 0) {
    console.log('No targets. Nothing sent.');
    return;
  }

  const sent = await sendToTargets(result.users, options);
  console.log(`Done. Emails sent: ${sent}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
