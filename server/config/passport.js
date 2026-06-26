import passport from "passport";
import { ExtractJwt, Strategy as JwtStrategy } from "passport-jwt";
import { findUserById } from "../services/dataStore.js";

export function configurePassport() {
  passport.use(
    new JwtStrategy(
      {
        jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
        secretOrKey: process.env.JWT_SECRET || "dev-secret-change-me"
      },
      async (payload, done) => {
        try {
          const user = await findUserById(payload.id);
          return done(null, user || false);
        } catch (error) {
          return done(error, false);
        }
      }
    )
  );
}

export const requireAuth = passport.authenticate("jwt", { session: false });
