import { Heading, Link, Text } from '@react-email/components';

import { DARK, FONT, GRAY, GREEN, EmailLayout } from './layout';

type Props = {
  userName: string;
  appUrl: string;
};

const paragraphStyle = {
  margin: '0 0 16px',
  fontSize: '15px',
  color: GRAY,
  lineHeight: '1.65',
  fontFamily: FONT,
};

const questionStyle = {
  margin: '22px 0 8px',
  fontSize: '16px',
  color: DARK,
  lineHeight: '1.5',
  fontFamily: FONT,
  fontWeight: 700,
};

export function SpanishLanguageFixEmail({ userName, appUrl }: Props) {
  const logoUrl = `${appUrl}/logo-fondo-blanco.png`;
  const linksUrl = `${appUrl}/links`;
  const gettingStartedUrl = `${appUrl}/help/getting-started`;

  return (
    <EmailLayout
      preheader="Gracias por probar AffProf. Hicimos una pequeña actualización en tu cuenta."
      accentColor={GREEN}
      settingsUrl={`${appUrl}/settings`}
      appUrl={appUrl}
      logoUrl={logoUrl}
      locale="es"
    >
      <Heading style={{ margin: '0 0 20px', fontSize: '24px', fontWeight: 800, color: DARK, lineHeight: '1.25', fontFamily: FONT }}>
        Gracias por probar AffProf
      </Heading>

      <Text style={paragraphStyle}>Hola {userName},</Text>

      <Text style={paragraphStyle}>
        Gracias por registrarte en AffProf. Me alegra mucho que estés probando la plataforma.
      </Text>

      <Text style={paragraphStyle}>
        Soy Carlos, fundador de AffProf, y quería escribirte personalmente por una pequeña actualización:
        por un ajuste de idioma que ya corregí, tu cuenta quedó inicialmente en inglés en vez de español.
        Por eso recibiste el correo de bienvenida en inglés y puede que el panel todavía te aparezca en inglés.
      </Text>

      <Text style={paragraphStyle}>
        Ya actualicé tu cuenta a español, así que los próximos correos de AffProf te llegarán en español.
      </Text>

      <Text style={paragraphStyle}>
        Para cambiar el idioma del dashboard, puedes usar el selector de idioma en la esquina superior derecha,
        o entrar a Perfil / Configuración y cambiar el idioma a Español.
      </Text>

      <Text style={questionStyle}>También quería hacerte una pregunta rápida: ¿qué te trajo a AffProf?</Text>

      <Text style={paragraphStyle}>
        ¿Estás manejando enlaces para tu negocio, códigos QR, links como creator o coach, campañas de marketing,
        enlaces de afiliado, o algo distinto?
      </Text>

      <Text style={paragraphStyle}>
        Estoy construyendo AffProf escuchando a usuarios reales, y tu respuesta me ayudaría mucho a mejorar el
        producto.
      </Text>

      <Text style={paragraphStyle}>
        Si tienes cualquier duda, sugerencia, o algo no funciona como esperabas, puedes responder directamente a
        este correo. Yo lo leo personalmente.
      </Text>

      <Text style={paragraphStyle}>
        Si quieres avanzar rápido, puedes{' '}
        <Link href={linksUrl} style={{ color: GREEN, fontWeight: 600, textDecoration: 'none' }}>
          crear tu primer enlace
        </Link>
        {' '}o leer la{' '}
        <Link href={gettingStartedUrl} style={{ color: GREEN, fontWeight: 600, textDecoration: 'none' }}>
          guía de primeros pasos
        </Link>
        .
      </Text>

      <Text style={{ ...paragraphStyle, marginBottom: 0 }}>
        Gracias de nuevo por probar AffProf desde el inicio.
        <br />
        <br />
        Un saludo,
        <br />
        Carlos
        <br />
        Fundador de AffProf
      </Text>
    </EmailLayout>
  );
}
