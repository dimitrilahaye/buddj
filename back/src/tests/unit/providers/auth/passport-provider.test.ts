import sinon from "sinon";
import { Request } from "express";
import { GoogleCallbackParameters, Profile } from "passport-google-oauth20";
import expect from "../../../test-helpers.js";
import EmailAllowlist from "../../../../providers/auth/EmailAllowlist.js";
import UserRepository from "../../../../providers/persistence/repositories/UserRepository.js";
import {
  buildDeserializeUser,
  buildVerify,
  EMAIL_NOT_ALLOWED,
} from "../../../../providers/auth/passport-provider.js";

const allowlist = EmailAllowlist.fromEnv("owner@example.test");
const params = { token_type: "Bearer", expires_in: 3599 } as GoogleCallbackParameters;

const googleProfile = (email: string, verified = true) =>
  ({
    id: `${email}-gid`,
    displayName: email,
    emails: [{ value: email, verified }],
  }) as unknown as Profile;

const storedUser = (email: string) => ({
  googleId: `${email}-gid`,
  name: email,
  email,
  tokens: {},
});

const fakeUserRepository = (user: ReturnType<typeof storedUser> | null) =>
  ({
    get: sinon.stub().resolves(user),
    save: sinon.stub().resolves(),
  }) as unknown as UserRepository & { save: sinon.SinonStub };

const runVerify = async (userRepository: UserRepository, profile: Profile) => {
  const done = sinon.stub();
  const verify = buildVerify({ userRepository, allowlist }, "email profile");
  await verify({} as Request, "access", "refresh", params, profile, done);
  return done;
};

const runDeserialize = async (userRepository: UserRepository, googleId: string) => {
  const done = sinon.stub();
  await buildDeserializeUser({ userRepository, allowlist })(googleId, done);
  return done;
};

describe("Unit | Providers | Auth | passport-provider", function () {
  describe("auth-01 : email autorisé", function () {
    it("should log in a known allowed user", async function () {
      // given
      const userRepository = fakeUserRepository(storedUser("owner@example.test"));

      // when
      const done = await runVerify(userRepository, googleProfile("owner@example.test"));

      // then
      expect(done).to.have.been.calledOnceWithExactly(null, {
        googleId: "owner@example.test-gid",
        name: "owner@example.test",
        email: "owner@example.test",
      });
    });

    it("should keep the session of an allowed user", async function () {
      // given
      const userRepository = fakeUserRepository(storedUser("owner@example.test"));

      // when
      const done = await runDeserialize(userRepository, "owner@example.test-gid");

      // then
      expect(done).to.have.been.calledOnceWithExactly(null, {
        googleId: "owner@example.test-gid",
        name: "owner@example.test",
        email: "owner@example.test",
      });
    });
  });

  describe("tok-02 : aucun token Google stocké", function () {
    it("should save a new allowed user without any Google token", async function () {
      // given
      const userRepository = fakeUserRepository(null);

      // when
      await runVerify(userRepository, googleProfile("owner@example.test"));

      // then
      expect(userRepository.save).to.have.been.calledOnceWithExactly({
        user: {
          googleId: "owner@example.test-gid",
          name: "owner@example.test",
          email: "owner@example.test",
        },
      });
    });
  });

  describe("auth-02 : email non autorisé au callback Google", function () {
    it("should refuse a new user whose email is not allowed, without saving it", async function () {
      // given
      const userRepository = fakeUserRepository(null);

      // when
      const done = await runVerify(userRepository, googleProfile("stranger@example.test"));

      // then
      expect(done).to.have.been.calledOnceWithExactly(null, false, {
        message: EMAIL_NOT_ALLOWED,
      });
      expect(userRepository.save).not.to.have.been.called;
    });

    it("should refuse an already stored user whose email is not allowed", async function () {
      // given
      const userRepository = fakeUserRepository(storedUser("stranger@example.test"));

      // when
      const done = await runVerify(userRepository, googleProfile("stranger@example.test"));

      // then
      expect(done).to.have.been.calledOnceWithExactly(null, false, {
        message: EMAIL_NOT_ALLOWED,
      });
    });
  });

  describe("auth-03 : cookie existant d'un email non autorisé", function () {
    it("should drop the session of a stored user whose email is not allowed", async function () {
      // given
      const userRepository = fakeUserRepository(storedUser("stranger@example.test"));

      // when
      const done = await runDeserialize(userRepository, "stranger@example.test-gid");

      // then
      expect(done).to.have.been.calledOnceWithExactly(null, false);
    });
  });

  describe("auth-05 : email non vérifié par Google", function () {
    it("should refuse an allowed email that Google has not verified", async function () {
      // given
      const userRepository = fakeUserRepository(null);

      // when
      const done = await runVerify(userRepository, googleProfile("owner@example.test", false));

      // then
      expect(done).to.have.been.calledOnceWithExactly(null, false, {
        message: EMAIL_NOT_ALLOWED,
      });
      expect(userRepository.save).not.to.have.been.called;
    });
  });
});
