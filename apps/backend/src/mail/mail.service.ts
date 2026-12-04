import { Injectable, Logger } from '@nestjs/common';
import { Resend } from 'resend';
import { env } from '../config/env.js';

export interface SentMail {
  to: string;
  subject: string;
  html: string;
  text: string;
  /** Lien d'action contenu dans l'email (vérification, nouveau mot de passe). */
  link?: string;
}

// Gabarit commun : sobre, lisible dans tous les clients mail, aux couleurs de Tomodachi.
function layout(title: string, body: string, cta?: { label: string; url: string }) {
  const button = cta
    ? `<p style="margin:28px 0"><a href="${cta.url}" style="background:#3a46c8;color:#fff;text-decoration:none;font-weight:800;padding:14px 22px;border-radius:14px;border-bottom:4px solid #2a3290;display:inline-block">${cta.label}</a></p>
       <p style="color:#565b78;font-size:13px">Si le bouton ne marche pas, copie ce lien : <br><span style="word-break:break-all">${cta.url}</span></p>`
    : '';
  return `<!doctype html><html lang="fr"><body style="margin:0;background:#f6f7fc;font-family:Nunito,Arial,sans-serif;color:#1b1e2e">
  <div style="max-width:520px;margin:0 auto;padding:32px 20px">
    <p style="font-size:22px;font-weight:900;color:#3a46c8;margin:0 0 20px">Tomodachi</p>
    <div style="background:#fff;border:2px solid #e3e5f0;border-bottom-width:4px;border-radius:18px;padding:24px">
      <h1 style="font-size:22px;margin:0 0 12px">${title}</h1>
      ${body}${button}
    </div>
    <p style="color:#565b78;font-size:12px;margin-top:20px">Kami-sama veille sur ce monde. Tu reçois cet email parce qu'un compte Tomodachi utilise cette adresse.</p>
  </div></body></html>`;
}

/** Envoi des emails (Resend). Sans clé Resend, les emails sont seulement journalisés et gardés en mémoire. */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;
  /** Les derniers emails envoyés (utile en développement et dans les tests). */
  readonly outbox: SentMail[] = [];

  async send(mail: SentMail) {
    this.outbox.push(mail);
    if (this.outbox.length > 100) this.outbox.shift();
    if (!this.resend) {
      this.logger.log(`Email (non envoyé, pas de RESEND_API_KEY) à ${mail.to} : ${mail.subject} ${mail.link ?? ''}`);
      return;
    }
    const { error } = await this.resend.emails.send({
      from: env.MAIL_FROM,
      to: mail.to,
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
    });
    if (error) this.logger.error(`Échec d'envoi à ${mail.to} : ${error.message}`);
  }

  lastTo(email: string): SentMail | undefined {
    return [...this.outbox].reverse().find((m) => m.to === email);
  }

  verification(to: string, name: string, url: string) {
    return this.send({
      to,
      subject: 'Confirme ton adresse email',
      link: url,
      text: `Yo ${name} ! Confirme ton adresse pour rejoindre les nakama : ${url}`,
      html: layout(
        `Bienvenue, ${escape(name)} !`,
        '<p>Confirme ton adresse email pour rejoindre les nakama. Kami-sama t\'offre 50 EXP au passage.</p>',
        { label: 'Confirmer mon email', url },
      ),
    });
  }

  resetPassword(to: string, name: string, url: string) {
    return this.send({
      to,
      subject: 'Choisis un nouveau mot de passe',
      link: url,
      text: `Pas de panique, ${name}. Choisis un nouveau mot de passe ici (valable 1 heure) : ${url}`,
      html: layout(
        'Mot de passe oublié ?',
        "<p>Pas de panique. Ce lien reste valable une heure. Si tu n'as rien demandé, ignore simplement cet email.</p>",
        { label: 'Choisir un nouveau mot de passe', url },
      ),
    });
  }

  otp(to: string, code: string) {
    return this.send({
      to,
      subject: `Ton code Tomodachi : ${code}`,
      text: `Ton code de connexion : ${code}. Il expire dans 5 minutes.`,
      html: layout('Ton code de connexion', `<p style="font-size:32px;font-weight:900;letter-spacing:6px">${code}</p><p>Il expire dans 5 minutes.</p>`),
    });
  }
}

function escape(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}
