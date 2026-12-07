import {GoogleCallbackParameters, Profile, Strategy as GoogleStrategy, VerifyCallback} from 'passport-google-oauth20';
import {PassportStatic} from "passport";
import {Request} from "express";
import UserRepository from "../persistence/repositories/UserRepository.js";
import EmailAllowlist from "./EmailAllowlist.js";

export const EMAIL_NOT_ALLOWED = "EMAIL_NOT_ALLOWED";

type PassportProps = {clientID: string, clientSecret: string, callbackURL: string};
type PassportDeps = {userRepository: UserRepository, allowlist: EmailAllowlist};

type SessionUser = {googleId: string, name: string, email: string};
type DeserializeDone = (err: unknown, user?: SessionUser | false | null) => void;
// Passport documente `false` pour un refus, que le typage de VerifyCallback n'accepte pas.
type RefusableVerifyCallback = (err: null, user: false, info: {message: string}) => void;

/** Ce que le cookie retient de l'utilisateur. Une simple chaîne vient d'un cookie d'avant les versions. */
type SerializedUser = {googleId: string, v: number} | string;

export function serializeUser(user: Express.User, done: (err: unknown, serialized?: SerializedUser) => void) {
    done(null, {googleId: user.googleId, v: user.sessionVersion ?? 0});
}

export function buildDeserializeUser({userRepository, allowlist}: PassportDeps) {
    return async function (serialized: SerializedUser, done: DeserializeDone) {
        try {
            const {googleId: userId, v: cookieVersion} =
                typeof serialized === "string" ? {googleId: serialized, v: 0} : serialized;
            const userData = await userRepository.get(userId);
            if (!userData) {
                return done(null, null);
            }
            if (!allowlist.allows(userData.email) || cookieVersion !== (userData.sessionVersion ?? 0)) {
                return done(null, false);
            }
            const {googleId, name, email} = userData;
            return done(null, {googleId, name, email});
        } catch (error) {
            done(error, null);
        }
    };
}

export function buildVerify({userRepository, allowlist}: PassportDeps) {
    return async function (request: Request, accessToken: string, refreshToken: string, params: GoogleCallbackParameters, profile: Profile, done: VerifyCallback) {
        try {
            const googleEmail = profile.emails?.[0];
            if (!googleEmail?.verified || !allowlist.allows(googleEmail.value)) {
                return (done as unknown as RefusableVerifyCallback)(null, false, {message: EMAIL_NOT_ALLOWED});
            }
            const userData = await userRepository.get(profile.id);
            if (userData) {
                const {googleId, name, email, sessionVersion} = userData;
                return done(null, {googleId, name, email, sessionVersion});
            } else {
                const user = {
                    googleId: profile.id,
                    name: profile.displayName,
                    email: profile.emails ? profile.emails[0].value : '',
                };
                await userRepository.save({user});
                return done(null, user);
            }
        } catch(error) {
            return done(error as Error);
        }
    };
}

export default function (passport: PassportStatic, {clientID, clientSecret, callbackURL}: PassportProps, deps: PassportDeps) {
    passport.serializeUser(serializeUser);

    passport.deserializeUser(buildDeserializeUser(deps));

    passport.use(new GoogleStrategy({
            clientID,
            clientSecret,
            callbackURL,
            passReqToCallback: true,
        },
        buildVerify(deps)
    ));
}
