import env from "./env-vars.js";
import EmailAllowlist from "./providers/auth/EmailAllowlist.js";

// Importé par index.ts juste après env-vars, avant l'IoC qui se connecte à la base :
// sans liste d'emails autorisés, le serveur s'arrête avant d'ouvrir quoi que ce soit.
export default EmailAllowlist.fromEnv(env.allowedEmails);
