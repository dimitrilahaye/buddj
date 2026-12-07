import {GoogleCallbackParameters, Profile, Strategy as GoogleStrategy, VerifyCallback} from 'passport-google-oauth20';
import {PassportStatic} from "passport";
import {Request} from "express";
import UserRepository from "../persistence/repositories/UserRepository.js";
import EmailAllowlist from "./EmailAllowlist.js";

export const EMAIL_NOT_ALLOWED = "EMAIL_NOT_ALLOWED";

type PassportProps = {clientID: string, clientSecret: string, callbackURL: string, scope: string};
type PassportDeps = {userRepository: UserRepository, allowlist: EmailAllowlist};

type SessionUser = {googleId: string, name: string, email: string};
type DeserializeDone = (err: unknown, user?: SessionUser | false | null) => void;
// Passport documente `false` pour un refus, que le typage de VerifyCallback n'accepte pas.
type RefusableVerifyCallback = (err: null, user: false, info: {message: string}) => void;

export function buildDeserializeUser({userRepository, allowlist}: PassportDeps) {
    return async function (userId: string, done: DeserializeDone) {
        try {
            const userData = await userRepository.get(userId);
            if (!userData) {
                return done(null, null);
            }
            if (!allowlist.allows(userData.email)) {
                return done(null, false);
            }
            const {googleId, name, email} = userData;
            return done(null, {googleId, name, email});
        } catch (error) {
            done(error, null);
        }
    };
}

export function buildVerify({userRepository, allowlist}: PassportDeps, scope: string) {
    return async function (request: Request, accessToken: string, refreshToken: string, params: GoogleCallbackParameters, profile: Profile, done: VerifyCallback) {
        try {
            const googleEmail = profile.emails?.[0];
            if (!googleEmail?.verified || !allowlist.allows(googleEmail.value)) {
                return (done as unknown as RefusableVerifyCallback)(null, false, {message: EMAIL_NOT_ALLOWED});
            }
            const userData = await userRepository.get(profile.id);
            if (userData) {
                const {googleId, name, email} = userData;
                return done(null, {googleId, name, email});
            } else {
                const user = {
                    googleId: profile.id,
                    name: profile.displayName,
                    email: profile.emails ? profile.emails[0].value : '',
                };
                const token = {
                    access_token: accessToken,
                    refresh_token: refreshToken,
                    scope,
                    token_type: params.token_type,
                    expiry_date:params.expires_in
                }
                await userRepository.save({user, token});
                return done(null, user);
            }
        } catch(error) {
            return done(error as Error);
        }
    };
}

export default function (passport: PassportStatic, {clientID, clientSecret, callbackURL, scope}: PassportProps, deps: PassportDeps) {
    passport.serializeUser(function (user, done) {
        done(null, user.googleId);
    });

    passport.deserializeUser(buildDeserializeUser(deps));

    passport.use(new GoogleStrategy({
            clientID,
            clientSecret,
            callbackURL,
            passReqToCallback: true,
        },
        buildVerify(deps, scope)
    ));
}
